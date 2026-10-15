import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatIDR } from "@/lib/utils";
import {
  Clock,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  Star,
  MessageSquare,
  ArrowRight,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";


export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();

  const service = await prisma.service.findFirst({
    where: {
      OR: [{ id }, { slug: id }],
    },
    include: {
      talentProfile: {
        include: {
          user: true,
          skills: { include: { skill: true } },
        },
      },
    },
  });

  if (!service || !service.isActive) {
    notFound();
  }

  const talent = service.talentProfile.user;
  const p = service.talentProfile;

  const featuresList = service.features
    ? service.features.split(",").map((f) => f.trim())
    : [
        "Pengerjaan sesuai standar industri modern",
        "Dokumentasi petunjuk penggunaan untuk staf",
        "Masa garansi perbaikan bug 14 hari",
        "Komunikasi transparan via chat Solusiku",
      ];

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link href="/services" className="hover:text-blue-600">
            Katalog Jasa
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-900 font-medium truncate max-w-xs">{service.title}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Column */}
          <div className="lg:col-span-8 space-y-8">
            <div className="rounded-xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm space-y-6">
              <div className="space-y-3">
                <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                  {service.category}
                </Badge>
                <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                  {service.title}
                </h1>
              </div>

              {service.coverImage && (
                <div className="h-72 sm:h-96 w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                  <img src={service.coverImage} alt={service.title} className="h-full w-full object-cover" />
                </div>
              )}

              <div className="space-y-3">
                <h3 className="text-lg font-bold text-slate-900">Deskripsi Layanan</h3>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {service.description}
                </p>
              </div>

              {/* What's Included */}
              <div className="pt-6 border-t border-slate-100 space-y-3">
                <h3 className="text-base font-bold text-slate-900">Apa Yang Termasuk Dalam Paket:</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {featuresList.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Pricing Card */}
          <div className="lg:col-span-4 space-y-6">
            <Card className="border border-slate-200/90 bg-white lg:sticky lg:top-28 shadow-sm">
              <CardContent className="p-6 sm:p-8 space-y-6">
                <div>
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                    Harga Paket Jasa
                  </span>
                  <p className="text-3xl font-semibold text-blue-600 mt-1">
                    {formatIDR(service.startingPrice)}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Sudah termasuk perlindungan rekening bersama pembayaran bertahap Solusiku.
                  </p>
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-100 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-slate-400" />
                      Waktu Pengerjaan:
                    </span>
                    <span className="font-bold text-slate-900">{service.deliveryDays} Hari Kerja</span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-2">
                      <RotateCcw className="h-4 w-4 text-slate-400" />
                      Batas Revisi:
                    </span>
                    <span className="font-bold text-slate-900">{service.revisionCount} Kali</span>
                  </div>
                </div>

                {/* Talent Summary */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full overflow-hidden bg-slate-200 shrink-0">
                      {talent.avatarUrl ? (
                        <img src={talent.avatarUrl} alt={talent.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center bg-blue-600 text-white font-bold text-sm">
                          {talent.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div>
                      <Link href={`/talents/${talent.id}`} className="font-bold text-xs text-slate-900 hover:text-blue-600">
                        {talent.name}
                      </Link>
                      <p className="text-xs text-blue-600 font-medium">{p.title}</p>
                      <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        <span className="font-bold">{p.rating.toFixed(1)}</span>
                        <span>({p.reviewCount} ulasan)</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* CTA Buttons */}
                <div className="space-y-2">
                  <Link href={`/projects/create`} className="block w-full">
                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-11 flex items-center justify-center gap-2 shadow-sm">
                      <span>Pesan Jasa (Buka Project)</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>

                  <Link href={`/messages?recipientId=${talent.id}`} className="block w-full">
                    <Button variant="outline" className="w-full text-xs font-semibold h-10 flex items-center justify-center gap-2">
                      <MessageSquare className="h-4 w-4" />
                      <span>Chat Diskusi Dulu</span>
                    </Button>
                  </Link>
                </div>

                <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Garansi uang aman di sistem pembayaran hingga hasil pekerjaan disetujui.</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
