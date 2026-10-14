"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Bot,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  DollarSign,
  Clock,
  Layers,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatIDR } from "@/lib/utils";

const itCategories = [
  "Web Development",
  "Mobile App",
  "UI/UX Design",
  "Network & Server",
  "Cybersecurity",
  "IT Support",
];

export default function CreateProjectPage() {
  const router = useRouter();

  const [step, setStep] = useState<"AI_ASSISTANT" | "REVIEW_FORM">("AI_ASSISTANT");

  // AI Prompt inputs
  const [rawProblem, setRawProblem] = useState("");
  const [businessType, setBusinessType] = useState("Food & Beverage / Kuliner");
  const [targetBudgetHint, setTargetBudgetHint] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  // Final Form Fields
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Web Development");
  const [description, setDescription] = useState("");
  const [budgetMin, setBudgetMin] = useState(1500000);
  const [budgetMax, setBudgetMax] = useState(3500000);
  const [complexityLevel, setComplexityLevel] = useState<"ENTRY" | "INTERMEDIATE" | "EXPERT">("INTERMEDIATE");
  const [estimatedDuration, setEstimatedDuration] = useState("2-3 Minggu");
  const [aiSummary, setAiSummary] = useState("");
  const [suggestedStack, setSuggestedStack] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Check if there was prefilled data from Home Hero
  useEffect(() => {
    const prefill = sessionStorage.getItem("solusiku_prefill_brief");
    if (prefill) {
      try {
        const parsed = JSON.parse(prefill);
        setTitle(parsed.title || "");
        setCategory(parsed.category || "Web Development");
        setDescription(parsed.description || "");
        setBudgetMin(parsed.budgetMin || 1500000);
        setBudgetMax(parsed.budgetMax || 3500000);
        setComplexityLevel(parsed.complexityLevel || "INTERMEDIATE");
        setEstimatedDuration(parsed.estimatedDuration || "2-3 Minggu");
        setAiSummary(parsed.aiSummary || "");
        setSuggestedStack(parsed.suggestedStack || []);
        setStep("REVIEW_FORM");
        sessionStorage.removeItem("solusiku_prefill_brief");
      } catch (e) {
        console.error("Prefill parse error:", e);
      }
    }
  }, []);

  const handleGenerateBrief = async () => {
    if (!rawProblem || rawProblem.trim().length < 5) {
      setAiError("Ceritakan kebutuhan usaha Anda minimal 5 karakter.");
      return;
    }
    setAiError("");
    setAiLoading(true);

    try {
      const res = await fetch("/api/ai/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawProblem,
          businessType,
          targetBudget: targetBudgetHint,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal membuat brief AI");
      }

      const brief = data.brief;
      setTitle(brief.title);
      setCategory(brief.category);
      setDescription(brief.description);
      setBudgetMin(brief.budgetMin);
      setBudgetMax(brief.budgetMax);
      setComplexityLevel(brief.complexityLevel);
      setEstimatedDuration(brief.estimatedDuration);
      setAiSummary(brief.aiSummary);
      setSuggestedStack(brief.suggestedStack || []);

      setStep("REVIEW_FORM");
    } catch (err: any) {
      setAiError(err.message || "Gagal menghubungkan ke AI assistant");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmitProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!title || title.trim().length < 5) {
      setFormError("Judul project minimal 5 karakter");
      return;
    }
    if (!description || description.trim().length < 20) {
      setFormError("Deskripsi project minimal 20 karakter agar jelas bagi talenta");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          description,
          budgetMin: Number(budgetMin),
          budgetMax: Number(budgetMax),
          complexityLevel,
          estimatedDuration,
          aiSummary,
          aiSuggestedStack: JSON.stringify(suggestedStack),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mempublikasikan project");
      }

      router.push(`/projects/${data.project.id}`);
    } catch (err: any) {
      setFormError(err.message || "Terjadi kesalahan saat menyimpan project");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <Badge variant="default" className="mb-2">Buat Project UMKM</Badge>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            Publikasikan Kebutuhan IT Usaha Anda
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Gunakan Asisten AI untuk merumuskan spesifikasi teknis otomatis, atau tulis rincian secara manual.
          </p>
        </div>

        {/* Step indicator tabs */}
        <div className="flex border-b border-slate-200 mb-8">
          <button
            onClick={() => setStep("AI_ASSISTANT")}
            className={`flex items-center gap-2 pb-3 px-4 font-semibold text-sm border-b-2 transition-colors ${
              step === "AI_ASSISTANT"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>1. Konsultasi AI Brief</span>
          </button>
          <button
            onClick={() => setStep("REVIEW_FORM")}
            className={`flex items-center gap-2 pb-3 px-4 font-semibold text-sm border-b-2 transition-colors ${
              step === "REVIEW_FORM"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>2. Review & Kustomisasi Project</span>
          </button>
        </div>

        {/* STEP 1: AI ASSISTANT */}
        {step === "AI_ASSISTANT" && (
          <Card className="border border-slate-200/90 shadow-sm bg-white">
            <CardContent className="p-8 space-y-6">
              <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 flex items-start gap-3">
                <div className="p-2 rounded-xl bg-blue-600 text-white shrink-0 mt-0.5">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Asisten AI Konsultan Solusiku</h3>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Tidak perlu mengerti istilah teknis seperti database atau framework. Cukup jelaskan masalah operasional usaha Anda (misal: antrean lambat, pembukuan manual, internet kafe sering putus), AI akan menyusun dokumen kebutuhan yang siap dikerjakan talenta IT.
                  </p>
                </div>
              </div>

              {aiError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{aiError}</span>
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1.5">
                    Bidang Usaha Anda
                  </label>
                  <select
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="Food & Beverage / Kuliner">Food & Beverage / Kafe & Resto</option>
                    <option value="Retail & Toko Kelontong">Retail / Toko Kelontong / Swalayan</option>
                    <option value="Fashion & Konveksi">Fashion, Pakaian & Batik</option>
                    <option value="Jasa & Konsultan">Jasa Profesional & Servis</option>
                    <option value="Logistik & Gudang">Logistik, Ekspedisi & Gudang</option>
                    <option value="Klinik & Apotek">Klinik, Apotek & Kesehatan</option>
                    <option value="Pendidikan & Bimbel">Pendidikan & Kursus</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1.5">
                    Ceritakan Kebutuhan atau Kendala Usaha Anda *
                  </label>
                  <Textarea
                    value={rawProblem}
                    onChange={(e) => setRawProblem(e.target.value)}
                    rows={5}
                    placeholder="Contoh: Kami punya kafe kopi 2 lantai di Bandung. Saat ini pencatatan kasir masih manual di buku, pesanan sering salah antara kasir dan barista. Kami butuh aplikasi kasir berbasis tablet yang bisa cetak struk bluetooth dan kirim laporan harian via WhatsApp."
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Semakin detail Anda menceritakan alur usaha, semakin akurat rekomendasi AI.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1.5">
                    Estimasi Anggaran yang Anda Siapkan (Opsional)
                  </label>
                  <Input
                    value={targetBudgetHint}
                    onChange={(e) => setTargetBudgetHint(e.target.value)}
                    placeholder="Contoh: Rp 2.000.000 - Rp 3.500.000"
                  />
                </div>
              </div>

              <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStep("REVIEW_FORM")}
                  className="text-xs text-slate-600"
                >
                  Lewati AI & Isi Manual
                </Button>

                <Button
                  type="button"
                  onClick={handleGenerateBrief}
                  disabled={aiLoading}
                  className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold h-11 px-6 shadow-md shadow-blue-500/20"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      <span>Menyusun Project Brief...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2 text-amber-300" />
                      <span>Buat Brief dengan AI</span>
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* STEP 2: REVIEW & CUSTOMIZATION FORM */}
        {step === "REVIEW_FORM" && (
          <form onSubmit={handleSubmitProject}>
            <Card className="border border-slate-200/90 shadow-sm bg-white">
              <CardContent className="p-8 space-y-6">
                {aiSummary && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-emerald-900">Brief AI Berhasil Diterapkan!</p>
                      <p className="mt-0.5 text-emerald-700 leading-relaxed">{aiSummary}</p>
                    </div>
                  </div>
                )}

                {formError && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1.5">
                      Judul Project *
                    </label>
                    <Input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Contoh: Pembuatan Website Katalog & Kasir POS Kafe Kopi"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-800 block mb-1.5">
                        Kategori IT *
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        {itCategories.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-800 block mb-1.5">
                        Tingkat Kompleksitas
                      </label>
                      <select
                        value={complexityLevel}
                        onChange={(e) => setComplexityLevel(e.target.value as any)}
                        className="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="ENTRY">Entry (Pemula / Mahasiswa / Fresh Graduate)</option>
                        <option value="INTERMEDIATE">Intermediate (Junior - Mid Developer)</option>
                        <option value="EXPERT">Expert (Senior / Specialist)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-800 block mb-1.5">
                        Budget Minimum (Rp) *
                      </label>
                      <Input
                        type="number"
                        step={50000}
                        value={budgetMin}
                        onChange={(e) => setBudgetMin(Number(e.target.value))}
                        required
                      />
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        {formatIDR(budgetMin)}
                      </span>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-800 block mb-1.5">
                        Budget Maksimum (Rp) *
                      </label>
                      <Input
                        type="number"
                        step={50000}
                        value={budgetMax}
                        onChange={(e) => setBudgetMax(Number(e.target.value))}
                        required
                      />
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        {formatIDR(budgetMax)}
                      </span>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-800 block mb-1.5">
                        Estimasi Durasi Pengerjaan *
                      </label>
                      <Input
                        value={estimatedDuration}
                        onChange={(e) => setEstimatedDuration(e.target.value)}
                        placeholder="Contoh: 2-3 Minggu"
                        required
                      />
                    </div>
                  </div>

                  {suggestedStack.length > 0 && (
                    <div>
                      <span className="text-xs font-bold text-slate-800 block mb-1.5">
                        Rekomendasi Tech Stack dari AI:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {suggestedStack.map((tech, idx) => (
                          <Badge key={idx} variant="default" className="text-xs">
                            {tech}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1.5">
                      Rincian Pekerjaan & Kebutuhan Teknis (Markdown didukung) *
                    </label>
                    <Textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={12}
                      className="font-mono text-xs"
                      required
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Anda dapat mengubah teks hasil AI di atas sebelum mempublikasikan project.
                    </p>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep("AI_ASSISTANT")}
                    className="text-xs"
                  >
                    <ArrowLeft className="h-4 w-4 mr-1.5" />
                    <span>Kembali ke AI Assistant</span>
                  </Button>

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-11 px-8 shadow-md shadow-emerald-500/20"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        <span>Mempublikasikan...</span>
                      </>
                    ) : (
                      <>
                        <span>Publikasikan Project Sekarang</span>
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>
        )}
      </div>
    </div>
  );
}
