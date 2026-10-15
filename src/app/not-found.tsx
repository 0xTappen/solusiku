import Link from "next/link";
import { Search } from "lucide-react";
export default function NotFound() {return <section className="mx-auto max-w-xl p-10 text-center"><Search className="mx-auto mb-5 h-8 w-8 text-slate-500" /><h1 className="text-2xl font-semibold">Halaman tidak ditemukan</h1><p className="my-4 text-slate-500">Tautan mungkin berubah atau konten sudah tidak tersedia.</p><Link href="/" className="corporate-button inline-flex px-5 py-3 bg-blue-600 text-white">Kembali ke beranda</Link></section>;}
