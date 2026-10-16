import { ListingFilterForm } from "@/components/listing-filter-form";
import { ListingPagination } from "@/components/listing-pagination";
import { listingPage } from "@/lib/listing";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { formatIDR, formatDate } from "@/lib/utils";
import { Briefcase, Search, Sparkles, Building } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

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
  const params = await searchParams;
  const { category, q, status, page = "1" } = params;
  const pageSize = 12;

  const where: Prisma.ProjectWhereInput = {};
  if (category && category !== "Semua") {
    where.category = category;
  }
  if (status && ["OPEN", "IN_PROGRESS", "COMPLETED"].includes(status)) {
    where.status = status;
  } else {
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

  const totalProjects = await prisma.project.count({ where });
  const currentPage = listingPage(page, totalProjects);
  const [openCount, projects] = await Promise.all([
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
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    }),
  ]);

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

          <div className="flex flex-wrap items-center gap-3">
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
          <ListingFilterForm className="grid grid-cols-1 md:grid-cols-12 gap-3">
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
          </ListingFilterForm>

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

              return (
                <article key={proj.id} className="project-list-card" data-project-id={proj.id}>
                  <div className="project-card-main">
                    <div className="project-card-meta"><Badge variant={proj.status === "OPEN" ? "secondary" : "outline"}>{proj.status === "OPEN" ? "Menerima Proposal" : proj.status === "IN_PROGRESS" ? "Sedang Berjalan" : "Selesai"}</Badge><span>{proj.category}</span><time dateTime={proj.createdAt.toISOString()}>{formatDate(proj.createdAt)}</time>{proj.id.startsWith("demo-market-v1-") && <span className="project-demo-label">Demo</span>}</div>
                    <h2><Link href={`/projects/${proj.id}`}>{proj.title}</Link></h2>
                    <p className="project-card-description">{proj.description}</p>
                    <div className="project-card-skills">{(() => { try { const skills: unknown = JSON.parse(proj.aiSuggestedStack || "[]"); return Array.isArray(skills) ? skills.filter((s): s is string => typeof s === "string").slice(0,5).map(skill => <span key={skill}>{skill}</span>) : null; } catch { return null; } })()}</div>
                    <div className="project-card-footer"><Link href={`/businesses?q=${encodeURIComponent(clientName)}`}>{clientName}</Link><span>{location}</span><span>{proj.estimatedDuration}</span><span>{proj._count.proposals} proposal</span></div>
                  </div>
                  <div className="project-card-action"><span>Estimasi anggaran</span><strong>{formatIDR(proj.budgetMin)} <span>sampai</span> {formatIDR(proj.budgetMax)}</strong><Link href={`/projects/${proj.id}`}>Lihat Detail Proyek</Link></div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        <ListingPagination path="/projects" params={params} page={currentPage} total={totalProjects} label="proyek" />
      </div>
    </div>
  );
}
