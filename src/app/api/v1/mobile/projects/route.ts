import { prisma } from "@/lib/prisma";
import {
  apiError,
  authenticateMobile,
  failure,
  paginated,
  parsePagination,
  single,
} from "@/lib/mobile/http";
import { projectSchema } from "@/lib/validations";
import { slugify } from "@/lib/utils";

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const page = parsePagination(params);
    if (!page)
      return failure(
        400,
        "VALIDATION_ERROR",
        "page must be positive and limit must be between 1 and 50.",
      );
    const q = (params.get("q") ?? "").trim().slice(0, 120);
    const category = params.get("category");
    const status = params.get("status") ?? "OPEN";
    if (!["OPEN", "IN_PROGRESS", "COMPLETED"].includes(status))
      return failure(
        400,
        "VALIDATION_ERROR",
        "Unsupported public project status.",
      );
    const minBudget = params.has("minBudget")
      ? Number(params.get("minBudget"))
      : undefined;
    const maxBudget = params.has("maxBudget")
      ? Number(params.get("maxBudget"))
      : undefined;
    if (
      [minBudget, maxBudget].some(
        (n) => n !== undefined && (!Number.isFinite(n) || n < 0),
      )
    )
      return failure(
        400,
        "VALIDATION_ERROR",
        "Budget filters must be non-negative numbers.",
      );
    const sort = params.get("sort") ?? "newest";
    if (!["newest", "budget-asc", "budget-desc"].includes(sort))
      return failure(400, "VALIDATION_ERROR", "Invalid sort field.");
    const where: any = {
      status,
      ...(category ? { category } : {}),
      ...(minBudget !== undefined || maxBudget !== undefined
        ? {
            budgetMax: {
              ...(minBudget !== undefined ? { gte: minBudget } : {}),
              ...(maxBudget !== undefined ? { lte: maxBudget } : {}),
            },
          }
        : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    };
    const orderBy: any =
      sort === "budget-asc"
        ? { budgetMin: "asc" }
        : sort === "budget-desc"
          ? { budgetMax: "desc" }
          : { createdAt: "desc" };
    const [rows, total] = await prisma.$transaction([
      prisma.project.findMany({
        where,
        skip: page.skip,
        take: page.limit,
        orderBy,
        select: {
          id: true,
          title: true,
          description: true,
          category: true,
          budgetMin: true,
          budgetMax: true,
          complexityLevel: true,
          estimatedDuration: true,
          status: true,
          createdAt: true,
          client: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
              city: true,
              businessProfile: {
                select: { companyName: true, industry: true },
              },
            },
          },
          _count: { select: { proposals: true } },
        },
      }),
      prisma.project.count({ where }),
    ]);
    return paginated(
      rows.map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description,
        category: p.category,
        budgetMin: Math.round(p.budgetMin),
        budgetMax: Math.round(p.budgetMax),
        complexityLevel: p.complexityLevel,
        estimatedDuration: p.estimatedDuration,
        status: p.status,
        createdAt: p.createdAt.toISOString(),
        client: p.client,
        proposalCount: p._count.proposals,
      })),
      page.page,
      page.limit,
      total,
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const auth = await authenticateMobile(request);
    if ("response" in auth) return auth.response;
    if (auth.user.role !== "CLIENT")
      return failure(
        403,
        "FORBIDDEN",
        "Only client accounts can create projects.",
      );
    const parsed = projectSchema.safeParse(await request.json());
    if (!parsed.success)
      return failure(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid project payload.",
      );
    const d = parsed.data;
    const row = await prisma.project.create({
      data: {
        slug: `${slugify(d.title)}-${crypto.randomUUID().slice(0, 8)}`,
        title: d.title,
        description: d.description,
        category: d.category,
        budgetMin: d.budgetMin,
        budgetMax: d.budgetMax,
        complexityLevel: d.complexityLevel,
        estimatedDuration: d.estimatedDuration,
        status: "OPEN",
        clientId: auth.user.id,
        aiSummary: d.aiSummary,
        aiSuggestedStack: d.aiSuggestedStack,
        aiComplexity: d.aiComplexity,
      },
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        budgetMin: true,
        budgetMax: true,
        status: true,
        createdAt: true,
      },
    });
    return single(
      {
        ...row,
        budgetMin: Math.round(row.budgetMin),
        budgetMax: Math.round(row.budgetMax),
        createdAt: row.createdAt.toISOString(),
      },
      201,
    );
  } catch (error) {
    return apiError(error);
  }
}
