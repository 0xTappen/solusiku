import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  extractTextFromBuffer,
  processManualCVText,
  MAX_FILE_SIZE_BYTES,
} from "@/lib/cv/extractor";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Sesi login berakhir. Silakan login kembali." }, { status: 401 });
    }

    if (user.role !== "TALENT" && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Fitur CV Review hanya tersedia untuk akun IT Talent." },
        { status: 403 }
      );
    }

    const contentType = req.headers.get("content-type") || "";

    // 1. Multipart Form Data (File Upload)
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file") as File | null;

      if (!file) {
        return NextResponse.json(
          { error: "File tidak ditemukan dalam permintaan unggah." },
          { status: 400 }
        );
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          {
            error: `Ukuran file ${(file.size / (1024 * 1024)).toFixed(
              2
            )} MB melebihi batas maksimal 5 MB.`,
          },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const extracted = await extractTextFromBuffer(buffer, file.name, file.type);

      return NextResponse.json({
        success: true,
        data: extracted,
        ...extracted,
      });
    }

    // 2. JSON Body (Manual Text Input)
    if (contentType.includes("application/json")) {
      const body = await req.json();
      const rawText = body.text;

      if (!rawText || typeof rawText !== "string") {
        return NextResponse.json(
          { error: "Teks CV tidak ditemukan dalam permintaan." },
          { status: 400 }
        );
      }

      const extracted = processManualCVText(rawText);

      return NextResponse.json({
        success: true,
        data: extracted,
        ...extracted,
      });
    }

    return NextResponse.json(
      { error: "Content-Type tidak didukung. Gunakan multipart/form-data atau application/json." },
      { status: 415 }
    );
  } catch (error: any) {
    console.error("CV Extraction error:", error);
    return NextResponse.json(
      { error: error.message || "Gagal memproses file CV" },
      { status: 400 }
    );
  }
}
