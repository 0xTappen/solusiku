import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  Building2,
  MapPin,
  Users,
  Search,
  ExternalLink,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: "Direktori Bisnis UMKM | Solusiku",
  description: "Jelajahi ratusan profil UMKM Indonesia yang sedang bertransformasi digital dan membuka peluang kerja IT.",
};

const FEATURED_INDUSTRIES = [
  "Retail",
  "Restoran",
  "Kafe",
  "Logistik",
  "Pendidikan",
  "Klinik",
  "Fashion",
  "Pertanian",
  "Wisata",
];

export default async function BusinessesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; industry?: string; page?: string }>;
}) {
  const { q = "", industry = "", page = "1" } = await searchParams;

  const pageSize = 16;
  const currentPage = Math.max(1, parseInt(page, 10) || 1);

  const where: Prisma.BusinessProfileWhereInput = {
    user: { isActive: true, role: "CLIENT" },
    ...(industry && industry !== "Semua" ? { industry } : {}),
    ...(q
      ? {
          OR: [
            { companyName: { contains: q } },
            { industry: { contains: q } },
            { city: { contains: q } },
            { description: { contains: q } },
          ],
        }
      : {}),
  };

  const [total, businesses] = await Promise.all([
    prisma.businessProfile.count({ where }),
    prisma.businessProfile.findMany({
      where,
      take: pageSize,
      skip: (currentPage - 1) * pageSize,
      orderBy: [{ companyName: "asc" }, { id: "asc" }],
      include: {
        user: {
          select: {
            name: true,
            isVerified: true,
            avatarUrl: true,
            _count: {
              select: {
                clientProjects: {
                  where: { status: "OPEN" },
                },
              },
            },
          },
        },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const createQueryUrl = (newParams: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (industry) params.set("industry", industry);
    params.set("page", "1");

    Object.entries(newParams).forEach(([k, v]) => {
      if (v === undefined || v === "") {
        params.delete(k);
      } else {
        params.set(k, v);
      }
    });

    const queryString = params.toString();
    return queryString ? `/businesses?${queryString}` : "/businesses";
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="default">Ekosistem Bisnis</Badge>
              <span className="text-xs text-slate-500 font-medium">
                {total.toLocaleString("id-ID")} UMKM Terdaftar
              </span>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Direktori Bisnis UMKM
            </h1>
            <p className="text-sm text-slate-500 mt-1 max-w-2xl">
              Jelajahi profil pelaku UMKM di seluruh Indonesia. Temukan kebutuhan teknologi dan ajukan solusi IT terbaik untuk mengembangkan bisnis mereka.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/projects">
              <Button variant="outline" className="text-xs font-semibold">
                <Briefcase className="h-4 w-4 mr-1.5 text-slate-500" />
                Semua Lowongan Proyek
              </Button>
            </Link>
          </div>
        </div>

        {/* Filter Card */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 mb-8 shadow-xs space-y-4">
          <form method="GET" className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-8 relative">
              <Search className="h-4 w-4 absolute left-3.5 top-3.5 text-slate-400" />
              <input
                type="text"
                id="business-search"
                aria-label="Cari nama bisnis, industri, atau kota"
                name="q"
                defaultValue={q}
                placeholder="Cari nama bisnis, industri, atau kota (misal: Kopi, Solo, Retail, Restoran)..."
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
            </div>

            <div className="md:col-span-4 flex gap-2">
              <Button type="submit" className="w-full h-11 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold">
                Cari Bisnis
              </Button>
              {(q || industry) && (
                <Link href="/businesses" className="shrink-0">
                  <Button variant="outline" type="button" className="h-11 text-xs">
                    Reset
                  </Button>
                </Link>
              )}
            </div>
          </form>

          {/* Industry Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
            <span className="text-xs font-medium text-slate-400 mr-1">Sektor Industri:</span>
            <Link
              href={createQueryUrl({ industry: undefined })}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                !industry
                  ? "bg-blue-50 text-blue-700 font-semibold border border-blue-200"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Semua Sektor
            </Link>
            {FEATURED_INDUSTRIES.map((ind) => {
              const active = industry === ind;
              return (
                <Link
                  key={ind}
                  href={createQueryUrl({ industry: active ? undefined : ind })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? "bg-blue-50 text-blue-700 font-semibold border border-blue-200"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {ind}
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
              {total === 0 ? 0 : (currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, total)}
            </span>{" "}
            dari <span className="font-semibold text-slate-800">{total.toLocaleString("id-ID")}</span> profil bisnis UMKM
          </p>
        </div>

        {/* Business Grid */}
        {businesses.length === 0 ? (
          <div className="p-12 rounded-2xl bg-white border border-slate-200 text-center space-y-3">
            <Building2 className="h-10 w-10 text-slate-300 mx-auto" />
            <h3 className="font-bold text-slate-900 text-base">Tidak Ada Bisnis Ditemukan</h3>
            <p className="text-xs text-slate-500">
              Coba ubah kata kunci pencarian atau bersihkan filter industri.
            </p>
            <Link href="/businesses">
              <Button variant="outline" size="sm" className="text-xs">
                Reset Pencarian
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {businesses.map((b) => {
              const openProjects = b.user._count.clientProjects;
              return (
                <Card
                  key={b.id}
                  className="border border-slate-200/90 bg-white hover:border-blue-400 hover:shadow-xs transition-all flex flex-col justify-between"
                >
                  <CardContent className="p-5 flex flex-col justify-between h-full">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-slate-700 font-bold text-sm">
                            {b.companyName.substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <h2 className="text-base font-bold text-slate-900 leading-tight">
                                {b.companyName}
                              </h2>
                              {b.user.isVerified && (
                                <span title="Terverifikasi" className="inline-flex items-center">
                                  <CheckCircle2 className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-slate-400">
                              PIC: {b.user.name}
                            </span>
                          </div>
                        </div>

                        {openProjects > 0 ? (
                          <Badge variant="secondary" className="shrink-0 text-xs font-semibold">
                            {openProjects} Proyek Aktif
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="shrink-0 text-xs text-slate-400">
                            0 Proyek
                          </Badge>
                        )}
                      </div>

                      {/* Meta badges */}
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                          {b.industry}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {b.city || "Indonesia"}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600">
                          <Users className="h-3 w-3 text-slate-400" />
                          {b.companySize} karyawan
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                        {b.description || "Profil UMKM terdaftar di Solusiku yang bergerak di sektor transformasi digital."}
                      </p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                      {b.website ? (
                        <a
                          href={b.website.startsWith("http") ? b.website : `https://${b.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-slate-500 hover:text-blue-600 transition-colors"
                        >
                          <Globe className="h-3.5 w-3.5 text-slate-400" />
                          <span className="truncate max-w-[140px]">{b.website.replace(/^https?:\/\//, "")}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-slate-400">
                          {b.address ? b.address.slice(0, 30) + "..." : "Alamat terverifikasi"}
                        </span>
                      )}

                      <Link href={`/projects?q=${encodeURIComponent(b.companyName)}`}>
                        <Button variant="outline" size="sm" className="text-xs h-8 font-semibold text-blue-700 hover:text-blue-800 hover:bg-blue-50">
                          Cari Project Bisnis &rarr;
                        </Button>
                      </Link>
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
