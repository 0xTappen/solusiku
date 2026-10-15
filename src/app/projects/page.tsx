import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatIDR, formatDate } from "@/lib/utils";
import { Briefcase, Calendar, Clock, DollarSign, Filter, Search, Sparkles, User, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";


export default async function ProjectsDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; status?: string }>;
}) {
  const { category, q, status } = await searchParams;

  const where: any = {};
  if (category) where.category = category;
  if (status) {
    where.status = status;
  } else {
    where.status = { in: ["OPEN", "IN_PROGRESS", "COMPLETED"] };
  }

  if (q) {
    where.OR = [
      { title: { contains: q } },
      { description: { contains: q } },
    ];
  }

  const projects = await prisma.project.findMany({
    where,
    include: {
      client: {
        select: {
          name: true,
          city: true,
          avatarUrl: true,
          businessProfile: true,
        },
      },
      _count: {
        select: { proposals: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const categories = [
    "Semua Kategori",
    "Web Development",
    "Mobile App",
    "UI/UX Design",
    "Network & Server",
    "Cybersecurity",
    "IT Support",
  ];

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <Badge variant="default" className="mb-2">Lowongan Kerja IT</Badge>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Jelajahi Project UMKM
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Temukan peluang project IT nyata dari ribuan UMKM Indonesia dengan pembayaran terjamin.
            </p>
          </div>

          <Link href="/projects/create">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>Pasang Project Baru</span>
            </Button>
          </Link>
        </div>

        {/* Filter bar */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 mb-8 shadow-xs space-y-4">
          <form method="GET" className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="h-4 w-4 absolute left-3.5 top-3.5 text-slate-400" />
              <input
                type="text"
                id="directory-search" aria-label="Cari di direktori" name="q"
                defaultValue={q || ""}
                placeholder="Cari judul project atau teknologi (misal: POS Kasir, MikroTik, Figma)..."
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-4">
              <select
                id="directory-category" aria-label="Kategori IT" name="category"
                defaultValue={category || ""}
                className="w-full h-11 px-3 rounded-xl border border-slate-300 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Semua Kategori IT</option>
                <option value="Web Development">Web Development</option>
                <option value="Mobile App">Mobile App</option>
                <option value="UI/UX Design">UI/UX Design</option>
                <option value="Network & Server">Network & Server</option>
                <option value="Cybersecurity">Cybersecurity</option>
                <option value="IT Support">IT Support</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <Button type="submit" variant="outline" className="w-full h-11 text-xs font-semibold">
                Terapkan Filter
              </Button>
            </div>
          </form>
        </div>

        {/* Projects List */}
        {projects.length === 0 ? (
          <div className="p-12 rounded-xl bg-white border border-slate-200 text-center space-y-3">
            <Briefcase className="h-10 w-10 text-slate-300 mx-auto" />
            <h3 className="font-bold text-slate-900 text-base">Tidak Ada Project Ditemukan</h3>
            <p className="text-xs text-slate-500">Coba ubah kata kunci pencarian atau bersihkan filter.</p>
            <Link href="/projects">
              <Button variant="outline" size="sm" className="text-xs">
                Reset Filter
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {projects.map((proj) => (
              <Card key={proj.id} className="border border-slate-200/90 bg-white hover:border-blue-400 hover:shadow-sm transition-all">
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={proj.status === "OPEN" ? "secondary" : proj.status === "IN_PROGRESS" ? "default" : "accent"}
                          className="text-xs"
                        >
                          {proj.status === "OPEN" ? "Menerima Bidding" : proj.status === "IN_PROGRESS" ? "Sedang Dikerjakan" : "Selesai"}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {proj.category}
                        </Badge>
                        <span className="text-xs text-slate-400">
                          {formatDate(proj.createdAt)}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-slate-900 hover:text-blue-600 transition-colors">
                        <Link href={`/projects/${proj.id}`}>{proj.title}</Link>
                      </h3>

                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {proj.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                        <span className="flex items-center gap-1">
                          <User className="h-3.5 w-3.5 text-slate-400" />
                          {proj.client.businessProfile?.companyName || proj.client.name} ({proj.client.city || "Indonesia"})
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          Durasi: {proj.estimatedDuration}
                        </span>
                        <span className="font-semibold text-blue-600">
                          {proj._count.proposals} Proposal Masuk
                        </span>
                      </div>
                    </div>

                    <div className="pt-4 lg:pt-0 lg:pl-6 lg:border-l border-slate-100 shrink-0 text-left lg:text-right space-y-2">
                      <div>
                        <span className="text-xs text-slate-400 block font-semibold uppercase">Estimasi Budget</span>
                        <span className="text-lg font-semibold text-slate-900 block">
                          {formatIDR(proj.budgetMin)} - {formatIDR(proj.budgetMax)}
                        </span>
                      </div>

                      <Link href={`/projects/${proj.id}`} className="block">
                        <Button size="sm" className="w-full lg:w-auto bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold">
                          Lihat Detail & Ajukan Bid
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
