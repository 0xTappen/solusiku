import { authenticateMobile, failure, single } from "@/lib/mobile/http";
import { extractTextFromBuffer, processManualCVText, MAX_FILE_SIZE_BYTES } from "@/lib/cv/extractor";

export async function POST(request: Request) {
  const auth = await authenticateMobile(request);
  if ("response" in auth) return auth.response;
  if (auth.user.role !== "TALENT" && auth.user.role !== "ADMIN") return failure(403, "FORBIDDEN", "Fitur CV Review hanya untuk IT Talent.");
  try {
    const type = request.headers.get("content-type") ?? "";
    if (type.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      if (!(file instanceof File)) return failure(400, "VALIDATION_ERROR", "Pilih file CV terlebih dahulu.");
      if (file.size > MAX_FILE_SIZE_BYTES) return failure(400, "VALIDATION_ERROR", "Ukuran file maksimal 5 MB.");
      if (!/\.(pdf|docx|txt|md)$/i.test(file.name)) return failure(400, "VALIDATION_ERROR", "Format file harus PDF, DOCX, TXT, atau MD.");
      return single(await extractTextFromBuffer(Buffer.from(await file.arrayBuffer()), file.name, file.type));
    }
    if (type.includes("application/json")) {
      const body: unknown = await request.json();
      if (!body || typeof body !== "object" || typeof (body as { text?: unknown }).text !== "string") return failure(400, "VALIDATION_ERROR", "Teks CV wajib diisi.");
      return single(processManualCVText((body as { text: string }).text));
    }
    return failure(415, "UNSUPPORTED_MEDIA_TYPE", "Gunakan multipart/form-data atau application/json.");
  } catch (error) {
    return failure(400, "EXTRACTION_FAILED", error instanceof Error ? error.message : "File CV gagal dibaca.");
  }
}
