import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth";
import { provisionFirebaseUser } from "@/lib/mobile/firebase";
import { failure, single } from "@/lib/mobile/http";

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

    let firebaseUid: string;
    try {
      firebaseUid = await provisionFirebaseUser(email, parsed.data.password);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "FIREBASE_ACCOUNT_LINK_REQUIRED"
      ) {
        return failure(
          409,
          "FIREBASE_ACCOUNT_LINK_REQUIRED",
          "Sign in to Firebase first using the same email and password, then retry mobile login.",
        );
      }
      throw error;
    }

    const linked = await prisma.firebaseAccount.findFirst({
      where: { OR: [{ firebaseUid }, { userId: user.id }] },
    });
    if (
      linked &&
      (linked.firebaseUid !== firebaseUid || linked.userId !== user.id)
    )
      return failure(
        409,
        "ACCOUNT_ALREADY_LINKED",
        "This account or Firebase identity is already linked to a different account.",
      );
    if (!linked)
      await prisma.firebaseAccount.create({
        data: { firebaseUid, userId: user.id },
      });

    return single({
      firebaseUid,
      email: user.email,
      name: user.name,
      role: user.role,
    });
  } catch (error) {
    console.error("Mobile Firebase Auth login failed", error);
    return failure(500, "INTERNAL_ERROR", "Login service is unavailable.");
  }
}
