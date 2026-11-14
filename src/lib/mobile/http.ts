import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export type MobileUser = {
  id: string;
  email: string;
  role: string;
  name: string;
  avatarUrl: string | null;
  city: string | null;
  isActive: boolean;
  isVerified: boolean;
};
const failure = (status: number, code: string, message: string) =>
  NextResponse.json({ success: false, error: { code, message } }, { status });

export async function authenticateMobile(
  request: Request,
): Promise<{ user: MobileUser } | { response: NextResponse }> {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer "))
    return {
      response: failure(401, "UNAUTHORIZED", "Authentication is required."),
    };
  try {
    const { verifyFirebaseIdToken } = await import("@/lib/mobile/firebase");
    const decoded = await verifyFirebaseIdToken(header.slice(7).trim());
    const link = await prisma.firebaseAccount.findUnique({
      where: { firebaseUid: decoded.uid },
      include: { user: true },
    });
    if (!link)
      return {
        response: failure(
          403,
          "ACCOUNT_NOT_LINKED",
          "Link this Firebase account to an existing Solusiku account first.",
        ),
      };
    const { user } = link;
    if (!user.isActive)
      return {
        response: failure(403, "ACCOUNT_DISABLED", "This account is disabled."),
      };
    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
        avatarUrl: user.avatarUrl,
        city: user.city,
        isActive: user.isActive,
        isVerified: user.isVerified,
      },
    };
  } catch (error) {
    console.error("authenticateMobile verification error:", error);
    return {
      response: failure(
        401,
        "INVALID_TOKEN",
        "Firebase ID token is invalid or expired.",
      ),
    };
  }
}

export function parseStringList(val: unknown): string[] {
  if (!val) return [];
  if (Array.isArray(val)) return val.map(String).filter(Boolean);
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
      } catch {}
    }
    return trimmed.split(",").map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

export function apiError(error: unknown) {
  console.error("Mobile API request failed", error);
  return failure(500, "INTERNAL_ERROR", "An unexpected error occurred.");
}
export function parsePagination(params: URLSearchParams) {
  const page = Number(params.get("page") ?? 1),
    limit = Number(params.get("limit") ?? 12);
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 50
  )
    return null;
  return { page, limit, skip: (page - 1) * limit };
}
export function paginated(
  data: unknown[],
  page: number,
  limit: number,
  total: number,
) {
  const totalPages = Math.ceil(total / limit);
  return NextResponse.json({
    success: true,
    data,
    meta: { page, limit, total, totalPages, hasNextPage: page < totalPages },
  });
}
export function single(data: unknown, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}
export { failure };
