import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatIDR, formatDate } from "@/lib/utils";
import { Briefcase, Clock, Search, Sparkles, User, ChevronLeft, ChevronRight, Building, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: "Jelajahi Project UMKM | Solusiku",
  description: "Temukan lowongan project IT langsung dari UMKM Indonesia. Pembayaran aman bergaransi milestone escrow.",
};

const CATEGORIES = [
  "Web Development",
  "Mobile App",
  "UI/UX Design",
  "Network & Server",
  "Cybersecurity",
  "IT Support",
  "Data & AI",
  "Database",
  "QA & Testing",
];

export default async function ProjectsDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; status?: string; page?: string }>;
}) {
  const { category, q, status, page = "1" } = await searchParams;

  const pageSize = 15;
  const currentPage = Math.max(1, parseInt(page, 10) || 1);

  const where: any = {};
  if (category && category !== "Semua") {
    where.category = category;
  }
  if (status && status !== "ALL") {
    where.status = status;
  } else if (!status) {
    where.status = { in: ["OPEN", "IN_PROGRESS", "COMPLETED"] };
  }

  if (q) {
    where.OR = [
      { title: { contains: q } },
      { description: { contains: q } },
      { client: { name: { contains: q } } },
      { client: { businessProfile: { companyName: { contains: q } } } },
      { client: { businessProfile: { industry: { contains: q } } } },
      { client: { businessProfile: { city: { contains: q } } } },
    ];
  }

  const [totalProjects, openCount, projects] = await Promise.all([
    prisma.project.count({ where }),
    prisma.project.count({ where: { status: "OPEN" } }),
    prisma.project.findMany({
      where,
      include: {
        client: {
          select: {
            name: true,
            city: true,
            avatarUrl: true,
            isVerified: true,
            businessProfile: {
              select: {
                companyName: true,
                industry: true,
                city: true,
              },
            },
          },
        },
        _count: {
          select: { proposals: true },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalProjects / pageSize));

  // Build query param helper
  const createQueryUrl = (newParams: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (status) params.set("status", status);
    params.set("page", "1");

    Object.entries(newParams).forEach(([k, v]) => {
      if (v === undefined || v === "") {
        params.delete(k);
      } else {
        params.set(k, v);
      }
    });

    const queryString = params.toString();
    return queryString ? `/projects?${queryString}` : "/projects";
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="default">Direktori Proyek IT</Badge>
              <span className="text-xs text-slate-500 font-medium">
                {openCount.toLocaleString("id-ID")} Proyek Siap Bidding
              </span>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Jelajahi Project UMKM
            </h1>
            <p className="text-sm text-slate-500 mt-1 max-w-2xl">
              Temukan peluang project IT nyata dari ratusan UMKM Indonesia. Sistem pembayaran terjamin dengan sistem escrow dan milestone bertahap.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/businesses">
              <Button variant="outline" className="text-xs font-semibold">
                <Building className="h-4 w-4 mr-1.5 text-slate-500" />
                Direktori Klien UMKM
              </Button>
            </Link>
            <Link href="/projects/create">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span>Pasang Project Baru</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Filter Card */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 mb-8 shadow-xs space-y-4">
          <form method="GET" className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="h-4 w-4 absolute left-3.5 top-3.5 text-slate-400" />
              <input
                type="text"
                id="directory-search"
                aria-label="Cari di direktori"
                name="q"
                defaultValue={q || ""}
                placeholder="Cari judul project, nama UMKM, kota, atau teknologi..."
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
            </div>

            <div className="md:col-span-4">
              <select
                id="directory-category"
                aria-label="Kategori IT"
                name="category"
                defaultValue={category || ""}
                className="w-full h-11 px-3 rounded-xl border border-slate-300 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              >
                <option value="">Semua Bidang IT ({CATEGORIES.length} Kategori)</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <Button type="submit" className="w-full h-11 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold">
                Cari Proyek
              </Button>
            </div>
          </form>

          {/* Category Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
            <span className="text-xs font-medium text-slate-400 mr-1">Filter Cepat:</span>
            <Link
              href={createQueryUrl({ category: undefined })}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                !category
                  ? "bg-blue-50 text-blue-700 font-semibold border border-blue-200"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Semua
            </Link>
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <Link
                  key={cat}
                  href={createQueryUrl({ category: active ? undefined : cat })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? "bg-blue-50 text-blue-700 font-semibold border border-blue-200"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {cat}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Results Metadata */}
        <div className="flex items-center justify-between mb-4 px-1">
          <p className="text-xs text-slate-500">
            Menampilkan{" "}
            <span className="font-semibold text-slate-800">
              {totalProjects === 0 ? 0 : (currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, totalProjects)}
            </span>{" "}
            dari <span className="font-semibold text-slate-800">{totalProjects.toLocaleString("id-ID")}</span> lowongan project
          </p>

          {(q || category || status) && (
            <Link href="/projects" className="text-xs text-blue-600 hover:underline font-medium">
              Reset Semua Filter
            </Link>
          )}
        </div>

        {/* Projects List */}
        {projects.length === 0 ? (
          <div className="p-12 rounded-2xl bg-white border border-slate-200 text-center space-y-3">
            <Briefcase className="h-10 w-10 text-slate-300 mx-auto" />
            <h3 className="font-bold text-slate-900 text-base">Tidak Ada Project Ditemukan</h3>
            <p className="text-xs text-slate-500">
              Coba gunakan kata kunci lain atau pilih kategori berbeda.
            </p>
            <Link href="/projects">
              <Button variant="outline" size="sm" className="text-xs">
                Reset Filter
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3.5">
            {projects.map((proj) => {
              const clientName = proj.client.businessProfile?.companyName || proj.client.name;
              const location = proj.client.businessProfile?.city || proj.client.city || "Indonesia";
              const isVerified = proj.client.isVerified ?? false;

              return (
                <Card
                  key={proj.id}
                  className="border border-slate-200/90 bg-white hover:border-blue-400 hover:shadow-xs transition-all"
                >
                  <CardContent className="p-5 sm:p-6">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                      <div className="space-y-2.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant={proj.status === "OPEN" ? "secondary" : proj.status === "IN_PROGRESS" ? "default" : "accent"}
                            className="text-xs font-medium"
                          >
                            {proj.status === "OPEN" ? "Menerima Bidding" : proj.status === "IN_PROGRESS" ? "Sedang Berjalan" : "Selesai"}
                          </Badge>
                          <Badge variant="outline" className="text-xs font-normal text-slate-600">
                            {proj.category}
                          </Badge>
                          <span className="text-xs text-slate-400">
                            Diposting {formatDate(proj.createdAt)}
                          </span>
                        </div>

                        <h2 className="text-base sm:text-lg font-bold text-slate-900 hover:text-blue-600 transition-colors">
                          <Link href={`/projects/${proj.id}`}>{proj.title}</Link>
                        </h2>

                        <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                          {proj.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500 pt-1">
                          <span className="flex items-center gap-1.5 font-medium text-slate-700">
                            <Building className="h-3.5 w-3.5 text-slate-400" />
                            {clientName}
                            {isVerified && (
                              <span title="UMKM Terverifikasi" className="inline-flex items-center">
                                <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 inline" />
                              </span>
                            )}
                            <span className="text-slate-400 font-normal">({location})</span>
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            Durasi: {proj.estimatedDuration}
                          </span>
                          <span className="font-semibold text-blue-700">
                            {proj._count.proposals} Proposal Masuk
                          </span>
                        </div>
                      </div>

                      <div className="pt-4 lg:pt-0 lg:pl-6 lg:border-l border-slate-100 shrink-0 flex flex-row lg:flex-col items-center lg:items-end justify-between lg:justify-center gap-3">
                        <div className="text-left lg:text-right">
                          <span className="text-xs text-slate-400 block font-medium uppercase tracking-wider">
                            Estimasi Budget
                          </span>
                          <span className="text-base sm:text-lg font-bold text-slate-900 block">
                            {formatIDR(proj.budgetMin)} - {formatIDR(proj.budgetMax)}
                          </span>
                        </div>

                        <Link href={`/projects/${proj.id}`}>
                          <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4">
                            Lihat & Ajukan Bid
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-200">
            <span className="text-xs text-slate-500">
              Halaman <span className="font-semibold text-slate-800">{currentPage}</span> dari{" "}
              <span className="font-semibold text-slate-800">{totalPages}</span>
            </span>

            <div className="flex items-center gap-1.5">
              {currentPage > 1 ? (
                <Link
                  href={createQueryUrl({ page: String(currentPage - 1) })}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Sebelumnya
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-300 bg-slate-100 border border-slate-200 rounded-lg cursor-not-allowed">
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Sebelumnya
                </span>
              )}

              {/* Page Numbers */}
              <div className="hidden sm:flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }

                  const isActive = pageNum === currentPage;
                  return (
                    <Link
                      key={pageNum}
                      href={createQueryUrl({ page: String(pageNum) })}
                      className={`min-w-[32px] h-8 flex items-center justify-center rounded-lg text-xs font-medium transition-colors ${
                        isActive
                          ? "bg-blue-600 text-white font-bold"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {pageNum}
                    </Link>
                  );
                })}
              </div>

              {currentPage < totalPages ? (
                <Link
                  href={createQueryUrl({ page: String(currentPage + 1) })}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Berikutnya
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-300 bg-slate-100 border border-slate-200 rounded-lg cursor-not-allowed">
                  Berikutnya
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
