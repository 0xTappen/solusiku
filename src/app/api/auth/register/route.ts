import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setAuthCookie } from "@/lib/auth";
import { registerSchema } from "@/lib/validations";
import { logAudit } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data tidak valid" },
        { status: 400 }
      );
    }

    const { name, email, password, role } = parsed.data;

    // Check existing email
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan login." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    // Create user and base profile
    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        passwordHash,
        role,
        isVerified: false,
        profile: {
          create: {
            bio: role === "CLIENT" ? "Pemilik UMKM Indonesia" : "Talenta IT Profesional",
          },
        },
        ...(role === "TALENT"
          ? {
              talentProfile: {
                create: {
                  title: "Junior IT Specialist",
                  category: "Web Development",
                  hourlyRate: 100000,
                  experienceYears: 1,
                  availabilityStatus: "AVAILABLE",
                },
              },
            }
          : {
              businessProfile: {
                create: {
                  companyName: `${name} Store`,
                  industry: "Retail & Services",
                  companySize: "1-10",
                },
              },
            }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    await setAuthCookie({
      userId: user.id,
      email: user.email,
      role: user.role as "CLIENT" | "TALENT" | "ADMIN",
      name: user.name,
    });

    await logAudit({
      userId: user.id,
      action: "USER_REGISTER",
      entityType: "User",
      entityId: user.id,
      details: { role: user.role },
    });

    return NextResponse.json({
      success: true,
      user,
      message: "Registrasi berhasil!",
    });
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses registrasi" },
      { status: 500 }
    );
  }
}
