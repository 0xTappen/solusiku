import { getAuth } from "firebase-admin/auth";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth";
import { getFirebaseAdminApp } from "@/lib/mobile/firebase";
import { apiError, failure, single } from "@/lib/mobile/http";

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

export async function POST(request: Request) {
  try {
    const parsed = loginSchema.safeParse(await request.json());
    if (!parsed.success)
      return failure(
        400,
        "VALIDATION_ERROR",
        "Email and password are required.",
      );

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (
      !user ||
      !(await verifyPassword(parsed.data.password, user.passwordHash))
    )
      return failure(
        401,
        "INVALID_CREDENTIALS",
        "Email or password is incorrect.",
      );
    if (!user.isActive)
      return failure(403, "ACCOUNT_DISABLED", "This account is disabled.");
    if (!(["CLIENT", "TALENT"] as string[]).includes(user.role))
      return failure(
        403,
        "ROLE_NOT_SUPPORTED",
        "This account cannot sign in to the mobile app.",
      );

    const firebaseAuth = getAuth(getFirebaseAdminApp());
    let firebaseUser;
    let isNewFirebaseUser = false;
    try {
      firebaseUser = await firebaseAuth.getUserByEmail(email);
    } catch (error) {
      if ((error as { code?: string }).code !== "auth/user-not-found")
        throw error;
      // Provision only after validating the existing Solusiku password above.
      firebaseUser = await firebaseAuth.createUser({
        email,
        password: parsed.data.password,
        displayName: user.name,
        emailVerified: false,
      });
      isNewFirebaseUser = true;
    }
    if (firebaseUser.disabled)
      return failure(403, "ACCOUNT_DISABLED", "This account is disabled.");

    const mapping = await prisma.firebaseAccount.findFirst({
      where: { OR: [{ firebaseUid: firebaseUser.uid }, { userId: user.id }] },
    });
    if (
      mapping &&
      (mapping.firebaseUid !== firebaseUser.uid || mapping.userId !== user.id)
    )
      return failure(
        409,
        "ACCOUNT_ALREADY_LINKED",
        "This account is linked to a different Firebase identity.",
      );
    if (!mapping) {
      if (!isNewFirebaseUser)
        return failure(
          409,
          "ACCOUNT_LINK_REQUIRED",
          "An existing Firebase identity requires the verified account-link flow.",
        );
      await prisma.firebaseAccount.create({
        data: { firebaseUid: firebaseUser.uid, userId: user.id },
      });
    }

    const customToken = await firebaseAuth.createCustomToken(firebaseUser.uid);
    return single({
      customToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
