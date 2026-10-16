import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

export interface ExtractedCVData {
  text: string;
  sanitizedText: string;
  fileName: string;
  fileType: "PDF" | "DOCX" | "MANUAL" | "TXT";
  wordCount: number;
  charCount: number;
  detectedSections: string[];
}

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Sanitizes sensitive personal identification data (e.g. Indonesian NIK 16 digits, credit cards)
 * while preserving standard CV data (name, email, phone, github, linkedin, skills, projects).
 */
export function sanitizeCandidateCVText(rawText: string): string {
  let cleaned = rawText;

  // Redact 16-digit Indonesian NIK / KTP numbers: (e.g., 320101... 16 digits)
  cleaned = cleaned.replace(/\b\d{16}\b/g, "[REDACTED_NIK_KTP]");

  // Redact 15-16 digit credit card numbers
  cleaned = cleaned.replace(/\b(?:\d{4}[ -]?){3}\d{4}\b/g, "[REDACTED_CARD_NUMBER]");

  // Redact potential passwords or private tokens (e.g. api_key=..., password: ...)
  cleaned = cleaned.replace(/(?:password|kata\s*sandi|secret|token)\s*[:=]\s*\S+/gi, "$1: [REDACTED]");

  return cleaned.trim();
}

/**
 * Detects common CV sections present in the text
 */
export function detectCVSections(text: string): string[] {
  const sections: string[] = [];
  const lower = text.toLowerCase();

  const patterns: { name: string; regex: RegExp }[] = [
    { name: "Summary / Profile", regex: /\b(summary|tentang saya|profile|ringkasan|about me|overview)\b/i },
    { name: "Technical Skills", regex: /\b(skills?|keahlian|technical skills|kemampuan|tech stack|technologies)\b/i },
    { name: "Work Experience", regex: /\b(experience|pengalaman kerja|riwayat kerja|employment|work history)\b/i },
    { name: "Projects", regex: /\b(projects?|proyek|portofolio|portfolio|personal projects|capstone)\b/i },
    { name: "Education", regex: /\b(education|pendidikan|academic|riwayat pendidikan|universitas|sarjana)\b/i },
    { name: "Certifications", regex: /\b(certifications?|sertifikasi|licenses|training|pelatihan)\b/i },
    { name: "Organizations & Activities", regex: /\b(organization|organisasi|volunteering|kepanitiaan|extracurricular)\b/i },
    { name: "Achievements & Awards", regex: /\b(awards?|penghargaan|achievements|honors|prestasi)\b/i },
  ];

  for (const { name, regex } of patterns) {
    if (regex.test(lower)) {
      sections.push(name);
    }
  }

  return sections;
}

/**
 * Extracts plain text from a Buffer based on MIME type or file extension
 */
export async function extractTextFromBuffer(
  buffer: Buffer,
  fileName: string,
  mimeType?: string
): Promise<ExtractedCVData> {
  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new Error(`Ukuran file melebihi batas maksimal 5 MB (ukuran file: ${(buffer.length / (1024 * 1024)).toFixed(2)} MB).`);
  }

  const ext = fileName.split(".").pop()?.toLowerCase() || "";
  let extractedText = "";
  let fileType: ExtractedCVData["fileType"] = "TXT";

  if (ext === "pdf" || mimeType === "application/pdf") {
    fileType = "PDF";
    let parser: PDFParse | null = null;
    try {
      parser = new PDFParse({ data: buffer });
      const textResult = await parser.getText();
      extractedText = textResult.text || "";
    } catch (err: any) {
      throw new Error(`Gagal membaca file PDF: ${err.message || "File mungkin rusak atau terenkripsi password"}.`);
    } finally {
      if (parser) {
        await parser.destroy().catch(() => {});
      }
    }
  } else if (
    ext === "docx" ||
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    fileType = "DOCX";
    try {
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value || "";
    } catch (err: any) {
      throw new Error(`Gagal membaca file DOCX: ${err.message || "File Word tidak dapat diekstrak"}.`);
    }
  } else if (ext === "txt" || ext === "md" || mimeType?.startsWith("text/")) {
    fileType = "TXT";
    extractedText = buffer.toString("utf-8");
  } else {
    throw new Error(`Format file .${ext} tidak didukung. Harap unggah file PDF (.pdf), Word (.docx), atau salin teks langsung.`);
  }

  // Clean and normalize whitespace
  const normalized = extractedText
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (normalized.length < 50) {
    throw new Error("Teks CV terlalu pendek atau file hanya berisi gambar pindaian (scan) tanpa lapisan teks yang dapat dibaca.");
  }

  const sanitized = sanitizeCandidateCVText(normalized);
  const words = sanitized.split(/\s+/).filter(Boolean).length;
  const detectedSections = detectCVSections(sanitized);

  return {
    text: normalized,
    sanitizedText: sanitized,
    fileName,
    fileType,
    wordCount: words,
    charCount: sanitized.length,
    detectedSections,
  };
}

/**
 * Validates manual text input
 */
export function processManualCVText(rawText: string): ExtractedCVData {
  const normalized = rawText
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (normalized.length < 50) {
    throw new Error("Teks CV minimal 50 karakter untuk dapat dianalisis secara akurat.");
  }

  const sanitized = sanitizeCandidateCVText(normalized);
  const words = sanitized.split(/\s+/).filter(Boolean).length;
  const detectedSections = detectCVSections(sanitized);

  return {
    text: normalized,
    sanitizedText: sanitized,
    fileName: "Manual Input CV",
    fileType: "MANUAL",
    wordCount: words,
    charCount: sanitized.length,
    detectedSections,
  };
}
