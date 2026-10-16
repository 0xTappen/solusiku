import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatIDR, formatDate } from "@/lib/utils";
import {
  Star,
  CheckCircle2,
  MapPin,
  Briefcase,
  GraduationCap,
  Globe,
  Github,
  Linkedin,
  MessageSquare,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  Clock,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";


export default async function TalentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const currentUser = await getCurrentUser();

  const talent = await prisma.user.findUnique({
    where: { id },
    include: {
      profile: true,
      talentProfile: {
        include: {
          skills: {
            include: { skill: true },
          },
          services: {
            where: { isActive: true },
          },
          portfolios: true,
        },
      },
      receivedReviews: {
        where: { roleType: "CLIENT_TO_TALENT" },
        include: {
          author: {
            select: { id: true, name: true, avatarUrl: true, city: true },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!talent || talent.role !== "TALENT" || !talent.talentProfile) {
    notFound();
  }

  const p = talent.talentProfile;

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link href="/talents" className="hover:text-blue-600">
            Direktori Talenta
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-900 font-medium">{talent.name}</span>
        </div>

        {/* Profile Header Banner */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex min-w-0 flex-col sm:flex-row sm:items-center gap-6">
              <div className="h-24 w-24 rounded-full overflow-hidden bg-slate-100 border-2 border-slate-200 shrink-0 shadow-sm">
                {talent.avatarUrl ? (
                  <img src={talent.avatarUrl} alt={talent.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full flex items-center justify-center bg-blue-600 text-white font-semibold text-3xl">
                    {talent.name.charAt(0)}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                    {talent.name}
                  </h1>
                  {talent.isVerified && (
                    <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 text-xs flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Terverifikasi
                    </Badge>
                  )}
                </div>

                <p className="text-base text-blue-600 font-bold">{p.title}</p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                  <div className="flex items-center gap-1 text-slate-800 font-bold">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span>{p.rating.toFixed(1)}</span>
                    <span className="font-normal text-slate-400">({p.reviewCount} ulasan klien)</span>
                  </div>
                  {talent.city && (
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {talent.city}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                    {p.completedProjects} Project Selesai
                  </span>
                </div>
              </div>
            </div>


          </div>
        </div>

        {/* Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-8 space-y-8">
            {/* Bio */}
            <Card className="border border-slate-200/90 bg-white">
              <CardContent className="p-6 sm:p-8 space-y-4">
                <h3 className="text-lg font-bold text-slate-900">Tentang Talenta</h3>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {p.bio || "Talenta IT berpengalaman yang berfokus memberikan solusi terbaik bagi UMKM."}
                </p>

                {p.education && (
                  <div className="pt-4 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-600">
                    <GraduationCap className="h-4 w-4 text-slate-400" />
                    <span>{p.education}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Portfolios */}
            {p.portfolios.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xl font-bold text-slate-900">Portofolio & Hasil Karya</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {p.portfolios.map((port) => (
                    <Card key={port.id} className="overflow-hidden border border-slate-200/90 bg-white hover:shadow-sm transition-all">
                      {port.imageUrl && (
                        <div className="h-40 w-full overflow-hidden bg-slate-100">
                          <img src={port.imageUrl} alt={port.title} className="h-full w-full object-cover" />
                        </div>
                      )}
                      <CardContent className="p-5 space-y-2">
                        <h4 className="font-bold text-slate-900 text-sm line-clamp-1">{port.title}</h4>
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{port.description}</p>
                        {port.tags && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {port.tags.split(",").map((t, idx) => (
                              <span key={idx} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs">
                                {t.trim()}
                              </span>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Services Offered */}
            {p.services.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-xl font-bold text-slate-900">Paket Jasa Yang Ditawarkan</h3>
                <div className="grid grid-cols-1 gap-4">
                  {p.services.map((srv) => (
                    <Card key={srv.id} className="border border-slate-200/90 bg-white p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <Badge variant="outline" className="text-xs">{srv.category}</Badge>
                        <h4 className="font-bold text-slate-900 text-base">{srv.title}</h4>
                        <p className="text-xs text-slate-500 line-clamp-2">{srv.description}</p>
                        <div className="flex items-center gap-3 text-xs text-slate-400 pt-1">
                          <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {srv.deliveryDays} Hari Kerja</span>
                          <span>• {srv.revisionCount}x Revisi</span>
                        </div>
                      </div>

                      <div className="shrink-0 text-left sm:text-right space-y-2 w-full sm:w-auto">
                        <span className="text-lg font-semibold text-blue-600 block">{formatIDR(srv.startingPrice)}</span>
                        <Link href={`/services/${srv.id}`}>
                          <Button size="sm" className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white text-xs">
                            Pesan Paket
                          </Button>
                        </Link>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Reviews from Clients */}
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-slate-900">
                Ulasan dari Klien UMKM ({talent.receivedReviews.length})
              </h3>
              {talent.receivedReviews.length === 0 ? (
                <Card className="border border-slate-200 bg-white p-6 text-center text-xs text-slate-400">
                  Belum ada ulasan publik untuk talenta ini.
                </Card>
              ) : (
                <div className="space-y-3">
                  {talent.receivedReviews.map((rev) => (
                    <Card key={rev.id} className="border border-slate-200/80 bg-white p-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-xs text-slate-700">
                            {rev.author.name.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-xs text-slate-900">{rev.author.name}</span>
                            <span className="text-xs text-slate-400 block">{rev.author.city || "Indonesia"}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          {[...Array(rev.rating)].map((_, i) => (
                            <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 italic leading-relaxed">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                      <span className="text-xs text-slate-400 block">{formatDate(rev.createdAt)}</span>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-4 space-y-6 profile-hiring">            {/* Hourly Rate & Quick Action */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 shrink-0 text-left lg:text-right space-y-3">
              <div>
                <span className="text-xs text-slate-400 uppercase font-semibold block">Tarif Jasa</span>
                <span className="text-xl font-semibold text-slate-900">{formatIDR(p.hourlyRate)}/jam</span>
              </div>

              {currentUser?.id !== talent.id && (
                <div className="flex flex-col sm:flex-row lg:flex-col gap-2">
                  <Link href={`/messages?recipientId=${talent.id}`}>
                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 h-10">
                      <MessageSquare className="h-4 w-4" />
                      <span>Message Talent</span>
                    </Button>
                  </Link>

                  <Link href="/projects/create">
                    <Button variant="outline" className="w-full text-xs font-semibold h-10">
                      Invite to Project
                    </Button>
                  </Link>
                </div>
              )}
            </div>
            {/* Skills Card */}
            <Card className="border border-slate-200/90 bg-white">
              <CardContent className="p-6 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Keahlian & Kemampuan
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {p.skills.map((s) => (
                    <Badge key={s.id} variant="default" className="text-xs py-1 px-2.5">
                      {s.skill.name}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* External Links */}
            <Card className="border border-slate-200/90 bg-white">
              <CardContent className="p-6 space-y-3 text-xs">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Tautan & Media Sosial
                </h4>

                {p.portfolioUrl && (
                  <a href={p.portfolioUrl} target="_blank" rel="noreferrer" className="flex items-center justify-between p-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700">
                    <span className="flex items-center gap-2"><Globe className="h-4 w-4 text-blue-600" /> Website Pribadi</span>
                    <ExternalLink className="h-3 w-3 text-slate-400" />
                  </a>
                )}

                {p.githubUrl && (
                  <a href={p.githubUrl} target="_blank" rel="noreferrer" className="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700">
                    <span className="flex items-center gap-2"><Github className="h-4 w-4" /> GitHub Profil</span>
                    <ExternalLink className="h-3 w-3 text-slate-400" />
                  </a>
                )}

                {talent.profile?.linkedin && (
                  <a href={talent.profile.linkedin} target="_blank" rel="noreferrer" className="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700">
                    <span className="flex items-center gap-2"><Linkedin className="h-4 w-4 text-blue-700" /> LinkedIn Profil</span>
                    <ExternalLink className="h-3 w-3 text-slate-400" />
                  </a>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
