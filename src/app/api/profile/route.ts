import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PUT(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { name, phone, city, bio, businessProfile, talentProfile } = body;

    // 1. Update basic user info
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: name || user.name,
        phone: phone !== undefined ? phone : user.phone,
        city: city !== undefined ? city : user.city,
      },
    });

    // 2. Update bio
    if (bio !== undefined) {
      await prisma.profile.upsert({
        where: { userId: user.id },
        create: { userId: user.id, bio },
        update: { bio },
      });
    }

    // 3. Update Business Profile if CLIENT
    if (user.role === "CLIENT" && businessProfile) {
      await prisma.businessProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          companyName: businessProfile.companyName || `${user.name} Store`,
          industry: businessProfile.industry || "General",
          companySize: businessProfile.companySize || "1-10",
          address: businessProfile.address,
          city: businessProfile.city || city,
          website: businessProfile.website,
          npwp: businessProfile.npwp,
        },
        update: {
          companyName: businessProfile.companyName,
          industry: businessProfile.industry,
          companySize: businessProfile.companySize,
          address: businessProfile.address,
          city: businessProfile.city || city,
          website: businessProfile.website,
          npwp: businessProfile.npwp,
        },
      });
    }

    // 4. Update Talent Profile if TALENT
    if (user.role === "TALENT" && talentProfile) {
      await prisma.talentProfile.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          title: talentProfile.title || "IT Specialist",
          category: talentProfile.category || "Web Development",
          hourlyRate: Number(talentProfile.hourlyRate) || 100000,
          experienceYears: Number(talentProfile.experienceYears) || 1,
          education: talentProfile.education,
          bio: bio || talentProfile.bio,
          githubUrl: talentProfile.githubUrl,
          portfolioUrl: talentProfile.portfolioUrl,
        },
        update: {
          title: talentProfile.title,
          category: talentProfile.category,
          hourlyRate: Number(talentProfile.hourlyRate),
          experienceYears: Number(talentProfile.experienceYears),
          education: talentProfile.education,
          bio: bio || talentProfile.bio,
          githubUrl: talentProfile.githubUrl,
          portfolioUrl: talentProfile.portfolioUrl,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Profil berhasil diperbarui!",
    });
  } catch (error) {
    console.error("Update profile error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui profil" },
      { status: 500 }
    );
  }
}
