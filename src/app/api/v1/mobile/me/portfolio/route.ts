import { prisma } from "@/lib/prisma";
import { apiError, authenticateMobile, failure, single } from "@/lib/mobile/http";
import { z } from "zod";
import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getStorage } from "firebase-admin/storage";

export async function POST(request: Request) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    if (a.user.role !== "TALENT")
      return failure(403, "FORBIDDEN", "Only talent accounts can manage portfolios.");
    const parsed = z.object({
      title: z.string().trim().min(2).max(120),
      description: z.string().trim().min(5).max(3000),
      category: z.string().trim().min(2).max(80),
      technologyStack: z.array(z.string().trim().min(1).max(50)).max(30).default([]),
      file: z.object({
        storagePath: z.string().min(1).max(500),
        fileName: z.string().trim().min(1).max(200),
        contentType: z.enum(["image/jpeg", "image/png", "image/webp", "application/pdf"]),
        sizeBytes: z.number().int().positive().max(20 * 1024 * 1024),
      }).strict().optional(),
    }).strict().safeParse(await request.json());
    if (!parsed.success) return failure(400, "VALIDATION_ERROR", "Invalid portfolio metadata.");
    const d = parsed.data;
    if (d.file) {
      const uid = (await prisma.firebaseAccount.findUnique({
        where: { userId: a.user.id }, select: { firebaseUid: true },
      }))?.firebaseUid;
      // Exact path shape prevents traversal and references to other users' files.
      const match = /^users\/([^/]+)\/portfolio\/([a-zA-Z0-9_-]+)\.(jpg|jpeg|png|webp|pdf)$/.exec(d.file.storagePath);
      if (!uid || !match || match[1] !== uid ||
        ({ jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
          webp: "image/webp", pdf: "application/pdf" } as Record<string, string>)[match[3]] !== d.file.contentType)
        return failure(403, "FORBIDDEN", "Invalid portfolio file path or type.");
    }
    if (d.file) {
      const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY,
        FIREBASE_STORAGE_BUCKET } = process.env;
      if (!FIREBASE_PROJECT_ID || !FIREBASE_CLIENT_EMAIL || !FIREBASE_PRIVATE_KEY || !FIREBASE_STORAGE_BUCKET)
        return failure(503, "STORAGE_UNAVAILABLE", "Portfolio file verification is not configured.");
      const app = getApps().length ? getApp() : initializeApp({
        credential: cert({ projectId: FIREBASE_PROJECT_ID, clientEmail: FIREBASE_CLIENT_EMAIL,
          privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n") }),
      });
      const object = getStorage(app).bucket(FIREBASE_STORAGE_BUCKET).file(d.file.storagePath);
      const [exists] = await object.exists();
      if (!exists) return failure(400, "FILE_NOT_FOUND", "Portfolio file does not exist.");
      const [metadata] = await object.getMetadata();
      if (metadata.contentType !== d.file.contentType || Number(metadata.size) !== d.file.sizeBytes)
        return failure(400, "FILE_MISMATCH", "Portfolio file metadata does not match Storage.");
    }    const profile = await prisma.talentProfile.findUnique({
      where: { userId: a.user.id }, select: { id: true },
    });
    if (!profile) return failure(409, "PROFILE_INCOMPLETE", "Create a talent profile before adding portfolio entries.");
    const row = await prisma.portfolio.create({
      data: { talentProfileId: profile.id, title: d.title,
        description: d.description, category: d.category,
        tags: d.technologyStack.join(","),
        storagePath: d.file?.storagePath, fileName: d.file?.fileName,
        contentType: d.file?.contentType, sizeBytes: d.file?.sizeBytes },
    });
    return single({ id: row.id, title: row.title, description: row.description,
      category: row.category, technologyStack: d.technologyStack,
      fileReference: d.file ?? null, createdAt: row.createdAt.toISOString() }, 201);
  } catch (e) { return apiError(e); }
}

export async function GET(request: Request) {
  try {
    const a = await authenticateMobile(request);
    if ("response" in a) return a.response;
    if (a.user.role !== "TALENT")
      return failure(403, "FORBIDDEN", "Only talent accounts can view this portfolio.");
    const p = await prisma.talentProfile.findUnique({
      where: { userId: a.user.id },
      select: { portfolios: {
        orderBy: { createdAt: "desc" },
        select: { id: true, title: true, description: true, category: true,
          tags: true, storagePath: true, fileName: true, contentType: true,
          sizeBytes: true, createdAt: true },
      } },
    });
    return single(p?.portfolios.map((r) => ({
      id: r.id, title: r.title, description: r.description,
      category: r.category, technologyStack: r.tags?.split(",").filter(Boolean) ?? [],
      fileReference: r.storagePath && r.fileName && r.contentType && r.sizeBytes
        ? { storagePath: r.storagePath, fileName: r.fileName,
            contentType: r.contentType, sizeBytes: r.sizeBytes }
        : null,
      createdAt: r.createdAt.toISOString(),
    })) ?? []);
  } catch (e) { return apiError(e); }
}

