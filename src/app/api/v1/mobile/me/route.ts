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
      phone: user.phone,
      city: user.city,
      bio: user.profile?.bio ?? null,
      talentCategory: user.talentProfile?.category ?? null,
      hourlyRate: user.talentProfile?.hourlyRate ?? null,
      experienceYears: user.talentProfile?.experienceYears ?? null,
      education: user.talentProfile?.education ?? null,
      githubUrl: user.talentProfile?.githubUrl ?? null,
      portfolioUrl: user.talentProfile?.portfolioUrl ?? null,
      industry: user.businessProfile?.industry ?? null,
      companySize: user.businessProfile?.companySize ?? null,
      address: user.businessProfile?.address ?? null,
      website: user.businessProfile?.website ?? null,
      npwp: user.businessProfile?.npwp ?? null,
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
    const optionalUrl = z.union([z.string().url().max(2048), z.literal("")]);
    const schema = z.object({
      name: z.string().trim().min(2).max(100).optional(),
      phone: z.string().trim().max(30).optional(),
      avatarUrl: optionalUrl.nullable().optional(),
      city: z.string().trim().max(100).optional(),
      bio: z.string().trim().max(2000).optional(),
      professionalTitle: z.string().trim().min(2).max(120).optional(),
      talentCategory: z.string().trim().min(2).max(100).optional(),
      hourlyRate: z.number().finite().nonnegative().max(100000000).optional(),
      experienceYears: z.number().int().min(0).max(80).optional(),
      education: z.string().trim().max(500).optional(),
      githubUrl: optionalUrl.optional(),
      portfolioUrl: optionalUrl.optional(),
      businessName: z.string().trim().min(2).max(160).optional(),
      industry: z.string().trim().min(2).max(100).optional(),
      companySize: z.string().trim().min(1).max(40).optional(),
      address: z.string().trim().max(500).optional(),
      website: optionalUrl.optional(),
      npwp: z.string().trim().max(40).optional(),
    }).strict();
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success || !Object.keys(parsed.data).length)
      return failure(400, "VALIDATION_ERROR", "Provide valid profile fields to update.");
    const d = parsed.data;
    const talentFields = [d.professionalTitle, d.talentCategory, d.hourlyRate,
      d.experienceYears, d.education, d.githubUrl, d.portfolioUrl];
    const businessFields = [d.businessName, d.industry, d.companySize,
      d.address, d.website, d.npwp];
    if (talentFields.some((value) => value !== undefined) && auth.user.role !== "TALENT")
      return failure(403, "FORBIDDEN", "Only talent accounts can edit talent fields.");
    if (businessFields.some((value) => value !== undefined) && auth.user.role !== "CLIENT")
      return failure(403, "FORBIDDEN", "Only client accounts can edit business fields.");
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: auth.user.id },
        data: { name: d.name, phone: d.phone,
          avatarUrl: d.avatarUrl === undefined ? undefined : d.avatarUrl || null,
          city: d.city },
      });
      if (d.bio !== undefined) await tx.profile.upsert({
        where: { userId: auth.user.id },
        create: { userId: auth.user.id, bio: d.bio },
        update: { bio: d.bio },
      });
      if (talentFields.some((value) => value !== undefined)) {
        const data = { title: d.professionalTitle, category: d.talentCategory,
          hourlyRate: d.hourlyRate, experienceYears: d.experienceYears,
          education: d.education, githubUrl: d.githubUrl,
          portfolioUrl: d.portfolioUrl, bio: d.bio };
        await tx.talentProfile.upsert({
          where: { userId: auth.user.id },
          create: { userId: auth.user.id, ...data,
            title: d.professionalTitle ?? "IT Specialist",
            category: d.talentCategory ?? "Web Development" },
          update: data,
        });
      }
      if (businessFields.some((value) => value !== undefined)) {
        const data = { companyName: d.businessName, industry: d.industry,
          companySize: d.companySize, address: d.address, website: d.website,
          npwp: d.npwp, city: d.city };
        await tx.businessProfile.upsert({
          where: { userId: auth.user.id },
          create: { userId: auth.user.id, ...data,
            companyName: d.businessName ?? `${d.name ?? auth.user.name} Store`,
            industry: d.industry ?? "General" },
          update: data,
        });
      }
    });
    return GET(request);
  } catch (error) {
    return apiError(error);
  }
}
