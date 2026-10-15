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
  const [wizardStage, setWizardStage] = useState(0);
  const [requiredSkills, setRequiredSkills] = useState("");
  const [deliverables, setDeliverables] = useState("");
  const [milestoneNotes, setMilestoneNotes] = useState("");
  const [draftStatus, setDraftStatus] = useState("");
  const [aiSuggestion, setAiSuggestion] = useState<import("@/lib/ai").ProjectBriefOutput | null>(null);

  const draftKey = "solusiku-project-draft-v1";
  const saveDraft = () => { try { sessionStorage.setItem(draftKey, JSON.stringify({title, category, description, budgetMin, budgetMax, complexityLevel, estimatedDuration, requiredSkills, deliverables, milestoneNotes, wizardStage})); setDraftStatus("Draft disimpan untuk tab ini. Jangan gunakan pada perangkat bersama."); } catch { setDraftStatus("Browser tidak mengizinkan penyimpanan draft."); } };
  const restoreDraft = () => { try {const raw=sessionStorage.getItem(draftKey);if(!raw){setDraftStatus("Belum ada draft tersimpan pada tab ini.");return;}const d=JSON.parse(raw);setTitle(d.title||"");setCategory(d.category||"Web Development");setDescription(d.description||"");setBudgetMin(Number(d.budgetMin)||0);setBudgetMax(Number(d.budgetMax)||0);setComplexityLevel(d.complexityLevel||"INTERMEDIATE");setEstimatedDuration(d.estimatedDuration||"");setRequiredSkills(d.requiredSkills||"");setDeliverables(d.deliverables||"");setMilestoneNotes(d.milestoneNotes||"");setWizardStage(Math.max(0,Math.min(6,Number(d.wizardStage)||0)));setStep("REVIEW_FORM");setDraftStatus("Draft dipulihkan. Periksa kembali sebelum publikasi.");}catch{setDraftStatus("Draft tidak dapat dipulihkan.");}};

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
      setAiSuggestion(brief);
      setStep("REVIEW_FORM");
    } catch (err: any) {
      setAiError(err.message || "Gagal menghubungkan ke AI assistant");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmitProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (wizardStage !== 6) { setWizardStage(Math.min(6, wizardStage + 1)); return; }
    setFormError("");

    if (!title || title.trim().length < 5) {
      setFormError("Judul project minimal 5 karakter");
      return;
    }
    if (!description || description.trim().length < 20) {
      setFormError("Deskripsi project minimal 20 karakter agar jelas bagi talenta");
      return;
    }

    if (budgetMin < 0 || budgetMax < budgetMin || !estimatedDuration.trim()) { setFormError("Periksa rentang budget dan durasi pengerjaan."); return; }
    setSubmitting(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          description: [description, requiredSkills && "Keahlian yang dibutuhkan:\n" + requiredSkills, deliverables && "Deliverable & penerimaan:\n" + deliverables, milestoneNotes && "Rencana milestone (untuk disepakati):\n" + milestoneNotes].filter(Boolean).join("\n\n"),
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

      try { sessionStorage.removeItem(draftKey); } catch {}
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
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Publikasikan Kebutuhan IT Usaha Anda
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Gunakan Asisten AI untuk merumuskan spesifikasi teknis otomatis, atau tulis rincian secara manual.
          </p>
        </div>

        {/* Step indicator tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 mb-8">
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

        <div className="flex flex-wrap items-center gap-3 mb-6"><Button type="button" variant="outline" size="sm" onClick={saveDraft}>Simpan draft</Button><Button type="button" variant="ghost" size="sm" onClick={restoreDraft}>Lanjutkan draft</Button><span role="status" className="text-xs text-slate-500">{draftStatus}</span></div>
        {/* STEP 1: AI ASSISTANT */}
        {step === "AI_ASSISTANT" && (
          <Card className="border border-slate-200/90 shadow-sm bg-white">
            <CardContent className="p-8 space-y-6">
              <div className="p-4 rounded-2xl bg-blue-600 border border-blue-100 flex items-start gap-3">
                <div className="p-2 rounded-xl bg-blue-600 text-white shrink-0 mt-0.5">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Asisten Perencanaan Bisnis</h3>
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
                  <p className="text-xs text-slate-400 mt-1">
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
                  className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold h-11 px-6 shadow-sm"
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


                {aiSuggestion && <aside className="ai-suggestion-panel"><p className="eyebrow">SARAN AI ? TINJAU SEBELUM DITERAPKAN</p><h2 className="text-lg font-semibold mt-3">{aiSuggestion.title}</h2><p className="text-sm text-slate-500 mt-2">{aiSuggestion.aiSummary}</p><div className="flex flex-wrap gap-2 mt-4"><Button type="button" variant="outline" size="sm" onClick={()=>{setTitle(aiSuggestion.title);setCategory(aiSuggestion.category);}}>Terapkan judul & kategori</Button><Button type="button" variant="outline" size="sm" onClick={()=>{setDescription(aiSuggestion.description);setAiSummary(aiSuggestion.aiSummary);}}>Terapkan deskripsi</Button><Button type="button" variant="outline" size="sm" onClick={()=>{setSuggestedStack(aiSuggestion.suggestedStack);setRequiredSkills(aiSuggestion.suggestedStack.join(", "));}}>Terapkan teknologi</Button><Button type="button" variant="outline" size="sm" onClick={()=>{setBudgetMin(aiSuggestion.budgetMin);setBudgetMax(aiSuggestion.budgetMax);setEstimatedDuration(aiSuggestion.estimatedDuration);setComplexityLevel(aiSuggestion.complexityLevel);}}>Terapkan budget & durasi</Button></div><details className="mt-4"><summary className="text-sm cursor-pointer">Lihat deskripsi lengkap</summary><p className="text-sm whitespace-pre-line mt-3">{aiSuggestion.description}</p></details></aside>}
                <nav aria-label="Tahapan project" className="wizard-steps">{["Informasi dasar","Kebutuhan bisnis","Keahlian","Budget & waktu","Deliverable","Milestone","Review"].map((label,index)=><button key={label} type="button" aria-current={wizardStage===index?"step":undefined} onClick={()=>setWizardStage(index)}><span>{index+1}</span>{label}</button>)}</nav>
                <section className="wizard-body">
                {wizardStage===0&&<div className="space-y-5"><h2 className="text-xl font-semibold">Mulai dari tujuan yang jelas.</h2><p className="text-sm text-slate-500">Beri nama yang menjelaskan hasil pekerjaan yang Anda butuhkan.</p><label className="block text-sm">Judul project<Input className="mt-2" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Website katalog dan pemesanan untuk bisnis laundry" /></label><label className="block text-sm">Kategori<select className="block w-full px-3 mt-2" value={category} onChange={e=>setCategory(e.target.value)}>{itCategories.map(c=><option key={c}>{c}</option>)}</select></label><label className="block text-sm">Kompleksitas<select className="block w-full px-3 mt-2" value={complexityLevel} onChange={e=>setComplexityLevel(e.target.value as typeof complexityLevel)}><option value="ENTRY">Entry</option><option value="INTERMEDIATE">Intermediate</option><option value="EXPERT">Expert</option></select></label></div>}
                {wizardStage===1&&<div className="space-y-5"><h2 className="text-xl font-semibold">Apa yang perlu diselesaikan?</h2><p className="text-sm text-slate-500">Jelaskan tujuan bisnis, keahlian yang diperlukan, deliverable, dan kriteria penerimaan. Rincian ini disimpan sebagai ruang lingkup project.</p><label className="block text-sm">Deskripsi & ruang lingkup<Textarea className="mt-2" rows={12} value={description} onChange={e=>setDescription(e.target.value)} /></label>{suggestedStack.length>0&&<div className="flex gap-2 flex-wrap">{suggestedStack.map(t=><Badge key={t}>{t}</Badge>)}</div>}</div>}
                {wizardStage===2&&<div className="space-y-5"><h2 className="text-xl font-semibold">Keahlian yang dibutuhkan</h2><p className="text-sm text-slate-500">Tuliskan keahlian atau teknologi yang relevan. Boleh dikosongkan jika Anda membutuhkan rekomendasi talent.</p><label className="block text-sm">Keahlian<Input className="mt-2" value={requiredSkills} onChange={e=>setRequiredSkills(e.target.value)} placeholder="React, UI/UX, PostgreSQL" /></label></div>}
                {wizardStage===4&&<div className="space-y-5"><h2 className="text-xl font-semibold">Definisikan hasil pekerjaan</h2><label className="block text-sm">Deliverable & kriteria penerimaan<Textarea className="mt-2" rows={8} value={deliverables} onChange={e=>setDeliverables(e.target.value)} placeholder="Contoh: website responsif, panduan penggunaan, dan pengujian alur pemesanan." /></label></div>}
                {wizardStage===5&&<div className="space-y-5"><h2 className="text-xl font-semibold">Rencana milestone</h2><p className="text-sm text-slate-500">Rencana ini menjadi bagian brief, bukan instruksi pembayaran. Milestone kontrak disepakati setelah pemilihan talent.</p><label className="block text-sm">Tahapan hasil kerja<Textarea className="mt-2" rows={8} value={milestoneNotes} onChange={e=>setMilestoneNotes(e.target.value)} placeholder="1. Desain disetujui
2. Implementasi
3. Pengujian dan serah terima" /></label></div>}
                {wizardStage===3&&<div className="space-y-5"><h2 className="text-xl font-semibold">Sepakati batasan sejak awal.</h2><p className="text-sm text-slate-500">Budget dan waktu membantu talent menyusun penawaran yang relevan.</p><div className="grid sm:grid-cols-2 gap-5"><label className="text-sm">Budget minimum (Rp)<Input className="mt-2" type="number" min={0} value={budgetMin} onChange={e=>setBudgetMin(Number(e.target.value))} /></label><label className="text-sm">Budget maksimum (Rp)<Input className="mt-2" type="number" min={budgetMin} value={budgetMax} onChange={e=>setBudgetMax(Number(e.target.value))} /></label></div><label className="block text-sm">Estimasi durasi<Input className="mt-2" value={estimatedDuration} onChange={e=>setEstimatedDuration(e.target.value)} /></label><p className="text-xs text-slate-500">Rincian milestone dan pembayaran mengikuti alur kontrak setelah pemilihan talent.</p></div>}
                {wizardStage===6&&<div className="space-y-5"><p className="eyebrow">REVIEW BEFORE PUBLISHING</p><h2 className="text-2xl font-semibold">{title||"Judul belum diisi"}</h2><div className="flex gap-3 flex-wrap text-sm"><Badge>{category}</Badge><span>{formatIDR(budgetMin)} ? {formatIDR(budgetMax)}</span><span>{estimatedDuration}</span></div><p className="whitespace-pre-line text-sm leading-relaxed">{[description, requiredSkills, deliverables, milestoneNotes].filter(Boolean).join("\n\n")||"Deskripsi belum diisi"}</p><p className="border-t border-slate-200 pt-5 text-xs text-slate-500">Periksa kembali ruang lingkup sebelum publikasi. Saran AI adalah bantuan, bukan keputusan otomatis.</p></div>}
                </section><div className="flex justify-between gap-3"><Button type="button" variant="outline" disabled={wizardStage===0} onClick={()=>setWizardStage(wizardStage-1)}>Sebelumnya</Button>{wizardStage<6&&<Button type="button" onClick={()=>setWizardStage(wizardStage+1)}>Lanjutkan <ArrowRight className="ml-2 h-4 w-4" /></Button>}</div>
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
                    disabled={submitting || wizardStage !== 6}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-11 px-8 shadow-sm"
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
