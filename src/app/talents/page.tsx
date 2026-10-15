import { SaveTalent } from "@/components/save-talent";
import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatIDR } from "@/lib/utils";
import { Star, CheckCircle2, Search, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";


export default async function TalentsDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; page?: string; sort?: string; skill?: string; budget?: string; rating?: string }>;
}) {
  const { category, q, page: requestedPage, sort, skill, budget, rating } = await searchParams;
  const pageSize = 20;
  const parsedPage = Number(requestedPage);
  const pageNumber = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const where: Prisma.UserWhereInput = {
    role: "TALENT",
    isActive: true,
    talentProfile: { isNot: null },
  };

  if (category) {
    where.talentProfile = {
      category,
    };
  }

  const profileFilters: Prisma.TalentProfileWhereInput = {};
  if (category) profileFilters.category = category;
  if (skill) profileFilters.skills = { some: { skill: { name: { contains: skill } } } };
  if (budget && Number.isFinite(Number(budget)) && Number(budget) >= 0) profileFilters.hourlyRate = { lte: Number(budget) };
  if (rating && Number(rating) > 0 && Number(rating) <= 5) {
    profileFilters.rating = { gte: Number(rating) };
    profileFilters.reviewCount = { gt: 0 };
  }
  where.talentProfile = { is: profileFilters };

  if (q) {
    where.OR = [
      { name: { contains: q } },
      { talentProfile: { title: { contains: q } } },
      { talentProfile: { bio: { contains: q } } },
      { talentProfile: { skills: { some: { skill: { name: { contains: q } } } } } },
    ];
  }

  const total = await prisma.user.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(pageNumber, totalPages);
  const pageHref = (page: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (sort) params.set("sort", sort);
    if (skill) params.set("skill", skill);
    if (budget) params.set("budget", budget);
    if (rating) params.set("rating", rating);
    params.set("page", String(page));
    return `/talents?${params}`;
  };
  const talents = await prisma.user.findMany({
    skip: (currentPage - 1) * pageSize,
    take: pageSize,
    where,
    include: {
      talentProfile: {
        include: {
          skills: {
            include: { skill: true },
          },
        },
      },
    },
    orderBy: [
      sort === "price-low" ? { talentProfile: { hourlyRate: "asc" } }
        : sort === "newest" ? { createdAt: "desc" }
        : { talentProfile: { rating: "desc" } },
      { id: "asc" },
    ],
  });

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <p className="mb-2 text-sm text-slate-500">Marketplace profesional IT</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Direktori Talenta IT Solusiku
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Bandingkan keahlian, pengalaman, dan tarif untuk kebutuhan bisnis Anda.
            </p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 mb-8 shadow-xs">
          <form method="GET" className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-7 relative">
              <Search className="h-4 w-4 absolute left-3.5 top-3.5 text-slate-400" />
              <input
                type="text"
                id="directory-search" aria-label="Cari di direktori" name="q"
                defaultValue={q || ""}
                placeholder="Cari talenta berdasarkan nama, spesialisasi, atau keahlian..."
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-3">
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
                Cari Talenta
              </Button>
            </div>
            <div className="md:col-span-3"><label htmlFor="talent-skill" className="text-sm">Keahlian</label><input id="talent-skill" name="skill" defaultValue={skill} placeholder="React, Figma, SQL" className="w-full px-3" /></div>
            <div className="md:col-span-3"><label htmlFor="talent-budget" className="text-sm">Tarif maksimum / jam</label><input id="talent-budget" name="budget" type="number" min="0" defaultValue={budget} className="w-full px-3" /></div>
            <div className="md:col-span-3"><label htmlFor="talent-rating" className="text-sm">Ulasan</label><select id="talent-rating" name="rating" defaultValue={rating || ""} className="w-full px-3"><option value="">Semua rating</option><option value="4">4 ke atas</option><option value="4.5">4.5 ke atas</option></select></div>
            <div className="md:col-span-3"><label htmlFor="talent-sort" className="text-sm">Urutkan</label><select id="talent-sort" name="sort" defaultValue={sort || "rating"} className="w-full px-3"><option value="rating">Rating tertinggi</option><option value="price-low">Tarif terendah</option><option value="newest">Terbaru</option></select></div>
            <Link href="/talents" className="text-sm text-blue-600 md:col-span-12">Hapus filter</Link>
          </form>
        </div>

        {/* Talents Grid */}
          <p className="mb-4 text-sm text-slate-600" role="status">Menampilkan {total ? (currentPage - 1) * pageSize + 1 : 0}–{Math.min(currentPage * pageSize, total)} dari {total} talent IT</p>
          <div className="grid grid-cols-1 gap-4">
          {talents.map((t) => {
            const p = t.talentProfile;
            return (
              <Card key={t.id} className="border border-slate-200/90 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-start gap-3.5">
                    <div className="h-14 w-14 rounded-full overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                      {t.avatarUrl ? (
                        <img src={t.avatarUrl} alt={t.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center bg-blue-600 text-white font-bold text-lg">
                          {t.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Link href={`/talents/${t.id}`} className="font-bold text-slate-900 text-base truncate hover:text-blue-600 transition-colors">
                          {t.name}
                        </Link>
                        {t.isVerified && (
                          <span title="Terverifikasi">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-blue-600 font-semibold truncate">{p?.title}</p>
                      <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                        <div className="flex items-center gap-1">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          <span className="font-bold text-slate-900">{p?.rating.toFixed(1)}</span>
                          <span>({p?.reviewCount})</span>
                        </div>
                        {t.city && (
                          <span className="flex items-center gap-0.5 text-slate-400">
                            <MapPin className="h-3 w-3" /> {t.city}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {p?.bio || "Talenta IT siap membantu digitalisasi bisnis Anda dengan profesional."}
                  </p>

                  {/* Skills */}
                  <div className="flex flex-wrap gap-1">
                    {p?.skills.slice(0, 5).map((s) => (
                      <span key={s.id} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                        {s.skill.name}
                      </span>
                    ))}
                    {p?.skills && p.skills.length > 5 && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-50 text-slate-400 text-xs">
                        +{p.skills.length - 5}
                      </span>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-400 block font-semibold">Tarif Per Jam:</span>
                      <span className="text-sm font-semibold text-slate-900">{formatIDR(p?.hourlyRate || 100000)}/jam</span><SaveTalent id={t.id} />
                    </div>

                    <Link href={`/talents/${t.id}`}>
                      <Button size="sm" className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold">
                        Lihat Profil
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          </div>
          {!total && <p className="py-10 text-slate-600">Tidak ada talent yang sesuai. Coba kata kunci atau kategori lain.</p>}
          <nav aria-label="Halaman talent" className="mt-6 flex items-center justify-between gap-4">
            <span className="text-sm text-slate-500">Halaman {currentPage} dari {totalPages}</span>
            <div className="flex gap-4 text-sm">
              {currentPage > 1 && <Link href={pageHref(currentPage - 1)}>Sebelumnya</Link>}
              {currentPage < totalPages && <Link href={pageHref(currentPage + 1)}>Berikutnya</Link>}
            </div>
          </nav>
      </div>
    </div>
  );
}
