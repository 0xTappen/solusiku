import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyFirebaseIdToken } from "@/lib/mobile/firebase";
import { getCurrentUser } from "@/lib/auth";
import {
  apiError,
  authenticateMobile,
  failure,
  single,
} from "@/lib/mobile/http";

export async function POST(request: Request) {
  try {
    const webUser = await getCurrentUser();
    if (!webUser)
      return failure(
        401,
        "UNAUTHORIZED",
        "Sign in to your Solusiku account before linking Firebase.",
      );
    const body = z
      .object({ idToken: z.string().min(1) })
      .safeParse(await request.json());
    if (!body.success)
      return failure(
        400,
        "VALIDATION_ERROR",
        "A Firebase ID token is required.",
      );
    let decoded;
    try {
      decoded = await verifyFirebaseIdToken(body.data.idToken);
    } catch {
      return failure(
        401,
        "INVALID_TOKEN",
        "Firebase ID token is invalid or expired.",
      );
    }
    const existing = await prisma.firebaseAccount.findFirst({
      where: { OR: [{ firebaseUid: decoded.uid }, { userId: webUser.id }] },
    });
    if (existing)
      return failure(
        409,
        "ACCOUNT_ALREADY_LINKED",
        "This Solusiku account or Firebase identity is already linked.",
      );
    const link = await prisma.firebaseAccount.create({
      data: { firebaseUid: decoded.uid, userId: webUser.id },
    });
    return single(
      { linked: true, linkedAt: link.createdAt.toISOString() },
      201,
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function GET(request: Request) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    const user = await prisma.user.findUnique({
      where: { id: auth.user.id },
      include: {
        profile: true,
        talentProfile: { include: { skills: { include: { skill: true } } } },
        businessProfile: true,
      },
    });
    if (!user) return failure(404, "NOT_FOUND", "Account not found.");
    const title = user.talentProfile?.title ?? null;
    const businessName = user.businessProfile?.companyName ?? null;
    const complete = [
      user.name,
      user.avatarUrl,
      user.profile?.bio,
      title ?? businessName,
    ].filter(Boolean).length;
    return single({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      profilePhoto: user.avatarUrl,
      professionalTitle: title,
      businessName,
      profileCompleteness: Math.round((complete / 4) * 100),
      accountStatus: user.isActive ? "ACTIVE" : "DISABLED",
      isVerified: user.isVerified,
    });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    const schema = z
      .object({
        name: z.string().trim().min(2).max(100).optional(),
        avatarUrl: z.string().url().max(2048).nullable().optional(),
        city: z.string().trim().max(100).nullable().optional(),
        bio: z.string().trim().max(2000).nullable().optional(),
        professionalTitle: z.string().trim().min(2).max(120).optional(),
        businessName: z.string().trim().min(2).max(160).optional(),
      })
      .strict();
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success || !Object.keys(parsed.data).length)
      return failure(
        400,
        "VALIDATION_ERROR",
        "Provide valid profile fields to update.",
      );
    const { name, avatarUrl, city, bio, professionalTitle, businessName } =
      parsed.data;
    const updated = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: auth.user.id },
        data: { name, avatarUrl, city },
      });
      if (bio !== undefined)
        await tx.profile.upsert({
          where: { userId: auth.user.id },
          create: { userId: auth.user.id, bio },
          update: { bio },
        });
      if (professionalTitle !== undefined && auth.user.role === "TALENT")
        await tx.talentProfile.update({
          where: { userId: auth.user.id },
          data: { title: professionalTitle },
        });
      if (businessName !== undefined && auth.user.role === "CLIENT")
        await tx.businessProfile.update({
          where: { userId: auth.user.id },
          data: { companyName: businessName },
        });
      return tx.user.findUnique({
        where: { id: auth.user.id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          avatarUrl: true,
          city: true,
        },
      });
    });
    return single(updated);
  } catch (error) {
    return apiError(error);
  }
}
