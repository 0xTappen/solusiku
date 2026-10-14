import Link from "next/link";
import { ShieldCheck, HeartHandshake, Sparkles, Lock, ArrowUpRight } from "lucide-react";

export function Footer() {
  return (
    <footer className="w-full border-t border-slate-200 bg-white text-slate-600 mt-auto">
      {/* Trust & Guarantee Banner */}
      <div className="border-b border-slate-100 bg-slate-50/80">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-blue-100 text-blue-700">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Pembayaran Bertahap</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kelola pembayaran berdasarkan milestone dan tinjau hasil pekerjaan sebelum memberikan persetujuan.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">AI Brief & Requirement Assistant</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  UMKM cukup menceritakan masalah usaha, AI menyusun dokumen teknis, estimasi biaya, dan rekomendasi talenta yang cocok.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-amber-100 text-amber-700">
                <HeartHandshake className="h-6 w-6" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Dukungan Transparansi UMKM</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Biaya platform transparan 8% tanpa biaya tersembunyi, invoice otomatis, dan mediasi dispute profesional.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          {/* Brand info */}
          <div className="col-span-2">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-500 text-white font-black text-lg">
                S
              </div>
              <span className="text-xl font-extrabold tracking-tight text-slate-900">
                Solusiku<span className="text-emerald-500">.</span>
              </span>
            </div>
            <p className="mt-3 text-xs text-slate-500 leading-relaxed max-w-sm">
              Solusiku adalah marketplace jasa IT terpercaya yang mempertemukan Usaha Mikro, Kecil, dan Menengah (UMKM) Indonesia dengan talenta IT berbakat (fresh graduate, junior dev, UI/UX designer, network & security specialist) secara aman dan terstruktur.
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
              <Lock className="h-3.5 w-3.5 text-emerald-600" />
              <span>Pembayaran Aman Didukung Hosted Gateway Midtrans & Xendit</span>
            </div>
          </div>

          {/* Kategori IT */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Kategori Jasa</h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li><Link href="/services?category=Web+Development" className="hover:text-blue-600">Web & POS Kasir</Link></li>
              <li><Link href="/services?category=Mobile+App" className="hover:text-blue-600">Mobile Apps</Link></li>
              <li><Link href="/services?category=UI%2FUX+Design" className="hover:text-blue-600">UI/UX Design Figma</Link></li>
              <li><Link href="/services?category=Network+%26+Server" className="hover:text-blue-600">Jaringan & MikroTik</Link></li>
              <li><Link href="/services?category=Cybersecurity" className="hover:text-blue-600">Audit & Keamanan Siber</Link></li>
            </ul>
          </div>

          {/* Untuk UMKM */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Untuk UMKM</h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li><Link href="/projects/create" className="hover:text-blue-600 font-semibold text-blue-600 flex items-center gap-1">Buat Project + AI <ArrowUpRight className="h-3 w-3" /></Link></li>
              <li><Link href="/talents" className="hover:text-blue-600">Cari Talenta Terverifikasi</Link></li>
              <li><Link href="/dashboard/client" className="hover:text-blue-600">Dashboard Klien</Link></li>
              <li><Link href="/projects" className="hover:text-blue-600">Panduan Project & Pembayaran</Link></li>
            </ul>
          </div>

          {/* Untuk Talenta */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">Untuk Talenta</h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li><Link href="/projects" className="hover:text-blue-600">Jelajahi Lowongan Project</Link></li>
              <li><Link href="/register" className="hover:text-blue-600">Daftar Sebagai Freelancer</Link></li>
              <li><Link href="/dashboard/talent" className="hover:text-blue-600">Dashboard Talenta</Link></li>
              <li><Link href="/profile/settings" className="hover:text-blue-600">Lengkapi Portofolio</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-100 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>&copy; {new Date().getFullYear()} Solusiku Indonesia. Hak Cipta Dilindungi.</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span className="hover:text-slate-600 cursor-pointer">Syarat & Ketentuan</span>
            <span className="hover:text-slate-600 cursor-pointer">Kebijakan Privasi</span>
            <span className="hover:text-slate-600 cursor-pointer">Bantuan Dispute</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
