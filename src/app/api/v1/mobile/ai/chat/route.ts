import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authenticateMobile, failure } from "@/lib/mobile/http";
import { generateChatWithGemini, isGeminiConfigured } from "@/lib/gemini";

const schema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) }).strict()).min(1).max(30),
  category: z.string().trim().max(80).optional(),
}).strict();

const prompt = `Anda adalah konsultan digital Solusiku untuk bisnis UMKM dan talenta IT di Indonesia. Jawab dalam Bahasa Indonesia secara ringkas, akurat, dan praktis. Jangan mengaku sebagai manusia. Jangan membuat transaksi, data proyek, atau harga pasar seolah-olah pasti; beri label estimasi bila memberi rentang biaya. Berikan saran scope, teknologi, durasi, proposal, dan milestone sesuai konteks.`;

export async function POST(request: Request) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return failure(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid chat request.");
    if (!isGeminiConfigured()) return failure(503, "AI_UNAVAILABLE", "Konsultasi AI belum tersedia.");
    const recentCount = await prisma.aIInteraction.count({ where: { userId: auth.user.id, createdAt: { gte: new Date(Date.now() - 60_000) } } });
    if (recentCount >= 10) return failure(429, "RATE_LIMITED", "Batas permintaan AI tercapai. Coba lagi sebentar.");
    const roleContext = auth.user.role === "CLIENT"
      ? "Berikan sudut pandang pemilik bisnis: efisiensi biaya, kebutuhan proyek yang jelas, pemilihan talenta, dan milestone."
      : auth.user.role === "TALENT"
        ? "Berikan sudut pandang talenta IT: tarif wajar, proposal, negosiasi sehat, batas scope, dan perlindungan milestone."
        : "Berikan saran operasional platform secara umum; jangan tampilkan informasi admin atau data pengguna lain.";
    const categoryContext = parsed.data.category ? `Kategori yang ditanyakan: ${parsed.data.category}.` : "";
    const messages = parsed.data.messages.slice(-12).map((message) => ({ role: message.role, content: message.content }));
    const result = await generateChatWithGemini(messages, { systemInstruction: `${prompt}\n${roleContext}\n${categoryContext}`, json: false, temperature: 0.5, timeoutMs: 30_000 });
    const reply = result.text.trim().slice(0, 8000);
    await prisma.aIInteraction.create({ data: { userId: auth.user.id, type: "CHAT", prompt: messages.map((message) => `${message.role}: ${message.content}`).join("\n").slice(-12_000), response: reply } });
    return Response.json({ success: true, data: { reply, model: result.model } });
  } catch (error) {
    console.error("Mobile AI chat failed", error);
    return failure(
      500,
      "AI_ERROR",
      error instanceof Error ? error.message : "Konsultasi AI gagal diproses. Coba lagi nanti."
    );
  }
}

