import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatIDR } from "@/lib/utils";
import {
  Sparkles,
  ShieldCheck,
  Zap,
  ArrowRight,
  Star,
  CheckCircle2,
  Code2,
  Smartphone,
  Palette,
  Network,
  ShieldAlert,
  Headphones,
  Users,
  DollarSign,
  TrendingUp,
  Clock,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { HomeAIBriefTester } from "@/components/home-ai-brief-tester";


export default async function HomePage() {
  // Fetch featured talents
  const featuredTalents = await prisma.user.findMany({
    where: {
      role: "TALENT",
      isActive: true,
      talentProfile: { isNot: null },
    },
    include: {
      talentProfile: {
        include: {
          skills: {
            include: { skill: true },
            take: 4,
          },
        },
      },
    },
    take: 4,
    orderBy: { talentProfile: { rating: "desc" } },
  });

  // Fetch featured services
  const featuredServices = await prisma.service.findMany({
    where: { isActive: true },
    include: {
      talentProfile: {
        include: {
          user: {
            select: { name: true, avatarUrl: true, city: true },
          },
        },
      },
    },
    take: 3,
    orderBy: { createdAt: "desc" },
  });

  // Fetch recent open projects
  const recentProjects = await prisma.project.findMany({
    where: { status: "OPEN" },
    include: {
      client: {
        select: { name: true, city: true, businessProfile: true },
      },
      _count: {
        select: { proposals: true },
      },
    },
    take: 3,
    orderBy: { createdAt: "desc" },
  });

  const categories = [
    {
      title: "Web & Kasir POS",
      desc: "Website company profile, katalog UMKM, sistem POS kasir tablet & scanner barcode.",
      icon: Code2,
      color: "from-blue-600 to-indigo-600",
      slug: "Web Development",
      count: "18 Talenta",
    },
    {
      title: "Mobile App Android & iOS",
      desc: "Aplikasi Android & iOS Flutter/React Native untuk reservasi, pesanan, dan katalog.",
      icon: Smartphone,
      color: "from-emerald-600 to-teal-600",
      slug: "Mobile App",
      count: "12 Talenta",
    },
    {
      title: "UI/UX & Desain Figma",
      desc: "Desain aplikasi modern, wireframe, user flow, dan branding digital siap koding.",
      icon: Palette,
      color: "from-amber-500 to-orange-600",
      slug: "UI/UX Design",
      count: "15 Talenta",
    },
    {
      title: "Jaringan & MikroTik Server",
      desc: "Instalasi Wi-Fi voucher kafe, manajemen bandwidth, failover ISP, & server Linux.",
      icon: Network,
      color: "from-cyan-600 to-blue-700",
      slug: "Network & Server",
      count: "9 Talenta",
    },
    {
      title: "Keamanan Siber & Audit Web",
      desc: "Penetration testing celah keamanan, proteksi SQL Injection, & sertifikasi SSL/TLS.",
      icon: ShieldAlert,
      color: "from-rose-600 to-red-700",
      slug: "Cybersecurity",
      count: "7 Talenta",
    },
    {
      title: "IT Support & Maintenance",
      desc: "Pemeliharaan laptop/PC kantor, backup data otomatis, dan troubleshooting rutin.",
      icon: Headphones,
      color: "from-violet-600 to-purple-700",
      slug: "IT Support",
      count: "14 Talenta",
    },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-50/70 via-white to-slate-50 pt-12 pb-20 lg:pt-16 lg:pb-28 border-b border-slate-200/60">
        <div className="absolute inset-0 bg-[radial-gradient(#2563eb_1px,transparent_1px)] [background-size:24px_24px] opacity-10" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Hero Text */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-100/80 px-3.5 py-1.5 text-xs font-semibold text-blue-800 border border-blue-200 shadow-xs">
                <Sparkles className="h-4 w-4 text-blue-600 animate-spin" />
                <span>Teknologi AI Konsultan IT Pertama untuk UMKM Indonesia</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.15]">
                Solusi IT Terpercaya untuk <br className="hidden sm:inline" />
                <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600 bg-clip-text text-transparent">
                  Kemajuan UMKM
                </span>{" "}
                Indonesia
              </h1>

              <p className="text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Hubungkan kebutuhan bisnis Anda dengan talenta IT berbakat—fresh graduate, junior dev, UI/UX designer, network engineer, hingga spesialis keamanan siber. Pembayaran aman bergaransi milestone escrow.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
                <Link href="/projects/create">
                  <Button size="lg" className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/25 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-300" />
                    <span>Buat Project Dibantu AI</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>

                <Link href="/talents">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto border-slate-300 hover:bg-slate-50">
                    Jelajahi Talenta IT
                  </Button>
                </Link>
              </div>

              {/* Key Value Props */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200/80 max-w-lg mx-auto lg:mx-0 text-left">
                <div>
                  <p className="text-2xl font-black text-slate-900">100%</p>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">Escrow Rekber Aman</p>
                </div>
                <div>
                  <p className="text-2xl font-black text-blue-600">500+</p>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">Talenta IT Terverifikasi</p>
                </div>
                <div>
                  <p className="text-2xl font-black text-emerald-600">8%</p>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">Platform Fee Rendah</p>
                </div>
              </div>
            </div>

            {/* Right Interactive AI Brief Assistant Preview */}
            <div className="lg:col-span-5">
              <HomeAIBriefTester />
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS / ESCROW MILESTONE FLOW */}
      <section className="py-16 bg-white border-b border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Badge variant="secondary" className="mb-2">Alur Kerja Aman & Transparan</Badge>
            <h2 className="text-3xl font-black tracking-tight text-slate-900">
              Bagaimana Solusiku Melindungi UMKM & Talenta
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Sistem pembayaran bertahap (milestone) dengan rekening bersama resmi. Bebas risiko hasil tidak sesuai atau uang dibawa lari.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
            {/* Step 1 */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-blue-300 transition-colors relative">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white font-black text-sm mb-4">
                1
              </div>
              <h3 className="font-bold text-slate-900 text-base">Buat Project / Dibantu AI</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Ceritakan kebutuhan bisnis sederhana Anda. AI Solusiku merumuskan requirement teknis, estimasi waktu, dan budget yang wajar.
              </p>
            </div>

            {/* Step 2 */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-blue-300 transition-colors relative">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white font-black text-sm mb-4">
                2
              </div>
              <h3 className="font-bold text-slate-900 text-base">Pilih Talenta & Bidding</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Talenta IT mengirimkan proposal dan portofolio. Anda dapat berdiskusi via chat real-time sebelum menyepakati kontrak.
              </p>
            </div>

            {/* Step 3 */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-emerald-300 transition-colors relative">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white font-black text-sm mb-4">
                3
              </div>
              <h3 className="font-bold text-slate-900 text-base">Dana Diamankan di Escrow</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                UMKM mendepositkan biaya milestone via QRIS, Virtual Account, atau E-Wallet. Dana berstatus HELD aman di sistem.
              </p>
            </div>

            {/* Step 4 */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-emerald-300 transition-colors relative">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white font-black text-sm mb-4">
                4
              </div>
              <h3 className="font-bold text-slate-900 text-base">Approve & Dana Dicairkan</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Talenta menyerahkan pekerjaan. Setelah UMKM memeriksa dan memberi approval, sistem mencairkan payout ke talenta dan bertukar ulasan.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* IT SERVICE CATEGORIES */}
      <section className="py-16 bg-slate-50 border-b border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <Badge variant="default" className="mb-2">Spesialisasi Lengkap</Badge>
              <h2 className="text-3xl font-black tracking-tight text-slate-900">
                Kategori Jasa IT untuk UMKM
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Dari aplikasi penjualan hingga keamanan data operasional harian.
              </p>
            </div>
            <Link href="/services">
              <Button variant="outline" className="flex items-center gap-1.5 text-xs font-semibold">
                <span>Lihat Semua Katalog</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.title}
                  href={`/services?category=${encodeURIComponent(cat.slug)}`}
                  className="group"
                >
                  <Card className="h-full border border-slate-200/80 hover:border-blue-500 hover:shadow-lg transition-all group-hover:-translate-y-1 bg-white">
                    <CardContent className="p-6">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${cat.color} text-white shadow-md mb-4 group-hover:scale-110 transition-transform`}>
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-slate-900 text-lg group-hover:text-blue-600 transition-colors">
                          {cat.title}
                        </h3>
                        <Badge variant="outline" className="text-[10px]">{cat.count}</Badge>
                      </div>
                      <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                        {cat.desc}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* FEATURED TALENTS */}
      <section className="py-16 bg-white border-b border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <Badge variant="secondary" className="mb-2">Talenta Terbaik</Badge>
              <h2 className="text-3xl font-black tracking-tight text-slate-900">
                Talenta IT Siap Berkolaborasi
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Lulusan terbaik & freelancer berpengalaman yang siap membantu transformasi digital bisnis Anda.
              </p>
            </div>
            <Link href="/talents">
              <Button variant="outline" className="flex items-center gap-1.5 text-xs font-semibold">
                <span>Cari Lebih Banyak Talenta</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredTalents.map((t) => {
              const p = t.talentProfile;
              return (
                <Card key={t.id} className="border border-slate-200/80 hover:border-blue-400 hover:shadow-md transition-all">
                  <CardContent className="p-5 flex flex-col justify-between h-full">
                    <div>
                      {/* Avatar & Badges */}
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-14 rounded-full overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                          {t.avatarUrl ? (
                            <img src={t.avatarUrl} alt={t.name} className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center bg-blue-600 text-white font-bold text-lg">
                              {t.name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm line-clamp-1">{t.name}</h4>
                          <p className="text-xs text-blue-600 font-medium line-clamp-1">{p?.title}</p>
                          <div className="flex items-center gap-1 mt-1 text-xs">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            <span className="font-bold text-slate-800">{p?.rating.toFixed(1)}</span>
                            <span className="text-slate-400">({p?.reviewCount})</span>
                          </div>
                        </div>
                      </div>

                      {/* Bio */}
                      <p className="text-xs text-slate-500 mt-3 line-clamp-2 leading-relaxed">
                        {p?.bio || "Talenta IT berkomitmen menghadirkan solusi digital berkualitas untuk UMKM."}
                      </p>

                      {/* Skills */}
                      <div className="flex flex-wrap gap-1 mt-3">
                        {p?.skills.map((s) => (
                          <span
                            key={s.id}
                            className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-medium"
                          >
                            {s.skill.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Tarif Mulai</span>
                        <span className="text-xs font-bold text-slate-900">
                          {formatIDR(p?.hourlyRate || 100000)}/jam
                        </span>
                      </div>
                      <Link href={`/talents/${t.id}`}>
                        <Button size="sm" variant="outline" className="h-8 text-xs font-semibold">
                          Lihat Profil
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* FEATURED SERVICES */}
      {featuredServices.length > 0 && (
        <section className="py-16 bg-slate-50 border-b border-slate-200/70">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
              <div>
                <Badge variant="accent" className="mb-2">Paket Siap Pakai</Badge>
                <h2 className="text-3xl font-black tracking-tight text-slate-900">
                  Paket Jasa IT Populer
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Solusi siap implementasi dengan lingkup kerja dan harga yang sudah terdefinisi jelas.
                </p>
              </div>
              <Link href="/services">
                <Button variant="outline" className="flex items-center gap-1.5 text-xs font-semibold">
                  <span>Lihat Semua Jasa</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredServices.map((srv) => (
                <Card key={srv.id} className="overflow-hidden border border-slate-200/80 hover:shadow-lg transition-all">
                  {srv.coverImage && (
                    <div className="h-44 w-full overflow-hidden bg-slate-100 relative">
                      <img src={srv.coverImage} alt={srv.title} className="h-full w-full object-cover hover:scale-105 transition-transform duration-300" />
                      <Badge className="absolute top-3 left-3 bg-slate-900/80 text-white backdrop-blur-xs text-[10px]">
                        {srv.category}
                      </Badge>
                    </div>
                  )}
                  <CardContent className="p-5">
                    <h3 className="font-bold text-slate-900 text-base line-clamp-2 hover:text-blue-600 transition-colors">
                      <Link href={`/services/${srv.id}`}>{srv.title}</Link>
                    </h3>
                    <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                      {srv.description}
                    </p>

                    <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {srv.deliveryDays} Hari Pengerjaan
                      </span>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Mulai dari</span>
                        <span className="text-base font-extrabold text-blue-600">
                          {formatIDR(srv.startingPrice)}
                        </span>
                      </div>
                      <Link href={`/services/${srv.id}`}>
                        <Button size="sm" className="bg-slate-900 hover:bg-slate-800 text-xs">
                          Pesan Jasa
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA BANNER */}
      <section className="py-20 bg-gradient-to-r from-blue-700 via-indigo-700 to-emerald-700 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:20px_20px] opacity-15" />
        <div className="relative mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Punya Kebutuhan IT untuk Usaha Anda?
          </h2>
          <p className="text-blue-100 text-base max-w-2xl mx-auto leading-relaxed">
            Tidak perlu pusing menyusun istilah teknis yang rumit. Cukup ketik keluhan atau kebutuhan Anda dalam bahasa sehari-hari, dan Asisten AI Solusiku akan membuatkan brief project yang siap dikerjakan talenta!
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link href="/projects/create">
              <Button size="lg" className="w-full sm:w-auto bg-white text-blue-800 hover:bg-blue-50 font-bold shadow-lg">
                <Sparkles className="h-4 w-4 mr-2 text-amber-500" />
                Mulai Buat Project Sekarang
              </Button>
            </Link>
            <Link href="/register">
              <Button size="lg" variant="outline" className="w-full sm:w-auto text-white border-white/60 hover:bg-white/10 font-bold">
                Daftar Sebagai Talenta IT
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
