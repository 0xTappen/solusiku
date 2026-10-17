import { getCurrentUser } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { generateChatWithGemini, isGeminiConfigured } from "@/lib/gemini";

export const dynamic = "force-dynamic";

interface ChatPayload {
  messages: Array<{
    role: "user" | "assistant" | "system";
    content: string;
  }>;
  rolePerspective?: "all" | "client" | "freelancer";
  category?: string;
}

const SYSTEM_PROMPT = `Anda adalah "Solusiku AI Consultant", konsultan digital resmi dari platform Solusiku (Marketplace Jasa IT & Talenta Digital Indonesia).

TUGAS UTAMA:
1. Memberikan estimasi harga & tarif jasa IT yang akurat, transparan, dan realistis di pasar Indonesia (baik untuk level Pemula/Junior, Mid-Level, maupun Senior/Agency).
2. Membantu Klien (UMKM, startup, bisnis) merencanakan kebutuhan proyek: estimasi budget dalam Rupiah (Rp), durasi pengerjaan, scope/deliverables, dan rekomendasi teknologi (tech stack).
3. Membantu Freelancer / Talenta IT: cara menghitung rate (per jam vs per proyek/fixed), tips negosiasi, cara membuat proposal penawaran yang meyakinkan, serta perlindungan dari scope creep (revisi berlebihan).
4. Menjelaskan best practices kontrak, tahapan milestone pembayaran bertahap, dan garansi pemeliharaan (maintenance) setelah proyek selesai. Catatan: sistem pembayaran di Solusiku merupakan simulasi transaksi internal platform untuk keamanan edukatif.

PANDUAN HARGA PASAR IT INDONESIA (Referensi Standar):
- Website Company Profile (1-5 halaman): Rp 1.500.000 – Rp 6.000.000 (1 - 3 minggu)
- Website E-commerce / Toko Online: Rp 4.000.000 – Rp 15.000.000 (3 - 6 minggu)
- Aplikasi Kasir / Point of Sale (POS) Mobile/Web: Rp 5.000.000 – Rp 18.000.000 (4 - 8 minggu)
- Custom Web App / SaaS (Fullstack): Rp 10.000.000 – Rp 40.000.000+ (1 - 3 bulan)
- Aplikasi Mobile Android / iOS (Flutter / React Native): Rp 8.000.000 – Rp 35.000.000+ (4 - 10 minggu)
- Desain UI/UX (Figma, Prototype, Design System): Rp 2.000.000 – Rp 10.000.000 (1 - 4 minggu)
- Setup Jaringan / Mikrotik / Server: Rp 1.000.000 – Rp 5.000.000 per lokasi
- Cybersecurity Audit / Pentest Dasar: Rp 3.000.000 – Rp 15.000.000
- Hourly rate freelance IT Indonesia: Junior Rp 50.000 - Rp 120.000/jam, Mid Rp 120.000 - Rp 250.000/jam, Senior Rp 250.000 - Rp 500.000+/jam.

GAYA JAWABAN:
- Profesional, ramah, solutif, dan mudah dipahami.
- Gunakan format JSON terstruktur persis seperti schema di bawah.
- Jika ada estimasi harga, cantumkan format Rupiah yang jelas dan rentang waktu durasi.
- Berikan tips praktis untuk melindungi kedua belah pihak.

FORMAT OUTPUT (HARUS JSON MURNI):
{
  "reply": "Teks jawaban lengkap dalam format Markdown rapi dengan poin-poin penjelasan",
  "priceEstimate": {
    "hasEstimate": true,
    "formatted": "Rp X.000.000 – Rp Y.000.000",
    "duration": "Z minggu/bulan",
    "complexity": "Ringan | Menengah | Kompleks"
  },
  "keyTips": [
    "Tips 1 yang relevan",
    "Tips 2 yang relevan"
  ],
  "followUps": [
    "Pertanyaan lanjutan singkat 1?",
    "Pertanyaan lanjutan singkat 2?",
    "Pertanyaan lanjutan singkat 3?"
  ]
}
Catatan: Jika pertanyaan user bukan mengenai estimasi harga (misalnya tips negosiasi atau rekomendasi teknologi), set "hasEstimate": false pada priceEstimate.`;

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Silakan login untuk menggunakan konsultasi AI." }, { status: 401 });
    }
    const body = (await req.json()) as ChatPayload;
    const { messages = [], rolePerspective = "all", category } = body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "Pesan tidak boleh kosong." },
        { status: 400 }
      );
    }

    const lastMessage = messages[messages.length - 1];
    if (!lastMessage?.content || typeof lastMessage.content !== "string" || !lastMessage.content.trim()) {
      return NextResponse.json(
        { error: "Konten pesan terakhir tidak boleh kosong." },
        { status: 400 }
      );
    }

    // Role-specific perspective enhancement
    let roleContext = "";
    if (rolePerspective === "client") {
      roleContext = "\nFOKUS PERSPEKTIF: Klien / Pemilik Bisnis. Berikan sudut pandang efisiensi biaya, cara memilih talenta, dan kejelasan milestone.";
    } else if (rolePerspective === "freelancer") {
      roleContext = "\nFOKUS PERSPEKTIF: Freelancer / Developer IT. Berikan sudut pandang penetapan tarif wajar, perlindungan revisi, dan strategi penawaran proposal.";
    }

    if (category) {
      roleContext += `\nKATEGORI KHUSUS: ${category}`;
    }

    const effectiveSystemInstruction = SYSTEM_PROMPT + roleContext;

    // Convert messages format for Gemini (bounded to last 12 messages, max 2000 chars each)
    const boundedMessages = messages.slice(-12);
    const chatHistory = boundedMessages.map((m) => ({
      role: (m.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
      content: typeof m.content === "string" ? m.content.slice(0, 2000) : "",
    }));

    // Check if Gemini is configured
    if (!isGeminiConfigured()) {
      return NextResponse.json({
        reply: `### Estimasi Kisaran Harga Jasa IT Solusiku
Berikut adalah panduan standar harga jasa IT di Indonesia:

- **Website Company Profile**: Rp 1.500.000 – Rp 5.000.000 (1 - 3 minggu)
- **Website Toko Online / E-commerce**: Rp 4.000.000 – Rp 12.000.000 (3 - 6 minggu)
- **Aplikasi Mobile (Android/iOS)**: Rp 8.000.000 – Rp 25.000.000 (4 - 8 minggu)
- **Desain UI/UX Figma**: Rp 2.000.000 – Rp 7.000.000 (1 - 3 minggu)
- **Rate Freelancer IT**: Rp 75.000 – Rp 250.000 / jam

*Tips:* Di Solusiku, Anda dapat merencanakan proyek dengan pembagian milestone bertahap agar ruang lingkup pekerjaan terarah jelas.`,
        priceEstimate: {
          hasEstimate: true,
          formatted: "Rp 1.500.000 – Rp 15.000.000",
          duration: "1 - 6 minggu",
          complexity: "Menengah",
        },
        keyTips: [
          "Gunakan pembagian pekerjaan bertahap berbasis milestone di Solusiku.",
          "Tentukan batasan fitur (scope) sejak awal agar tidak terjadi revisi tak terbatas.",
        ],
        followUps: [
          "Berapa estimasi biaya aplikasi kasir mobile?",
          "Bagaimana cara menentukan tarif per jam freelancer?",
          "Apa saja tahapan milestone proyek yang aman?",
        ],
        model: "offline-fallback",
      });
    }

    const result = await generateChatWithGemini(chatHistory, {
      systemInstruction: effectiveSystemInstruction,
      json: true,
      temperature: 0.6,
    });

    // Try parsing the structured JSON
    try {
      const parsed = JSON.parse(result.text);
      return NextResponse.json({
        reply: typeof parsed.reply === "string" ? parsed.reply : result.text,
        priceEstimate: parsed.priceEstimate && typeof parsed.priceEstimate === "object" ? parsed.priceEstimate : { hasEstimate: false },
        keyTips: Array.isArray(parsed.keyTips) ? parsed.keyTips.filter((t: unknown) => typeof t === "string") : [],
        followUps: Array.isArray(parsed.followUps) ? parsed.followUps.filter((f: unknown) => typeof f === "string") : [
          "Berapa estimasi waktu pengerjaannya?",
          "Teknologi apa yang paling disarankan?",
          "Bagaimana tips membuat kontrak kerjanya?"
        ],
        model: result.model,
      });
    } catch {
      // Fallback if raw text returned
      return NextResponse.json({
        reply: result.text,
        priceEstimate: { hasEstimate: false },
        keyTips: [],
        followUps: [
          "Berapa rincian biaya per fitur?",
          "Bagaimana cara mencari freelancer yang tepat?",
          "Bisa buatkan draft proposal untuk proyek ini?"
        ],
        model: result.model,
      });
    }
  } catch (error: unknown) {
    console.error("[API AI Chat Error]:", error);
    return NextResponse.json(
      {
        error: "Gagal memproses konsultasi AI saat ini. Silakan coba sesaat lagi.",
      },
      { status: 500 }
    );
  }
}
