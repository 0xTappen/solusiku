import { prisma } from "./prisma";
import { generateWithGemini, isGeminiConfigured } from "./gemini";

export interface ProjectBriefOutput {
  title: string;
  category: string;
  description: string;
  budgetMin: number;
  budgetMax: number;
  complexityLevel: "ENTRY" | "INTERMEDIATE" | "EXPERT";
  estimatedDuration: string;
  suggestedStack: string[];
  aiSummary: string;
}

export interface ProposalAssistantOutput {
  coverLetter: string;
  proposedBudget: number;
  proposedDuration: string;
  milestonesPlan: Array<{
    title: string;
    description: string;
    amountPercentage: number;
    estimatedDays: number;
  }>;
}

// ----------------------------------------------------------------------
// 1. PROJECT BRIEF ASSISTANT (UMKM -> Structured Technical Brief)
// ----------------------------------------------------------------------
export async function generateProjectBrief(
  rawProblem: string,
  businessType?: string,
  targetBudget?: string
): Promise<ProjectBriefOutput> {
  // 1. Google Gemini (Economical, fast flash-lite model)
  if (isGeminiConfigured()) {
    try {
      const prompt = `Kebutuhan UMKM: "${rawProblem}". Jenis Usaha: "${businessType || "UMKM Umum"}". Estimasi Budget Pengguna: "${targetBudget || "Belum ditentukan"}".`;
      const systemInstruction = `Anda adalah konsultan IT senior untuk UMKM Indonesia di platform Solusiku.
Tugas Anda adalah mengubah kebutuhan bisnis UMKM yang seringkali awam/sederhana menjadi Project Brief yang terstruktur, profesional, dan realistis untuk dikerjakan talenta IT (freelancer/junior dev).
Balas HANYA dalam format JSON valid tanpa tanda markdown (seperti \`\`\`json) dengan schema:
{
  "title": "Judul Project yang jelas dan menarik",
  "category": "Web Development" | "Mobile App" | "UI/UX Design" | "Network & Server" | "Cybersecurity" | "IT Support",
  "description": "Deskripsi terstruktur mencakup: 1. Latar Belakang & Tujuan, 2. Ruang Lingkup Pekerjaan (Scope), 3. Fitur Utama & Deliverables, 4. Kriteria Penerimaan (Acceptance Criteria)",
  "budgetMin": 1500000,
  "budgetMax": 4000000,
  "complexityLevel": "ENTRY" | "INTERMEDIATE" | "EXPERT",
  "estimatedDuration": "2-3 Minggu",
  "suggestedStack": ["React", "Node.js", "Tailwind CSS"],
  "aiSummary": "Ringkasan 2 kalimat tentang esensi project dan rekomendasi untuk UMKM."
}`;

      const res = await generateWithGemini(prompt, {
        json: true,
        systemInstruction,
        temperature: 0.7,
      });

      const parsed = JSON.parse(res.text);
      return {
        title: parsed.title || "Proyek Pengembangan IT UMKM",
        category: parsed.category || "Web Development",
        description: parsed.description || rawProblem,
        budgetMin: Number(parsed.budgetMin) || 1500000,
        budgetMax: Number(parsed.budgetMax) || 3500000,
        complexityLevel: parsed.complexityLevel || "INTERMEDIATE",
        estimatedDuration: parsed.estimatedDuration || "2-4 Minggu",
        suggestedStack: Array.isArray(parsed.suggestedStack) ? parsed.suggestedStack : ["Next.js", "PostgreSQL"],
        aiSummary: parsed.aiSummary || "Brief siap direview dan dipublikasikan.",
      };
    } catch (err) {
      console.warn("Gemini API brief generation failed or timed out, falling back:", err);
    }
  }

  // 2. OpenAI Fallback
  const apiKey = process.env.OPENAI_API_KEY;

  if (apiKey && apiKey.startsWith("sk-")) {
    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `Anda adalah konsultan IT senior untuk UMKM Indonesia di platform Solusiku.
Tugas Anda adalah mengubah kebutuhan bisnis UMKM yang seringkali awam/sederhana menjadi Project Brief yang terstruktur, profesional, dan realistis untuk dikerjakan talenta IT (freelancer/junior dev).
Balas HANYA dalam format JSON valid tanpa tanda markdown (seperti \`\`\`json) dengan schema:
{
  "title": "Judul Project yang jelas dan menarik",
  "category": "Web Development" | "Mobile App" | "UI/UX Design" | "Network & Server" | "Cybersecurity" | "IT Support",
  "description": "Deskripsi terstruktur mencakup: 1. Latar Belakang & Tujuan, 2. Ruang Lingkup Pekerjaan (Scope), 3. Fitur Utama & Deliverables, 4. Kriteria Penerimaan (Acceptance Criteria)",
  "budgetMin": 1500000,
  "budgetMax": 4000000,
  "complexityLevel": "ENTRY" | "INTERMEDIATE" | "EXPERT",
  "estimatedDuration": "2-3 Minggu",
  "suggestedStack": ["React", "Node.js", "Tailwind CSS"],
  "aiSummary": "Ringkasan 2 kalimat tentang esensi project dan rekomendasi untuk UMKM."
}`,
            },
            {
              role: "user",
              content: `Kebutuhan UMKM: "${rawProblem}". Jenis Usaha: "${businessType || "UMKM Umum"}". Estimasi Budget Pengguna: "${targetBudget || "Belum ditentukan"}".`,
            },
          ],
          response_format: { type: "json_object" },
          temperature: 0.7,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const content = data.choices[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content);
          return {
            title: parsed.title,
            category: parsed.category,
            description: parsed.description,
            budgetMin: Number(parsed.budgetMin) || 1500000,
            budgetMax: Number(parsed.budgetMax) || 3500000,
            complexityLevel: parsed.complexityLevel || "INTERMEDIATE",
            estimatedDuration: parsed.estimatedDuration || "2-4 Minggu",
            suggestedStack: Array.isArray(parsed.suggestedStack) ? parsed.suggestedStack : ["Next.js", "PostgreSQL"],
            aiSummary: parsed.aiSummary || "Brief siap direview dan dipublikasikan.",
          };
        }
      }
    } catch (err) {
      console.warn("OpenAI API call failed or timed out, using Solusiku Intelligent Rule Engine fallback:", err);
    }
  }

  // ----------------------------------------------------------------------
  // Intelligent Fallback Rule Engine (Zero external API dependencies!)
  // Accurately parses keywords from Indonesian UMKM language
  // ----------------------------------------------------------------------
  const lower = rawProblem.toLowerCase();

  let category = "Web Development";
  let suggestedStack = ["Next.js", "Tailwind CSS", "PostgreSQL", "Vercel"];
  let budgetMin = 1500000;
  let budgetMax = 3500000;
  let duration = "2-3 Minggu";
  let complexity: "ENTRY" | "INTERMEDIATE" | "EXPERT" = "INTERMEDIATE";

  if (lower.includes("desain") || lower.includes("figma") || lower.includes("logo") || lower.includes("ui") || lower.includes("ux")) {
    category = "UI/UX Design";
    suggestedStack = ["Figma", "Design System", "Prototyping", "Adobe Illustrator"];
    budgetMin = 800000;
    budgetMax = 2500000;
    duration = "1-2 Minggu";
    complexity = "ENTRY";
  } else if (lower.includes("aplikasi") || lower.includes("android") || lower.includes("ios") || lower.includes("mobile") || lower.includes("hp")) {
    category = "Mobile App";
    suggestedStack = ["Flutter", "React Native", "Firebase", "REST API"];
    budgetMin = 3000000;
    budgetMax = 7000000;
    duration = "3-5 Minggu";
    complexity = "INTERMEDIATE";
  } else if (lower.includes("jaringan") || lower.includes("mikrotik") || lower.includes("wifi") || lower.includes("cctv") || lower.includes("server") || lower.includes("vps")) {
    category = "Network & Server";
    suggestedStack = ["MikroTik", "Linux Ubuntu Server", "Nginx", "WireGuard VPN", "Docker"];
    budgetMin = 1000000;
    budgetMax = 3000000;
    duration = "1-2 Minggu";
    complexity = "INTERMEDIATE";
  } else if (lower.includes("keamanan") || lower.includes("hack") || lower.includes("security") || lower.includes("audit") || lower.includes("vulnerability")) {
    category = "Cybersecurity";
    suggestedStack = ["OWASP ZAP", "Nessus", "Burp Suite", "SSL/TLS Hardening", "Penetration Testing"];
    budgetMin = 2500000;
    budgetMax = 6000000;
    duration = "2-3 Minggu";
    complexity = "EXPERT";
  } else if (lower.includes("kasir") || lower.includes("pos") || lower.includes("toko") || lower.includes("warung") || lower.includes("inventori")) {
    category = "Web Development";
    suggestedStack = ["Next.js", "Prisma ORM", "SQLite/PostgreSQL", "Thermal Receipt Printer API", "Tailwind CSS"];
    budgetMin = 2000000;
    budgetMax = 4500000;
    duration = "3-4 Minggu";
    complexity = "INTERMEDIATE";
  }

  const generatedTitle = `Pengembangan Solusi ${category}: ${businessType ? businessType + " - " : ""}${rawProblem.slice(0, 40).trim()}...`;

  const structuredDescription = `### 1. Latar Belakang & Kebutuhan Bisnis
UMKM ${businessType ? `di bidang ${businessType}` : "kami"} memerlukan solusi teknologi informasi handal untuk menjawab kebutuhan:
> "${rawProblem}"

### 2. Ruang Lingkup Pekerjaan (Scope of Work)
- Analisis kebutuhan alur kerja dan konfigurasi sistem.
- Pembuatan antarmuka pengguna yang bersih, responsif, dan mudah digunakan oleh staf operasional.
- Implementasi fungsionalitas inti sesuai kebutuhan pencatatan dan otomasi usaha.
- Pengujian menyeluruh (testing) serta penyesuaian awal data.

### 3. Deliverables Utama
1. Source code lengkap atau konfigurasi sistem yang siap digunakan (production-ready).
2. Dokumentasi petunjuk penggunaan (User Guide sederhana untuk staf UMKM).
3. Sesi serah terima singkat (walkthrough) via Google Meet / Zoom.
4. Masa garansi perbaikan bug minor selama 14 hari setelah approval.

### 4. Kriteria Penerimaan (Acceptance Criteria)
- Sistem berjalan lancar pada perangkat target (browser desktop & mobile / tablet).
- Seluruh alur data transaksi/katalog tersimpan dengan aman dan akurat.
- Kode bersih, berstruktur rapi, serta terdokumentasi dengan baik.`;

  return {
    title: generatedTitle,
    category,
    description: structuredDescription,
    budgetMin,
    budgetMax,
    complexityLevel: complexity,
    estimatedDuration: duration,
    suggestedStack,
    aiSummary: `AI telah menyusun kebutuhan Anda menjadi paket project ${category} dengan estimasi durasi ${duration}. Anda dapat mengedit rincian sebelum mempublikasikannya.`,
  };
}

// ----------------------------------------------------------------------
// 2. TALENT PROPOSAL ASSISTANT (Project Brief -> Tailored Proposal)
// ----------------------------------------------------------------------
export async function generateTalentProposal(
  projectTitle: string,
  projectDescription: string,
  talentName: string,
  talentTitle: string,
  talentSkills: string[]
): Promise<ProposalAssistantOutput> {
  // 1. Google Gemini (Economical, fast flash-lite model)
  if (isGeminiConfigured()) {
    try {
      const prompt = `Project: "${projectTitle}".
Deskripsi: "${projectDescription.slice(0, 500)}".
Talenta: "${talentName}", Peran: "${talentTitle}".
Keahlian: ${talentSkills.join(", ")}.`;

      const systemInstruction = `Anda adalah asisten karier IT untuk freelancer/talenta di Solusiku.
Tugas Anda adalah membantu talenta menyusun proposal/bidding yang profesional, persuasif, solutif, dan ramah untuk UMKM.
Balas HANYA dalam format JSON valid:
{
  "coverLetter": "Surat penawaran profesional, menjelaskan pendekatan teknis, portofolio relevan, dan komitmen waktu.",
  "proposedBudget": 2500000,
  "proposedDuration": "14 Hari",
  "milestonesPlan": [
    { "title": "Fase 1: Wireframe & Arsitektur Database", "description": "Desain skema dan mockup awal", "amountPercentage": 30, "estimatedDays": 4 },
    { "title": "Fase 2: Implementasi Fitur Utama", "description": "Pengerjaan core system dan integrasi", "amountPercentage": 50, "estimatedDays": 7 },
    { "title": "Fase 3: Testing & Serah Terima", "description": "Testing, deploy, dan panduan penggunaan", "amountPercentage": 20, "estimatedDays": 3 }
  ]
}`;

      const res = await generateWithGemini(prompt, {
        json: true,
        systemInstruction,
        temperature: 0.7,
      });

      return JSON.parse(res.text);
    } catch (err) {
      console.warn("Gemini API proposal generation failed, falling back:", err);
    }
  }

  // 2. OpenAI Fallback
  const apiKey = process.env.OPENAI_API_KEY;

  if (apiKey && apiKey.startsWith("sk-")) {
    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `Anda adalah asisten karier IT untuk freelancer/talenta di Solusiku.
Tugas Anda adalah membantu talenta menyusun proposal/bidding yang profesional, persuasif, solutif, dan ramah untuk UMKM.
Balas HANYA dalam format JSON valid:
{
  "coverLetter": "Surat penawaran profesional, menjelaskan pendekatan teknis, portofolio relevan, dan komitmen waktu.",
  "proposedBudget": 2500000,
  "proposedDuration": "14 Hari",
  "milestonesPlan": [
    { "title": "Fase 1: Wireframe & Arsitektur Database", "description": "Desain skema dan mockup awal", "amountPercentage": 30, "estimatedDays": 4 },
    { "title": "Fase 2: Implementasi Fitur Utama", "description": "Pengerjaan core system dan integrasi", "amountPercentage": 50, "estimatedDays": 7 },
    { "title": "Fase 3: Testing & Serah Terima", "description": "Testing, deploy, dan panduan penggunaan", "amountPercentage": 20, "estimatedDays": 3 }
  ]
}`,
            },
            {
              role: "user",
              content: `Project: "${projectTitle}".
Deskripsi: "${projectDescription.slice(0, 500)}".
Talenta: "${talentName}", Peran: "${talentTitle}".
Keahlian: ${talentSkills.join(", ")}.`,
            },
          ],
          response_format: { type: "json_object" },
          temperature: 0.7,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const content = data.choices[0]?.message?.content;
        if (content) {
          return JSON.parse(content);
        }
      }
    } catch (err) {
      console.warn("AI Proposal fallback triggered:", err);
    }
  }

  // Fallback intelligent proposal generator
  const coverLetter = `Halo Bapak/Ibu Pemilik Project,

Perkenalkan, saya ${talentName}, seorang ${talentTitle} yang memiliki spesialisasi dalam ${talentSkills.slice(0, 3).join(", ")}.

Setelah mempelajari deskripsi project "${projectTitle}", saya sangat tertarik untuk membantu UMKM Anda merealisasikan solusi ini dengan standar terbaik dan performa tinggi.

Mengapa saya kandidat yang tepat untuk project ini:
1. Pemahaman Kebutuhan UMKM: Saya memprioritaskan antarmuka yang ramah pengguna, kecepatan loading, dan kemudahan pemeliharaan.
2. Tech Stack Modern: Menggunakan ekosistem ${talentSkills.slice(0, 4).join(", ")} untuk memastikan skalabilitas dan keamanan data.
3. Komunikasi Transparan: Saya menyediakan update progress berkala per fase serta siap berdiskusi melalui chat Solusiku.

Saya siap segera memulai setelah proposal ini disetujui. Mari kita jadwalkan diskusi singkat untuk mematangkan kebutuhan teknis Anda!

Salam hangat,
${talentName}`;

  return {
    coverLetter,
    proposedBudget: 2200000,
    proposedDuration: "14 Hari",
    milestonesPlan: [
      {
        title: "Milestone 1: Desain Alur & Fondasi Sistem",
        description: "Penyusunan arsitektur sistem, mockup alur kerja, dan persiapan database.",
        amountPercentage: 35,
        estimatedDays: 4,
      },
      {
        title: "Milestone 2: Implementasi Fitur Utama & Integrasi",
        description: "Pengembangan seluruh logika fitur utama, integrasi data, dan tampilan responsif.",
        amountPercentage: 45,
        estimatedDays: 7,
      },
      {
        title: "Milestone 3: Pengujian, Deployment & Serah Terima",
        description: "Testing menyeluruh, perbaikan bug, panduan penggunaan, dan peluncuran.",
        amountPercentage: 20,
        estimatedDays: 3,
      },
    ],
  };
}

// ----------------------------------------------------------------------
// 3. TALENT RECOMMENDATION ENGINE (Matches Talents for Project)
// ----------------------------------------------------------------------
export async function getRecommendedTalentsForProject(projectCategory: string, requiredSkills: string[]) {
  const talents = await prisma.user.findMany({
    where: {
      role: "TALENT",
      isActive: true,
      talentProfile: {
        isNot: null,
      },
    },
    include: {
      talentProfile: {
        include: {
          skills: {
            include: {
              skill: true,
            },
          },
        },
      },
    },
    take: 6,
  });

  return talents.map((t) => {
    const profile = t.talentProfile;
    const talentSkills = profile?.skills.map((s) => s.skill.name.toLowerCase()) || [];
    
    // Calculate matching score
    let matchScore = 70; // Base score
    if (profile?.category.toLowerCase() === projectCategory.toLowerCase()) {
      matchScore += 15;
    }

    if (requiredSkills && requiredSkills.length > 0) {
      const matchedCount = requiredSkills.filter((req) =>
        talentSkills.some((ts) => ts.includes(req.toLowerCase()))
      ).length;
      matchScore += Math.min(15, matchedCount * 5);
    }

    if (profile && profile.rating >= 4.8) {
      matchScore += 5;
    }

    return {
      id: t.id,
      name: t.name,
      avatarUrl: t.avatarUrl,
      title: profile?.title || "IT Specialist",
      category: profile?.category || "IT",
      hourlyRate: profile?.hourlyRate || 100000,
      rating: profile?.rating || 5.0,
      reviewCount: profile?.reviewCount || 0,
      completedProjects: profile?.completedProjects || 0,
      skills: profile?.skills.map((s) => s.skill.name) || [],
      matchScore: Math.min(99, matchScore),
    };
  }).sort((a, b) => b.matchScore - a.matchScore);
}
