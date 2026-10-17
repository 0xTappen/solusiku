import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatIDR } from "@/lib/utils";
import {
  Search,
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


  return <div>
    <section className="saas-hero"><div className="saas-container">
      <div className="hero-composition"><div><p className="eyebrow">THE TECHNOLOGY PARTNER FOR YOUR NEXT CHAPTER</p><h1>Talenta IT yang tepat.<br /><span className="text-blue-600">Bisnis yang melangkah maju.</span></h1><p className="hero-description">Temukan profesional untuk website, aplikasi, sistem bisnis, infrastruktur, dan keamanan. Kelola kolaborasi dari kebutuhan awal hingga hasil pekerjaan.</p><div className="hero-actions"><Link href="/projects/create"><Button size="lg">Buat Project <ArrowRight className="ml-3 h-4 w-4" /></Button></Link><Link href="/talents"><Button size="lg" variant="outline">Jelajahi Talent IT</Button></Link></div><div className="category-line"><a href="#for-business">Untuk pemilik UMKM</a><a href="#for-talent">Untuk profesional IT</a></div></div>
      <div className="hero-preview"><div className="preview-bar"><span className="font-semibold">Solusiku / Talent discovery</span><span className="text-slate-500">Pilihan profesional</span></div><div className="preview-content"><p className="eyebrow">KEAHLIAN YANG SESUAI DENGAN KEBUTUHAN</p>{featuredTalents.slice(0,3).map(t => <Link key={t.id} href={`/talents/${t.id}`} className="preview-row"><div className="avatar-initial">{t.name.charAt(0)}</div><div className="flex-1 min-w-0"><p className="text-sm font-semibold">{t.name}</p><p className="text-xs text-slate-500">{t.talentProfile?.title}</p></div><span className="text-xs flex items-center gap-1"><Star className="h-3 w-3" />{t.talentProfile?.rating.toFixed(1)}</span></Link>)}<div className="mt-5 border-t border-slate-200 pt-5 flex items-start gap-3"><Sparkles className="h-4 w-4 mt-1 text-blue-600" /><div><p className="text-sm font-medium">Mulai dari kebutuhan, bukan jargon teknis.</p><p className="text-xs text-slate-500 mt-1">AI membantu menyusun brief. Anda tetap menentukan keputusan.</p></div></div></div></div></div>
      <form action="/services" className="business-search"><Search className="h-5 w-5 ml-3 text-slate-500" /><label htmlFor="hero-service-query" className="sr-only">Solusi IT yang dibutuhkan</label><input id="hero-service-query" name="q" placeholder="Solusi IT apa yang dibutuhkan bisnis Anda?" /><Button type="submit">Cari solusi</Button></form><div className="category-line">{['Website Development','POS System','Mobile App','Network Setup','Cybersecurity'].map(label=><Link key={label} href={`/services?q=${encodeURIComponent(label)}`}>{label}</Link>)}</div>
    </div></section>

    <section className="saas-section"><div className="saas-container"><div className="section-heading"><div><p className="eyebrow mb-3">EXPERTISE, NOT GUESSWORK</p><h2>Layanan untuk kebutuhan bisnis nyata.</h2><p>Dari operasional harian hingga transformasi digital berikutnya.</p></div><Link href="/services" className="flex items-center gap-1 text-sm text-blue-600 font-medium hover:underline">Semua layanan <ArrowRight className="h-3.5 w-3.5" /></Link></div><div className="service-index">{[['Web Development','Website & sistem bisnis','Company profile, e-commerce, dan sistem operasional.'],['Mobile App','Aplikasi mobile','Layanan pelanggan dalam genggaman.'],['UI/UX Design','Desain produk digital','Pengalaman pengguna yang jelas dan terarah.'],['Network & Server','Jaringan & infrastruktur','Konektivitas untuk operasional bisnis.'],['Cybersecurity','Keamanan digital','Audit dan penguatan keamanan sistem.'],['IT Support','IT support','Dukungan teknis dan pemeliharaan rutin.']].map(([category,title,description])=><Link key={category} href={`/services?category=${encodeURIComponent(category)}`}><div><h3>{title}</h3><p>{description}</p></div><ArrowRight className="h-4 w-4 shrink-0 mt-1" /></Link>)}</div></div></section>

    <section id="how-it-works" className="saas-section"><div className="saas-container"><div className="section-heading"><div><p className="eyebrow mb-3">A CLEAR PATH TO DELIVERY</p><h2>Kolaborasi yang terstruktur.</h2></div></div><div className="workflow">{[['01','Ceritakan kebutuhan','Susun brief sendiri atau gunakan bantuan AI.'],['02','Pilih partner yang sesuai','Tinjau keahlian, portofolio, dan proposal.'],['03','Kelola pekerjaan','Sepakati milestone dan diskusikan progress.'],['04','Tinjau hasil','Berikan feedback, setujui hasil, dan tulis ulasan.']].map(([n,title,description])=><article key={n}><span className="eyebrow">{n}</span><h3>{title}</h3><p>{description}</p></article>)}</div></div></section>

    <section id="for-business" className="saas-section"><div className="saas-container">
      <div className="section-heading">
        <div>
          <p className="eyebrow mb-3">SOLUSI UNTUK PELAKU USAHA &amp; UMKM</p>
          <h2>Kembangkan Bisnis dengan Partner IT Terpercaya</h2>
          <p>Mulai dari website toko online, sistem kasir (POS), hingga keamanan digital, temukan talenta terbaik tanpa pusing dengan jargon teknis.</p>
        </div>
        <Link href="/projects/create" className="flex items-center gap-1 text-sm text-blue-600 font-medium hover:underline">Mulai project bisnis Anda <ArrowRight className="h-3.5 w-3.5" /></Link>
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
            <Sparkles className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 mb-2">Penyusunan Brief dengan AI</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Ceritakan kebutuhan bisnis Anda dengan bahasa sehari-hari. Asisten AI Solusiku merumuskan ruang lingkup teknis dan perkiraan budget otomatis.
          </p>
        </div>
        <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 mb-2">Talenta IT Terverifikasi</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Tinjau portofolio asli, sertifikasi, badge verifikasi, serta ulasan riil dari klien terdahulu untuk memastikan partner kerja yang kompeten.
          </p>
        </div>
        <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 mb-2">Kolaborasi Berbasis Milestone</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Pekerjaan dibagi dalam termin-termin jelas. Pembayaran dan hasil ditinjau per tahap sehingga proyek berjalan sesuai jadwal dan ekspektasi.
          </p>
        </div>
      </div>
      <div className="mt-8 flex flex-wrap gap-4 items-center">
        <Link href="/projects/create">
          <Button size="lg">Buat Project Sekarang <ArrowRight className="ml-2 h-4 w-4" /></Button>
        </Link>
        <Link href="/businesses">
          <Button size="lg" variant="outline">Lihat Direktori UMKM</Button>
        </Link>
      </div>
    </div></section>

    <section id="for-talent" className="saas-section"><div className="saas-container">
      <div className="section-heading">
        <div>
          <p className="eyebrow mb-3">PELUANG UNTUK PROFESIONAL IT</p>
          <h2>Keahlian Anda, Peluang Riil yang Berdampak</h2>
          <p>Bantu digitalisasi UMKM Indonesia sambil memperluas portofolio profesional dan membangun rekam jejak kerja terpercaya.</p>
        </div>
        <Link href="/projects" className="flex items-center gap-1 text-sm text-blue-600 font-medium hover:underline">Jelajahi project terbuka <ArrowRight className="h-3.5 w-3.5" /></Link>
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
            <Zap className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 mb-2">Brief &amp; Ruang Lingkup Terstruktur</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Dapatkan requirements yang terdefinisi dengan jelas sejak awal, meminimalisir revisi tak berujung dan kesalahpahaman ruang lingkup.
          </p>
        </div>
        <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
            <TrendingUp className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 mb-2">Bangun Reputasi Terverifikasi</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Setiap proyek tuntas menyumbang rating, badge keahlian, dan ulasan pada profil publik Anda untuk memenangkan proyek berikutnya.
          </p>
        </div>
        <div className="p-6 rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
            <DollarSign className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 mb-2">Kejelasan Nilai &amp; Milestone</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Ketahui ekspektasi kompensasi dan tenggat waktu per tahap pekerjaan sebelum mengirimkan proposal dan memulai pengerjaan.
          </p>
        </div>
      </div>
      <div className="mt-8 flex flex-wrap gap-4 items-center">
        <Link href="/projects">
          <Button size="lg">Temukan Peluang Project <ArrowRight className="ml-2 h-4 w-4" /></Button>
        </Link>
        <Link href="/register">
          <Button size="lg" variant="outline">Daftar Sebagai Talent IT</Button>
        </Link>
      </div>
    </div></section>

    <section className="saas-section"><div className="saas-container"><div className="section-heading"><div><p className="eyebrow mb-3">PEOPLE BEHIND THE SOLUTION</p><h2>Kenali partner digital Anda.</h2><p>Profil, keahlian, dan ulasan untuk membantu keputusan Anda.</p></div><Link href="/talents" className="flex items-center gap-1 text-sm text-blue-600 font-medium hover:underline">Lihat seluruh talent <ArrowRight className="h-3.5 w-3.5" /></Link></div><div className="grid md:grid-cols-2 gap-x-12">{featuredTalents.map(t=><Link href={`/talents/${t.id}`} key={t.id} className="preview-row"><div className="avatar-initial">{t.name.charAt(0)}</div><div className="flex-1"><h3 className="text-base font-semibold">{t.name}</h3><p className="text-sm text-slate-500">{t.talentProfile?.title}</p><p className="text-xs text-slate-500 mt-2">{t.talentProfile?.completedProjects} project selesai &bull; {t.talentProfile?.rating.toFixed(1)} / 5</p></div><ArrowRight className="h-4 w-4" /></Link>)}</div></div></section>

    <section className="saas-section"><div className="saas-container"><div className="section-heading"><div><p className="eyebrow mb-3">OPEN OPPORTUNITIES</p><h2>Bisnis sedang mencari solusi.</h2></div><Link href="/projects" className="flex items-center gap-1 text-sm text-blue-600 font-medium hover:underline">Seluruh project <ArrowRight className="h-3.5 w-3.5" /></Link></div>{recentProjects.map(p=><Link key={p.id} href={`/projects/${p.id}`} className="opportunity-row"><div><h3>{p.title}</h3><p>{p.category} &bull; {p.client.businessProfile?.companyName || p.client.name} &bull; {p._count.proposals} proposal</p></div><div className="text-sm font-semibold">{formatIDR(p.budgetMin)} &ndash; {formatIDR(p.budgetMax)}</div></Link>)}{!recentProjects.length && <p className="text-sm text-slate-500">Belum ada peluang terbuka. Kembali lagi untuk kebutuhan bisnis terbaru.</p>}</div></section>

    <section className="saas-section"><div className="saas-container editorial-split"><div><p className="eyebrow mb-4">CLARITY BUILDS TRUST</p><h2 className="text-3xl font-semibold">Keputusan berdasarkan informasi.</h2><p className="mt-5 text-sm text-slate-500">Lihat portofolio dan ulasan pada profil talent. Badge verifikasi hanya ditampilkan sesuai status akun. Pembayaran saat ini masih berupa simulator internal, bukan layanan penyimpanan dana.</p><div className="metric-strip"><div><strong>{featuredTalents.length}</strong><span>Talent ditampilkan</span></div><div><strong>{featuredServices.length}</strong><span>Layanan pilihan</span></div><div><strong>{recentProjects.length}</strong><span>Peluang ditampilkan</span></div></div></div><div id="faq" className="saas-faq"><p className="eyebrow mb-3">PERTANYAAN UMUM</p>{[['Bagaimana memilih talent yang tepat?','Bandingkan keahlian, portofolio, ulasan, dan penawaran sesuai kebutuhan project Anda.'],['Apakah perlu memahami teknologi?','Tidak. Jelaskan kebutuhan bisnis Anda dan gunakan AI sebagai bantuan awal untuk menyusun brief.'],['Apakah saran AI langsung diterapkan?','Tidak ada keputusan bisnis yang disetujui otomatis. Tinjau dan sesuaikan hasil sebelum melanjutkan.'],['Bagaimana pembayaran dilakukan?','Versi ini menggunakan simulator pembayaran internal. Jangan melakukan transfer dana nyata melalui simulator.']].map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></div></section>

    <section className="saas-section"><div className="saas-container section-heading"><div><p className="eyebrow mb-3">YOUR NEXT STEP</p><h2>Ubah kebutuhan menjadi project yang jelas.</h2><p>Mulai dengan satu brief. Temukan partner untuk mengerjakannya.</p></div><Link href="/projects/create"><Button size="lg">Buat Project <ArrowRight className="ml-3 h-4 w-4" /></Button></Link></div></section>
  </div>;
  // Previous layout section: HERO SECTION
  // Previous layout section: Left Hero Text
  // Previous layout section: Action Buttons
  // Previous layout section: Key Value Props
  // Previous layout section: Right Interactive AI Brief Assistant Preview
  // Previous layout section: HOW IT WORKS / ESCROW MILESTONE FLOW
  // Previous layout section: Step 1
  // Previous layout section: Step 2
  // Previous layout section: Step 3
  // Previous layout section: Step 4
  // Previous layout section: IT SERVICE CATEGORIES
  // Previous layout section: FEATURED TALENTS
  // Previous layout section: Avatar & Badges
  // Previous layout section: Bio
  // Previous layout section: Skills
  // Previous layout section: FEATURED SERVICES
  // Previous layout section: CTA BANNER
}
