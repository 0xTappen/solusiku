import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "TALENT") {
    return NextResponse.json(
      { error: "Hanya akun Talent yang dapat memperbarui profil Talent." },
      { status: 403 }
    );
  }

  const { reviewId } = await params;

  try {
    const review = await prisma.cVReview.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      return NextResponse.json({ error: "Review CV tidak ditemukan." }, { status: 404 });
    }

    if (review.userId !== user.id) {
      return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
    }

    const body = await req.json();
    const { title, bio, category, skillsToAdd = [] } = body;

    const sanitizedTitle = typeof title === "string" && title.trim() ? title.trim().slice(0, 100) : undefined;
    const sanitizedBio = typeof bio === "string" && bio.trim() ? bio.trim().slice(0, 2000) : undefined;
    const sanitizedCategory = typeof category === "string" && category.trim() ? category.trim().slice(0, 50) : undefined;
    const validSkills: string[] = Array.isArray(skillsToAdd)
      ? skillsToAdd
          .filter((s: unknown): s is string => typeof s === "string" && s.trim().length > 0)
          .map((s: string) => s.trim().slice(0, 40))
          .slice(0, 20)
      : [];

    const result = await prisma.$transaction(async (tx) => {
      // Ensure talentProfile exists
      const talentProfile = await tx.talentProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          title: sanitizedTitle || "IT Specialist",
          bio: sanitizedBio || null,
          category: sanitizedCategory || "Web Development",
        },
        update: {
          ...(sanitizedTitle ? { title: sanitizedTitle } : {}),
          ...(sanitizedBio ? { bio: sanitizedBio } : {}),
          ...(sanitizedCategory ? { category: sanitizedCategory } : {}),
        },
      });

      // Update Profile bio if provided
      if (sanitizedBio) {
        await tx.profile.upsert({
          where: { userId: user.id },
          create: { userId: user.id, bio: sanitizedBio },
          update: { bio: sanitizedBio },
        });
      }

      // Process skills to add
      const addedSkills: string[] = [];
      for (const skillName of validSkills) {
        let skill = await tx.skill.findUnique({
          where: { name: skillName },
        });

        if (!skill) {
          skill = await tx.skill.create({
            data: {
              name: skillName,
              category: sanitizedCategory || "Software Engineering",
            },
          });
        }

        await tx.talentSkill.upsert({
          where: {
            talentProfileId_skillId: {
              talentProfileId: talentProfile.id,
              skillId: skill.id,
            },
          },
          create: {
            talentProfileId: talentProfile.id,
            skillId: skill.id,
            proficiency: "INTERMEDIATE",
            yearsOfExp: 1,
          },
          update: {},
        });

        addedSkills.push(skillName);
      }

      return { talentProfile, addedSkills };
    });

    return NextResponse.json({
      success: true,
      message: "Profil Talent berhasil diperbarui berdasarkan rekomendasi AI CV Review!",
      updatedFields: {
        title: sanitizedTitle || result.talentProfile.title,
        bio: sanitizedBio || result.talentProfile.bio,
        category: sanitizedCategory || result.talentProfile.category,
        addedSkills: result.addedSkills,
      },
    });
  } catch (error: any) {
    console.error("Apply to profile error:", error);
    return NextResponse.json(
      { error: error.message || "Gagal menerapkan rekomendasi ke profil." },
      { status: 500 }
    );
  }
}
