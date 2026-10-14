"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, ArrowRight, CheckCircle2, Loader2, Bot, Layers, DollarSign } from "lucide-react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { formatIDR } from "@/lib/utils";

export function HomeAIBriefTester() {
  const router = useRouter();
  const [prompt, setPrompt] = useState(
    "Saya punya kedai kopi di Bandung, mau buat sistem kasir POS tablet, cetak struk bluetooth, dan website katalog yang bisa pesan via WhatsApp."
  );
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any | null>(null);

  const samplePrompts = [
    "Mau bikin aplikasi mobile pemesanan laundry kiloan dengan jemput antar",
    "Toko pakaian grosir butuh website e-commerce dan integrasi pembayaran QRIS",
    "Kantor ruko butuh pasang Wi-Fi voucher MikroTik dan manajemen bandwidth karyawan",
  ];

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/ai/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawProblem: prompt }),
      });
      const data = await res.json();
      if (data?.brief) {
        setResult(data.brief);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleUseBrief = () => {
    if (!result) return;
    sessionStorage.setItem("solusiku_prefill_brief", JSON.stringify(result));
    router.push("/projects/create");
  };

  return (
    <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl shadow-blue-500/5 relative overflow-hidden text-left">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Business AI Assistant</h3>
            <p className="text-xs text-slate-500">Susun kebutuhan digital secara terstruktur</p>
          </div>
        </div>
        <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
      </div>

      {!result ? (
        <div className="mt-4 space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 mb-1.5 block">
              Apa yang dibutuhkan usaha Anda saat ini?
            </label>
            <textarea id="home-ai-prompt" aria-label="Kebutuhan bisnis"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              placeholder="Contoh: Saya punya toko kelontong, butuh kasir tablet barcode..."
              className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            />
          </div>

          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
              Mulai dari kebutuhan bisnis:
            </span>
            <div className="space-y-1.5">
              {samplePrompts.map((p, idx) => (
                <button
                  key={idx} id={`ai-suggestion-${idx}`}
                  type="button"
                  onClick={() => setPrompt(p)}
                  className="w-full text-left p-2 rounded-lg bg-slate-50 hover:bg-blue-50/80 text-xs text-slate-600 hover:text-blue-700 transition-colors border border-slate-200/60 line-clamp-1"
                >
                  {["Buat project brief", "Rencanakan solusi digital", "Susun kebutuhan infrastruktur"][idx]}
                </button>
              ))}
            </div>
          </div>

          <Button
            id="generate-home-brief" onClick={handleGenerate}
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center justify-center gap-2 text-xs h-11"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-white" />
                <span>AI sedang menganalisis & menyusun brief...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-amber-300" />
                <span>Buat Project Brief</span>
              </>
            )}
          </Button>
        </div>
      ) : (
        <div className="mt-4 space-y-4 animate-in fade-in duration-200">
          <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-xs">
            <div className="flex items-center gap-1.5 text-emerald-800 font-bold mb-1">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Brief Berhasil Disusun!</span>
            </div>
            <p className="text-xs text-emerald-700">{result.aiSummary}</p>
          </div>

          <div className="space-y-2">
            <div>
              <span className="text-xs text-slate-400 uppercase font-semibold">Judul Project Disarankan:</span>
              <p className="text-xs font-bold text-slate-900 mt-0.5">{result.title}</p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
              <div>
                <span className="text-xs text-slate-400 uppercase font-semibold">Kategori:</span>
                <p className="text-xs font-semibold text-blue-600">{result.category}</p>
              </div>
              <div>
                <span className="text-xs text-slate-400 uppercase font-semibold">Kompleksitas:</span>
                <p className="text-xs font-semibold text-slate-800">{result.complexityLevel}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
              <div>
                <span className="text-xs text-slate-400 uppercase font-semibold">Estimasi Budget:</span>
                <p className="text-xs font-bold text-emerald-600">
                  {formatIDR(result.budgetMin)} - {formatIDR(result.budgetMax)}
                </p>
              </div>
              <div>
                <span className="text-xs text-slate-400 uppercase font-semibold">Estimasi Waktu:</span>
                <p className="text-xs font-semibold text-slate-800">{result.estimatedDuration}</p>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <span className="text-xs text-slate-400 uppercase font-semibold block mb-1">
                Rekomendasi Tech Stack:
              </span>
              <div className="flex flex-wrap gap-1">
                {result.suggestedStack?.map((tech: string, i: number) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-medium"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              onClick={() => setResult(null)}
              variant="outline"
              size="sm"
              className="text-xs flex-1"
            >
              Ubah Masalah
            </Button>
            <Button
              onClick={handleUseBrief}
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs flex-1 flex items-center justify-center gap-1 font-semibold"
            >
              <span>Publikasikan Brief Ini</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
