import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { provisionFirebaseUser } from "@/lib/mobile/firebase";
import { failure, single } from "@/lib/mobile/http";
import { logAudit } from "@/lib/audit";

const mobileRegisterSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(100),
  email: z.string().trim().toLowerCase().email("Format email tidak valid.").max(254),
  password: z.string().min(6, "Kata sandi minimal 6 karakter.").max(128),
  role: z.enum(["CLIENT", "TALENT"], {
    errorMap: () => ({ message: "Pilih peran CLIENT atau TALENT." }),
  }),
});

export async function POST(request: Request) {
  try {
    const json = await request.json().catch(() => null);
    const parsed = mobileRegisterSchema.safeParse(json);
    if (!parsed.success) {
      return failure(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Data pendaftaran tidak valid.",
      );
    }

    const { name, email, password, role } = parsed.data;

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });
    if (existingUser) {
      return failure(
        409,
        "EMAIL_EXISTS",
        "Email sudah terdaftar. Silakan login.",
      );
    }

    const passwordHash = await hashPassword(password);

    // Create Neon user and related role profile
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role,
        isVerified: false,
        profile: {
          create: {
            bio:
              role === "CLIENT"
                ? "Pemilik UMKM Indonesia"
                : "Talenta IT Profesional",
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
                  companyName: `${name} Business`,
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

    let firebaseUid: string;
    try {
      firebaseUid = await provisionFirebaseUser(email, password);
    } catch (provisionError) {
      console.error("Firebase provisioning during mobile register failed:", provisionError);
      // Clean up orphaned neon user if firebase provisioning fails
      await prisma.user.delete({ where: { id: user.id } }).catch(() => {});
      return failure(
        500,
        "FIREBASE_PROVISIONING_FAILED",
        "Gagal membuat sesi autentikasi Firebase. Silakan coba lagi.",
      );
    }

    await prisma.firebaseAccount.create({
      data: { firebaseUid, userId: user.id },
    });

    await logAudit({
      userId: user.id,
      action: "USER_REGISTER",
      entityType: "User",
      entityId: user.id,
      details: { role: user.role, platform: "mobile" },
    }).catch(() => {});

    return single(
      {
        user,
        firebaseUid,
      },
      201,
    );
  } catch (error) {
    console.error("Mobile register error:", error);
    return failure(500, "INTERNAL_ERROR", "Layanan registrasi tidak tersedia.");
  }
}
