import { ListingFilterForm } from "@/components/listing-filter-form";
import type { Prisma } from "@prisma/client";
import { ListingPagination } from "@/components/listing-pagination";
import { listingPage, queryText, type ListingParams } from "@/lib/listing";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatIDR } from "@/lib/utils";
import { Clock, Star, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";


export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<ListingParams>;
}) {
  const params = await searchParams;
  const category = queryText(params, "category");
  const q = queryText(params, "q");
  const sort = queryText(params, "sort");
  const where: Prisma.ServiceWhereInput = { isActive: true, talentProfile: { user: { isActive: true } } };
  if (category) where.category = category;
  if (q) where.OR = [{ title: { contains: q } }, { description: { contains: q } }];
  const budget = Number(queryText(params, "budget"));
  const days = Number(queryText(params, "days"));
  const rating = Number(queryText(params, "rating"));
  if (Number.isFinite(budget) && budget > 0) where.startingPrice = { lte: budget };
  if (Number.isSafeInteger(days) && days > 0) where.deliveryDays = { lte: days };
  if (rating > 0 && rating <= 5) where.talentProfile = { user: { isActive: true }, rating: { gte: rating }, reviewCount: { gt: 0 } };
  const total = await prisma.service.count({ where });
  const page = listingPage(params.page, total);

  const services = await prisma.service.findMany({
    where,
    include: {
      talentProfile: {
        include: {
          user: {
            select: { id: true, name: true, avatarUrl: true, city: true, isVerified: true },
          },
        },
      },
    },
    orderBy: [sort === "low" ? { startingPrice: "asc" } : sort === "high" ? { startingPrice: "desc" } : sort === "rating" ? { talentProfile: { rating: "desc" } } : { createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * 12,
    take: 12,
  });

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <Badge variant="default" className="mb-2">Paket Jasa Siap Pakai</Badge>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Katalog Jasa IT UMKM
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Pilih paket layanan IT dengan cakupan kerja terdefinisi jelas, harga pasti, dan waktu penyelesaian transparan.
            </p>
          </div>
        </div>

        {/* Filter */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 mb-8 shadow-xs">
          <ListingFilterForm className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-7 relative">
              <Search className="h-4 w-4 absolute left-3.5 top-3.5 text-slate-400" />
              <input
                type="text"
                id="directory-search" aria-label="Cari di direktori" name="q"
                defaultValue={q || ""}
                placeholder="Cari paket jasa (misal: Kasir POS, Desain Figma, MikroTik, Audit Keamanan)..."
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-3">
              <select
                id="directory-category" aria-label="Kategori IT" name="category"
                defaultValue={category || ""}
                className="w-full h-11 px-3 rounded-xl border border-slate-300 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Semua Kategori</option>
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
          </ListingFilterForm>
        </div>

        {/* Services Grid */}
        <div id="listing-results" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {services.map((srv) => {
            const talent = srv.talentProfile.user;
            const p = srv.talentProfile;

            return (
              <Card key={srv.id} className="overflow-hidden border border-slate-200/90 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between">
                <div>
                  {srv.coverImage && (
                    <div className="h-48 w-full overflow-hidden bg-slate-100 relative">
                      <img src={srv.coverImage} alt={srv.title} className="h-full w-full object-cover  transition-transform duration-300" />
                      <Badge className="absolute top-3 left-3 bg-slate-900/80 text-white  text-xs">
                        {srv.category}
                      </Badge>
                    </div>
                  )}

                  <CardContent className="p-5 space-y-3">
                    {/* Talent Info Mini */}
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full overflow-hidden bg-slate-100 shrink-0">
                        {talent.avatarUrl ? (
                          <img src={talent.avatarUrl} alt={talent.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="h-full w-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                            {talent.name.charAt(0)}
                          </div>
                        )}
                      </div>
                      <Link href={`/talents/${talent.id}`} className="text-xs font-semibold text-slate-700 hover:text-blue-600 truncate">
                        {talent.name}
                      </Link>
                      <div className="flex items-center gap-0.5 text-xs text-slate-500 ml-auto">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        <span className="font-bold">{p.rating.toFixed(1)}</span>
                      </div>
                    </div>

                    <h3 className="font-bold text-slate-900 text-base line-clamp-2 hover:text-blue-600 transition-colors">
                      <Link href={`/services/${srv.id}`}>{srv.title}</Link>
                    </h3>

                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {srv.description}
                    </p>

                    <div className="flex items-center gap-3 text-xs text-slate-400 pt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {srv.deliveryDays} Hari Kerja
                      </span>
                      <span>• {srv.revisionCount}x Revisi</span>
                    </div>
                  </CardContent>
                </div>

                <div className="p-5 pt-0 border-t border-slate-100 flex items-center justify-between mt-4">
                  <div>
                    <span className="text-xs text-slate-400 block font-semibold">Harga Paket</span>
                    <span className="text-base font-semibold text-blue-600">{formatIDR(srv.startingPrice)}</span>
                  </div>

                  <Link href={`/services/${srv.id}`}>
                    <Button size="sm" className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold">
                      Detail Jasa
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
        {!total && <p className="py-10">Tidak ada layanan yang sesuai. Coba ubah pencarian atau filter.</p>}
        <ListingPagination path="/services" params={params} page={page} total={total} label="layanan" />
      </div>
    </div>
  );
}
