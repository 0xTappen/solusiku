import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter"),
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
  role: z.enum(["CLIENT", "TALENT"], {
    errorMap: () => ({ message: "Pilih peran Anda: UMKM (Client) atau Talenta IT (Talent)" }),
  }),
});

export const loginSchema = z.object({
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

export const projectSchema = z.object({
  title: z.string().min(5, "Judul project minimal 5 karakter"),
  description: z.string().min(20, "Deskripsi project minimal 20 karakter"),
  category: z.string().min(1, "Pilih kategori jasa IT"),
  budgetMin: z.coerce.number().min(50000, "Budget minimum minimal Rp 50.000"),
  budgetMax: z.coerce.number().min(50000, "Budget maksimum minimal Rp 50.000"),
  complexityLevel: z.enum(["ENTRY", "INTERMEDIATE", "EXPERT"]).default("INTERMEDIATE"),
  estimatedDuration: z.string().min(2, "Estimasi durasi wajib diisi"),
  aiSummary: z.string().optional(),
  aiSuggestedStack: z.string().optional(),
  aiComplexity: z.string().optional(),
});

export const proposalSchema = z.object({
  projectId: z.string().min(1, "Project ID diperlukan"),
  coverLetter: z.string().min(30, "Cover letter minimal 30 karakter untuk menjelaskan penawaran Anda"),
  proposedBudget: z.coerce.number().min(50000, "Nominal penawaran minimal Rp 50.000"),
  proposedDuration: z.string().min(2, "Estimasi waktu pengerjaan wajib diisi"),
  aiAssisted: z.boolean().default(false),
  milestonesPlan: z.string().optional(),
});

export const milestoneSubmissionSchema = z.object({
  milestoneId: z.string().min(1, "Milestone ID diperlukan"),
  submissionNotes: z.string().min(10, "Catatan penyerahan minimal 10 karakter"),
  submissionUrl: z.string().url("URL hasil pekerjaan/preview harus berupa URL yang valid").or(z.literal("")).optional(),
  submissionAttachment: z.string().optional(),
});

export const milestoneReviewSchema = z.object({
  milestoneId: z.string().min(1, "Milestone ID diperlukan"),
  action: z.enum(["APPROVE", "REQUEST_REVISION"]),
  revisionNotes: z.string().optional(),
});

export const ratingReviewSchema = z.object({
  projectId: z.string().min(1, "Project ID diperlukan"),
  contractId: z.string().min(1, "Contract ID diperlukan"),
  receiverId: z.string().min(1, "Penerima review diperlukan"),
  rating: z.coerce.number().min(1).max(5, "Rating antara 1 sampai 5 bintang"),
  comment: z.string().min(5, "Ulasan minimal 5 karakter"),
  roleType: z.enum(["CLIENT_TO_TALENT", "TALENT_TO_CLIENT"]),
});

export const disputeSchema = z.object({
  contractId: z.string().min(1, "Contract ID diperlukan"),
  milestoneId: z.string().optional(),
  reason: z.string().min(3, "Alasan dispute diperlukan"),
  description: z.string().min(20, "Jelaskan kronologi dan detail masalah minimal 20 karakter"),
  evidenceUrl: z.string().optional(),
});

export const talentOnboardingSchema = z.object({
  title: z.string().min(3, "Judul profesi wajib diisi, misal: Full Stack Developer"),
  category: z.string().min(2, "Kategori spesialisasi wajib dipilih"),
  hourlyRate: z.coerce.number().min(20000, "Tarif per jam minimal Rp 20.000"),
  experienceYears: z.coerce.number().min(0, "Tahun pengalaman minimal 0"),
  education: z.string().optional(),
  bio: z.string().min(20, "Bio minimal 20 karakter"),
  portfolioUrl: z.string().optional(),
  githubUrl: z.string().optional(),
});

export const businessOnboardingSchema = z.object({
  companyName: z.string().min(2, "Nama usaha/perusahaan minimal 2 karakter"),
  industry: z.string().min(2, "Bidang usaha/industri wajib dipilih"),
  companySize: z.string().default("1-10"),
  description: z.string().min(10, "Deskripsi usaha minimal 10 karakter"),
  city: z.string().min(2, "Kota operasional wajib diisi"),
  address: z.string().optional(),
  website: z.string().optional(),
  npwp: z.string().optional(),
});

export const aiBriefPromptSchema = z.object({
  rawProblem: z.string().min(10, "Ceritakan kebutuhan bisnis Anda secara singkat"),
  businessType: z.string().optional(),
  targetBudget: z.string().optional(),
});
