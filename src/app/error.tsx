"use client";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {return <section role="alert" className="corporate-card mx-auto my-12 max-w-xl p-8 text-center"><AlertCircle className="mx-auto mb-4 h-8 w-8 text-rose-600" /><h1 className="text-2xl font-semibold">Halaman belum dapat dimuat</h1><p className="my-4 text-sm text-slate-500">Terjadi kendala saat mengambil data. Coba kembali atau kembali ke halaman sebelumnya.</p><Button id="retry-page" onClick={reset}>Coba lagi</Button></section>;}
