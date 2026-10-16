"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/navigation";
import {
  Sparkles,
  Bot,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Save,
  Clock,
  Layers,
  FileText,
  Send,
  Plus,
  X,
  Coins,
  Briefcase,
  HelpCircle,
  RotateCcw,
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
  "Data & AI",
  "Database",
  "QA & Testing",
];

const businessTypeOptions = [
  "Food & Beverage / Kafe & Resto",
  "Retail & Toko Kelontong / Swalayan",
  "Fashion, Butik & Konveksi",
  "Jasa Profesional, Konsultan & Servis",
  "Logistik, Ekspedisi & Pergudangan",
  "Layanan Kesehatan, Klinik & Apotek",
  "Pendidikan, Bimbel & Kursus",
  "Pertanian, Peternakan & Agribisnis",
  "Kerajinan Tangan & Manufaktur Lokal",
  "Lainnya",
];

const durationOptions = [
  "1-2 Minggu",
  "2-4 Minggu",
  "1-2 Bulan",
  "2-3 Bulan",
  "3-6 Bulan",
  "Lebih dari 6 Bulan",
];

export default function CreateProjectPage() {
  const router = useRouter();

  // Three clear, responsive steps
  // 1 = Konsultasi AI
  // 2 = Review dan Kustomisasi
  // 3 = Publikasikan Proyek
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Authentication & permissions
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  // Step 1: AI Prompt inputs
  const [rawProblem, setRawProblem] = useState("");
  const [businessType, setBusinessType] = useState("Food & Beverage / Kafe & Resto");
  const [targetBudgetHint, setTargetBudgetHint] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiStatusMessage, setAiStatusMessage] = useState("");

  // Step 2: Project specifications
  const [draftId, setDraftId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Web Development");
  const [description, setDescription] = useState("");
  const [deliverables, setDeliverables] = useState("");
  const [budgetMin, setBudgetMin] = useState<number>(1500000);
  const [budgetMax, setBudgetMax] = useState<number>(3500000);
  const [complexityLevel, setComplexityLevel] = useState<"ENTRY" | "INTERMEDIATE" | "EXPERT">("INTERMEDIATE");
  const [estimatedDuration, setEstimatedDuration] = useState("2-4 Minggu");
  const [aiSummary, setAiSummary] = useState("");
  const [suggestedStack, setSuggestedStack] = useState<string[]>([]);
  const [newSkillInput, setNewSkillInput] = useState("");

  // Step 3 & Draft management
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [draftSaving, setDraftSaving] = useState(false);
  const [draftStatus, setDraftStatus] = useState<string>("");
  const [hasServerDraft, setHasServerDraft] = useState(false);

  // Check auth and load draft
  useEffect(() => {
    let isMounted = true;

    async function initPage() {
      try {
        setAuthLoading(true);
        const meRes = await fetch("/api/auth/me");
        if (!meRes.ok) {
          const currentUrl = typeof window !== "undefined" ? window.location.pathname + window.location.search : "/projects/create";
          router.push(`/login?callbackUrl=${encodeURIComponent(currentUrl)}`);
          return;
        }

        const meData = await meRes.json();
        if (!isMounted) return;

        if (meData.user?.role !== "CLIENT" && meData.user?.role !== "ADMIN") {
          setAuthError("Hanya akun UMKM/Client yang dapat membuat dan mempublikasikan proyek.");
          setAuthLoading(false);
          return;
        }

        setCurrentUser(meData.user);

        // Check URL search params for draftId
        const params = new URLSearchParams(window.location.search);
        const queryDraftId = params.get("draftId");

        if (queryDraftId) {
          await loadDraftById(queryDraftId);
        } else {
          // Check if there is a prefill from Home page Hero
          const prefill = sessionStorage.getItem("solusiku_prefill_brief");
          if (prefill) {
            try {
              const parsed = JSON.parse(prefill);
              if (parsed.title) setTitle(parsed.title);
              if (parsed.category) setCategory(parsed.category);
              if (parsed.description) setDescription(parsed.description);
              if (parsed.budgetMin) setBudgetMin(Number(parsed.budgetMin));
              if (parsed.budgetMax) setBudgetMax(Number(parsed.budgetMax));
              if (parsed.complexityLevel) setComplexityLevel(parsed.complexityLevel);
              if (parsed.estimatedDuration) setEstimatedDuration(parsed.estimatedDuration);
              if (parsed.aiSummary) setAiSummary(parsed.aiSummary);
              if (Array.isArray(parsed.suggestedStack)) setSuggestedStack(parsed.suggestedStack);
              setCurrentStep(2);
              sessionStorage.removeItem("solusiku_prefill_brief");
            } catch (e) {
              console.error("Prefill parse error:", e);
            }
          } else {
            // Check if user has an existing unfinished draft
            checkExistingDraft();
          }
        }
      } catch (err) {
        console.error("Page initialization error:", err);
      } finally {
        if (isMounted) setAuthLoading(false);
      }
    }

    initPage();

    return () => {
      isMounted = false;
    };
  }, [router]);

  // Check for existing server draft
  const checkExistingDraft = async () => {
    try {
      const res = await fetch("/api/projects/draft");
      if (res.ok) {
        const data = await res.json();
        if (data.draft) {
          setHasServerDraft(true);
        }
      }
    } catch (e) {
      console.warn("Could not check existing drafts", e);
    }
  };

  // Load draft by specific ID
  const loadDraftById = async (id: string) => {
    try {
      setDraftStatus("Memuat draft tersimpan...");
      const res = await fetch(`/api/projects/draft?draftId=${encodeURIComponent(id)}`);
      if (!res.ok) {
        const errorData = await res.json();
        setDraftStatus(errorData.error || "Gagal memuat draft");
        return;
      }

      const data = await res.json();
      if (data.draft) {
        applyDraftToState(data.draft);
        setCurrentStep(2);
        setDraftStatus(`Draft "${data.draft.title}" berhasil dimuat.`);
      }
    } catch (err: any) {
      setDraftStatus(err.message || "Gagal memuat draft proyek");
    }
  };

  // Restore latest draft
  const handleRestoreLatestDraft = async () => {
    try {
      setDraftStatus("Memuat draft tersimpan...");
      const res = await fetch("/api/projects/draft");
      if (!res.ok) {
        const errorData = await res.json();
        setDraftStatus(errorData.error || "Gagal memuat draft");
        return;
      }
      const data = await res.json();
      if (data.draft) {
        applyDraftToState(data.draft);
        setCurrentStep(2);
        setHasServerDraft(false);
        setDraftStatus("Draft berhasil dipulihkan. Anda berada di langkah 2 (Review dan Kustomisasi).");
      } else {
        setDraftStatus("Belum ada draft tersimpan.");
      }
    } catch (err: any) {
      setDraftStatus("Gagal memulihkan draft proyek.");
    }
  };

  // Populate form from draft record
  const applyDraftToState = (draft: any) => {
    setDraftId(draft.id);
    if (draft.title) setTitle(draft.title);
    if (draft.category) setCategory(draft.category);
    if (draft.description) setDescription(draft.description);
    if (draft.budgetMin !== undefined && draft.budgetMin !== null) setBudgetMin(Number(draft.budgetMin));
    if (draft.budgetMax !== undefined && draft.budgetMax !== null) setBudgetMax(Number(draft.budgetMax));
    if (draft.complexityLevel) setComplexityLevel(draft.complexityLevel);
    if (draft.estimatedDuration) setEstimatedDuration(draft.estimatedDuration);
    if (draft.aiSummary) setAiSummary(draft.aiSummary);

    if (draft.aiSuggestedStack) {
      try {
        const parsed = JSON.parse(draft.aiSuggestedStack);
        if (Array.isArray(parsed)) setSuggestedStack(parsed);
      } catch {
        setSuggestedStack([]);
      }
    }
  };

  // Save current progress to backend draft
  const handleSaveDraft = async () => {
    try {
      setDraftSaving(true);
      setDraftStatus("Menyimpan draft...");

      const res = await fetch("/api/projects/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftId,
          title: title.trim() || "Draft Proyek",
          category,
          description: description.trim() || (deliverables ? `Deliverable:\n${deliverables}` : "Rancangan proyek belum selesai."),
          budgetMin: Number(budgetMin) || 0,
          budgetMax: Number(budgetMax) || Number(budgetMin) || 0,
          complexityLevel,
          estimatedDuration,
          aiSummary,
          aiSuggestedStack: JSON.stringify(suggestedStack),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan draft");
      }

      if (data.draft?.id) {
        setDraftId(data.draft.id);
      }

      const timestamp = new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      setDraftStatus(`Draft tersimpan aman pada ${timestamp}`);
      setHasServerDraft(false);
    } catch (err: any) {
      setDraftStatus(`Gagal menyimpan draft: ${err.message}`);
    } finally {
      setDraftSaving(false);
    }
  };

  // Generate AI Project Brief
  const handleGenerateBrief = async () => {
    if (!rawProblem || rawProblem.trim().length < 5) {
      setAiError("Ceritakan kebutuhan usaha Anda minimal 5 karakter.");
      return;
    }

    setAiError("");
    setAiLoading(true);
    setAiStatusMessage("Menganalisis kebutuhan bisnis Anda...");

    const messages = [
      "Menganalisis kebutuhan bisnis Anda...",
      "Merumuskan spesifikasi teknis IT...",
      "Menyusun deliverable dan estimasi anggaran...",
    ];
    let msgIdx = 0;
    const interval = setInterval(() => {
      msgIdx = (msgIdx + 1) % messages.length;
      setAiStatusMessage(messages[msgIdx]);
    }, 1800);

    try {
      const res = await fetch("/api/ai/brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawProblem: rawProblem.trim(),
          businessType,
          targetBudget: targetBudgetHint.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal membuat brief AI");
      }

      const brief = data.brief;
      setTitle(brief.title || "");
      setCategory(brief.category || "Web Development");
      setDescription(brief.description || "");
      setBudgetMin(Number(brief.budgetMin) || 1500000);
      setBudgetMax(Number(brief.budgetMax) || 3500000);
      setComplexityLevel(brief.complexityLevel || "INTERMEDIATE");
      setEstimatedDuration(brief.estimatedDuration || "2-4 Minggu");
      setAiSummary(brief.aiSummary || "");
      setSuggestedStack(Array.isArray(brief.suggestedStack) ? brief.suggestedStack : []);

      // Move smoothly to Step 2
      setCurrentStep(2);
    } catch (err: any) {
      setAiError(err.message || "Gagal menghubungi asisten AI Solusiku");
    } finally {
      clearInterval(interval);
      setAiLoading(false);
      setAiStatusMessage("");
    }
  };

  // Add / Remove tech tags
  const handleAddSkill = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ("key" in e && e.key !== "Enter") return;
    e.preventDefault();
    const trimmed = newSkillInput.trim();
    if (trimmed && !suggestedStack.includes(trimmed)) {
      setSuggestedStack([...suggestedStack, trimmed]);
      setNewSkillInput("");
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSuggestedStack(suggestedStack.filter((s) => s !== skillToRemove));
  };

  // Validate Step 2 before moving to Step 3
  const handleProceedToReview = () => {
    const errors: Record<string, string> = {};

    if (!title || title.trim().length < 5) {
      errors.title = "Judul project minimal 5 karakter";
    }

    if (!description || description.trim().length < 20) {
      errors.description = "Deskripsi project minimal 20 karakter agar jelas bagi talenta";
    }

    if (Number(budgetMin) < 50000) {
      errors.budgetMin = "Budget minimum setidaknya Rp 50.000";
    }

    if (Number(budgetMax) < Number(budgetMin)) {
      errors.budgetMax = "Budget maksimum tidak boleh lebih kecil dari budget minimum";
    }

    if (!estimatedDuration.trim()) {
      errors.estimatedDuration = "Pilih atau isi estimasi durasi pengerjaan";
    }

    setFormErrors(errors);

    if (Object.keys(errors).length === 0) {
      setCurrentStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Step 3: Final Publish
  const handlePublishProject = async () => {
    setFormErrors({});
    setSubmitting(true);

    try {
      // Assemble full description with deliverables if provided
      let fullDescription = description.trim();
      if (deliverables.trim() && !fullDescription.includes("Deliverable")) {
        fullDescription = `${fullDescription}\n\nDeliverable & Kriteria Penerimaan:\n${deliverables.trim()}`;
      }

      const payload = {
        draftId: draftId || undefined,
        title: title.trim(),
        category,
        description: fullDescription,
        budgetMin: Number(budgetMin),
        budgetMax: Number(budgetMax),
        complexityLevel,
        estimatedDuration: estimatedDuration.trim(),
        aiSummary: aiSummary || undefined,
        aiSuggestedStack: suggestedStack.length > 0 ? JSON.stringify(suggestedStack) : undefined,
      };

      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mempublikasikan project");
      }

      // Project created successfully! Redirect to detail page
      router.push(`/projects/${data.project.id}`);
    } catch (err: any) {
      setFormErrors({ submit: err.message || "Terjadi kesalahan saat mempublikasikan project" });
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600 mb-3" />
        <p className="text-sm font-medium text-slate-600">Memverifikasi otentikasi akun UMKM...</p>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="min-h-screen bg-slate-50 py-16 px-4">
        <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-sm text-center">
          <AlertCircle className="h-12 w-12 text-rose-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900 mb-2">Akses Dibatasi</h2>
          <p className="text-sm text-slate-600 mb-6">{authError}</p>
          <div className="flex flex-col gap-3">
            <Button onClick={() => router.push("/dashboard/talent")} variant="outline">
              Buka Dashboard Talenta
            </Button>
            <Button onClick={() => router.push("/projects")} variant="ghost">
              Kembali ke Direktori Proyek
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold mb-2">
                <Briefcase className="h-3.5 w-3.5" />
                <span>Publikasi Proyek UMKM Solusiku</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Buat dan Publikasikan Proyek IT
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Rumuskan kebutuhan sistem usaha Anda dengan bantuan AI atau isi rincian secara mandiri.
              </p>
            </div>

            {/* Quick Draft Actions */}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSaveDraft}
                disabled={draftSaving || !title.trim() && !description.trim() && !rawProblem.trim()}
                className="text-xs flex items-center gap-1.5 h-9 bg-white"
              >
                {draftSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-500" />
                ) : (
                  <Save className="h-3.5 w-3.5 text-slate-500" />
                )}
                <span>Simpan Draft</span>
              </Button>
            </div>
          </div>

          {/* Draft Notification Alert */}
          {(hasServerDraft || draftStatus) && (
            <div className="mt-4 p-3 rounded-xl bg-blue-50/70 border border-blue-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs text-blue-900">
              <div className="flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-blue-600 shrink-0" />
                <span>
                  {draftStatus || "Anda memiliki draft proyek yang belum dipublikasikan."}
                </span>
              </div>
              {hasServerDraft && !draftStatus && (
                <button
                  type="button"
                  onClick={handleRestoreLatestDraft}
                  className="font-bold underline text-blue-700 hover:text-blue-900 shrink-0"
                >
                  Lanjutkan Draft Terakhir &rarr;
                </button>
              )}
            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* RESPONSIVE STEP PROGRESS INDICATOR (Requirement 6) */}
        {/* ========================================================================= */}
        <nav
          aria-label="Tahapan Pembuatan Proyek"
          className="mb-8 bg-white border border-slate-200/90 rounded-2xl p-2 sm:p-3 shadow-sm"
        >
          <div className="grid grid-cols-3 gap-2">
            {/* Step 1: Konsultasi AI */}
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              aria-current={currentStep === 1 ? "step" : undefined}
              className={`flex items-center gap-2.5 p-2.5 sm:p-3 rounded-xl transition-all text-left ${
                currentStep === 1
                  ? "bg-blue-600 text-white shadow-sm ring-2 ring-blue-600/20"
                  : currentStep > 1
                  ? "bg-emerald-50 text-emerald-900 hover:bg-emerald-100/70 border border-emerald-200/60"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <div
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs sm:text-sm ${
                  currentStep === 1
                    ? "bg-white/20 text-white"
                    : currentStep > 1
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {currentStep > 1 ? <CheckCircle2 className="h-4 w-4" /> : "1"}
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-bold truncate">1. Konsultasi AI</span>
                <span
                  className={`hidden sm:block text-[11px] truncate ${
                    currentStep === 1 ? "text-blue-100" : currentStep > 1 ? "text-emerald-700" : "text-slate-400"
                  }`}
                >
                  Brief Otomatis
                </span>
              </div>
            </button>

            {/* Step 2: Review dan Kustomisasi */}
            <button
              type="button"
              onClick={() => setCurrentStep(2)}
              aria-current={currentStep === 2 ? "step" : undefined}
              className={`flex items-center gap-2.5 p-2.5 sm:p-3 rounded-xl transition-all text-left ${
                currentStep === 2
                  ? "bg-blue-600 text-white shadow-sm ring-2 ring-blue-600/20"
                  : currentStep > 2
                  ? "bg-emerald-50 text-emerald-900 hover:bg-emerald-100/70 border border-emerald-200/60"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <div
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs sm:text-sm ${
                  currentStep === 2
                    ? "bg-white/20 text-white"
                    : currentStep > 2
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {currentStep > 2 ? <CheckCircle2 className="h-4 w-4" /> : "2"}
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-bold truncate">2. Review & Kustomisasi</span>
                <span
                  className={`hidden sm:block text-[11px] truncate ${
                    currentStep === 2 ? "text-blue-100" : currentStep > 2 ? "text-emerald-700" : "text-slate-400"
                  }`}
                >
                  Detail & Budget
                </span>
              </div>
            </button>

            {/* Step 3: Publikasikan Proyek */}
            <button
              type="button"
              onClick={() => {
                if (title.trim() && description.trim()) {
                  setCurrentStep(3);
                } else {
                  handleProceedToReview();
                }
              }}
              aria-current={currentStep === 3 ? "step" : undefined}
              className={`flex items-center gap-2.5 p-2.5 sm:p-3 rounded-xl transition-all text-left ${
                currentStep === 3
                  ? "bg-blue-600 text-white shadow-sm ring-2 ring-blue-600/20"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <div
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs sm:text-sm ${
                  currentStep === 3
                    ? "bg-white/20 text-white"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                3
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-bold truncate">3. Publikasikan Proyek</span>
                <span
                  className={`hidden sm:block text-[11px] truncate ${
                    currentStep === 3 ? "text-blue-100" : "text-slate-400"
                  }`}
                >
                  Tinjau & Luncurkan
                </span>
              </div>
            </button>
          </div>
        </nav>

        {/* ========================================================================= */}
        {/* STEP 1: KONSULTASI AI */}
        {/* ========================================================================= */}
        {currentStep === 1 && (
          <Card className="border border-slate-200/90 shadow-sm bg-white overflow-hidden">
            <CardContent className="p-6 sm:p-8 space-y-6">
              {/* Asisten Perencanaan Bisnis Information Panel with High Contrast Accessibility */}
              <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-900 text-white shadow-md border border-blue-600/50">
                <div className="flex items-start gap-4">
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/20 text-white shrink-0 mt-0.5 shadow-inner">
                    <Bot className="h-6 w-6 text-blue-200" />
                  </div>
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-bold text-white text-base sm:text-lg">
                        Asisten Perencanaan Bisnis
                      </h2>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-500/30 text-blue-100 border border-blue-400/40 text-[11px] font-medium">
                        Didukung AI Solusiku
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                      Tidak perlu memahami istilah teknis rumit seperti arsitektur database atau framework.
                      Cukup ceritakan alur dan kendala usaha Anda sehari-hari, AI Solusiku akan otomatis menyusun spesifikasi teknis, rekomendasi teknologi, deliverable, serta estimasi biaya yang sesuai standar industri.
                    </p>
                  </div>
                </div>
              </div>

              {aiError && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2.5">
                  <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-rose-900">Gagal Membuat Brief</p>
                    <p className="mt-0.5 text-rose-700">{aiError}</p>
                  </div>
                </div>
              )}

              <div className="space-y-5">
                <div>
                  <label htmlFor="businessType" className="text-xs sm:text-sm font-bold text-slate-800 block mb-1.5">
                    Bidang Usaha Anda
                  </label>
                  <select
                    id="businessType"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    className="w-full h-11 rounded-xl border border-slate-300 px-3.5 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
                  >
                    {businessTypeOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="rawProblem" className="text-xs sm:text-sm font-bold text-slate-800">
                      Ceritakan Masalah atau Kebutuhan Usaha Anda <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-xs text-slate-400">
                      {rawProblem.trim().length} karakter (min. 5)
                    </span>
                  </div>
                  <Textarea
                    id="rawProblem"
                    value={rawProblem}
                    onChange={(e) => setRawProblem(e.target.value)}
                    rows={5}
                    className="text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-600"
                    placeholder="Contoh: Kami memiliki usaha kuliner kafe kopi dengan 2 lantai di Bandung. Saat ini pencatatan pesanan kasir masih manual dengan nota kertas, pesanan sering keliru antara kasir dan barista. Kami butuh aplikasi kasir (POS) berbasis tablet Android yang bisa cetak struk bluetooth, mencatat stok bahan baku kopi/susu, dan mengirim laporan ringkasan penjualan harian ke WhatsApp pemilik."
                  />
                  <p className="text-xs text-slate-500 mt-1.5">
                    Tips: Sebutkan jenis usaha Anda, kendala yang dialami, dan hasil akhir yang diharapkan.
                  </p>
                </div>

                <div>
                  <label htmlFor="targetBudgetHint" className="text-xs sm:text-sm font-bold text-slate-800 block mb-1.5">
                    Perkiraan Anggaran yang Anda Siapkan (Opsional)
                  </label>
                  <Input
                    id="targetBudgetHint"
                    value={targetBudgetHint}
                    onChange={(e) => setTargetBudgetHint(e.target.value)}
                    placeholder="Contoh: Rp 2.500.000 - Rp 5.000.000"
                    className="h-11 text-sm text-slate-900"
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Membantu AI menyesuaikan skala fitur agar realistis dengan budget Anda.
                  </p>
                </div>
              </div>

              <div className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setCurrentStep(2)}
                  className="w-full sm:w-auto text-xs sm:text-sm text-slate-600 hover:text-slate-900 order-2 sm:order-1"
                >
                  Lewati AI & Isi Formulir Manual &rarr;
                </Button>

                <Button
                  type="button"
                  onClick={handleGenerateBrief}
                  disabled={aiLoading}
                  className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold h-11 px-6 shadow-sm order-1 sm:order-2"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      <span>{aiStatusMessage || "Menyusun Project Brief..."}</span>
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

        {/* ========================================================================= */}
        {/* STEP 2: REVIEW DAN KUSTOMISASI */}
        {/* ========================================================================= */}
        {currentStep === 2 && (
          <div className="space-y-6">
            {/* AI Success Feedback Banner if AI generated */}
            {aiSummary && (
              <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-col sm:flex-row items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-sm text-emerald-900">Brief AI Berhasil Disusun!</h3>
                    <p className="text-xs text-emerald-800 mt-0.5 leading-relaxed">{aiSummary}</p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentStep(1)}
                  className="shrink-0 bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-100/50 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                  Konsultasi AI Ulang
                </Button>
              </div>
            )}

            <Card className="border border-slate-200/90 shadow-sm bg-white overflow-hidden">
              <CardContent className="p-6 sm:p-8 space-y-8">
                {/* Section 1: Informasi Dasar */}
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">
                      1. Informasi Utama Proyek
                    </h2>
                    <p className="text-xs text-slate-500">
                      Tentukan judul yang mencerminkan solusi dan kategori layanan IT yang relevan.
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="projectTitle" className="text-xs sm:text-sm font-bold text-slate-800">
                        Judul Proyek <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-xs text-slate-400">{title.trim().length} karakter (min. 5)</span>
                    </div>
                    <Input
                      id="projectTitle"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Contoh: Aplikasi Kasir & Manajemen Stok Tablet Android untuk Kafe Kopi"
                      className={`h-11 text-sm ${formErrors.title ? "border-rose-500 focus:ring-rose-500" : ""}`}
                    />
                    {formErrors.title && (
                      <p className="text-xs text-rose-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="h-3.5 w-3.5" />
                        {formErrors.title}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="category" className="text-xs sm:text-sm font-bold text-slate-800 block mb-1.5">
                        Kategori Layanan IT <span className="text-rose-500">*</span>
                      </label>
                      <select
                        id="category"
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
                      <label htmlFor="complexity" className="text-xs sm:text-sm font-bold text-slate-800 block mb-1.5">
                        Tingkat Kompleksitas
                      </label>
                      <select
                        id="complexity"
                        value={complexityLevel}
                        onChange={(e) => setComplexityLevel(e.target.value as any)}
                        className="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="ENTRY">Entry (Sederhana / Fitur Standar)</option>
                        <option value="INTERMEDIATE">Intermediate (Menengah / Integrasi API)</option>
                        <option value="EXPERT">Expert (Tinggi / Sistem Kompleks & Keamanan Khusus)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Section 2: Deskripsi & Ruang Lingkup */}
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">
                      2. Deskripsi & Ruang Lingkup Pekerjaan
                    </h2>
                    <p className="text-xs text-slate-500">
                      Jelaskan alur sistem yang diharapkan, fitur utama, dan kriteria penerimaan proyek.
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="description" className="text-xs sm:text-sm font-bold text-slate-800">
                        Deskripsi Lengkap Kebutuhan <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-xs text-slate-400">{description.trim().length} karakter (min. 20)</span>
                    </div>
                    <Textarea
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={6}
                      className={`text-sm ${formErrors.description ? "border-rose-500 focus:ring-rose-500" : ""}`}
                      placeholder="Jelaskan kebutuhan fungsional aplikasi/sistem secara rinci..."
                    />
                    {formErrors.description && (
                      <p className="text-xs text-rose-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="h-3.5 w-3.5" />
                        {formErrors.description}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="deliverables" className="text-xs sm:text-sm font-bold text-slate-800 block mb-1.5">
                      Deliverable & Hasil Pekerjaan yang Diharapkan
                    </label>
                    <Textarea
                      id="deliverables"
                      value={deliverables}
                      onChange={(e) => setDeliverables(e.target.value)}
                      rows={3}
                      placeholder="Contoh: 1. Aplikasi Android APK siap install&#10;2. Kode sumber (source code) di GitHub&#10;3. Buku panduan penggunaan untuk kasir dan pemilik kafe"
                      className="text-sm"
                    />
                  </div>

                  {/* Skills / Tech Stack Tags */}
                  <div>
                    <label className="text-xs sm:text-sm font-bold text-slate-800 block mb-1.5">
                      Kebutuhan Keahlian & Rekomendasi Teknologi
                    </label>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {suggestedStack.map((tech) => (
                        <span
                          key={tech}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium"
                        >
                          {tech}
                          <button
                            type="button"
                            onClick={() => handleRemoveSkill(tech)}
                            className="text-blue-500 hover:text-blue-800 rounded-full"
                            title={`Hapus ${tech}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                      {suggestedStack.length === 0 && (
                        <span className="text-xs text-slate-400 italic">
                          Belum ada keahlian ditambahkan. Anda dapat mengetik tag di bawah.
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        value={newSkillInput}
                        onChange={(e) => setNewSkillInput(e.target.value)}
                        onKeyDown={handleAddSkill}
                        placeholder="Ketik keahlian (misal: Flutter, PostgreSQL, Next.js) lalu tekan Tambah"
                        className="h-10 text-xs sm:text-sm"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleAddSkill}
                        className="h-10 text-xs shrink-0"
                      >
                        <Plus className="h-3.5 w-3.5 mr-1" />
                        Tambah
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Section 3: Estimasi Anggaran & Waktu */}
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900">
                      3. Estimasi Anggaran & Durasi Pengerjaan
                    </h2>
                    <p className="text-xs text-slate-500">
                      Rentang budget membantu talenta menyusun proposal yang kompetitif dan terjangkau.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="budgetMin" className="text-xs sm:text-sm font-bold text-slate-800 block mb-1.5">
                        Anggaran Minimum (Rp) <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        id="budgetMin"
                        type="number"
                        min={50000}
                        step={50000}
                        value={budgetMin}
                        onChange={(e) => setBudgetMin(Number(e.target.value))}
                        className={`h-11 text-sm ${formErrors.budgetMin ? "border-rose-500" : ""}`}
                      />
                      <p className="text-xs text-slate-500 mt-1 font-medium">
                        Preview: <strong className="text-slate-800">{formatIDR(budgetMin || 0)}</strong>
                      </p>
                      {formErrors.budgetMin && (
                        <p className="text-xs text-rose-600 mt-1">{formErrors.budgetMin}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="budgetMax" className="text-xs sm:text-sm font-bold text-slate-800 block mb-1.5">
                        Anggaran Maksimum (Rp) <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        id="budgetMax"
                        type="number"
                        min={budgetMin}
                        step={50000}
                        value={budgetMax}
                        onChange={(e) => setBudgetMax(Number(e.target.value))}
                        className={`h-11 text-sm ${formErrors.budgetMax ? "border-rose-500" : ""}`}
                      />
                      <p className="text-xs text-slate-500 mt-1 font-medium">
                        Preview: <strong className="text-slate-800">{formatIDR(budgetMax || 0)}</strong>
                      </p>
                      {formErrors.budgetMax && (
                        <p className="text-xs text-rose-600 mt-1">{formErrors.budgetMax}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="duration" className="text-xs sm:text-sm font-bold text-slate-800 block mb-1.5">
                      Estimasi Durasi Pengerjaan <span className="text-rose-500">*</span>
                    </label>
                    <select
                      id="duration"
                      value={estimatedDuration}
                      onChange={(e) => setEstimatedDuration(e.target.value)}
                      className="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {durationOptions.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Form Bottom Actions */}
                <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCurrentStep(1)}
                    className="w-full sm:w-auto text-xs sm:text-sm"
                  >
                    <ArrowLeft className="h-4 w-4 mr-1.5" />
                    Kembali ke Konsultasi AI
                  </Button>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSaveDraft}
                      disabled={draftSaving}
                      className="w-1/2 sm:w-auto text-xs"
                    >
                      {draftSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : <Save className="h-3.5 w-3.5 mr-1" />}
                      Simpan Draft
                    </Button>
                    <Button
                      type="button"
                      onClick={handleProceedToReview}
                      className="w-1/2 sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold h-11 px-6 shadow-sm text-xs sm:text-sm"
                    >
                      <span>Lanjut ke Publikasi</span>
                      <ArrowRight className="h-4 w-4 ml-1.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 3: PUBLIKASIKAN PROYEK */}
        {/* ========================================================================= */}
        {currentStep === 3 && (
          <div className="space-y-6">
            {formErrors.submit && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2.5">
                <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-rose-900">Gagal Mempublikasikan Proyek</p>
                  <p className="mt-0.5 text-rose-700">{formErrors.submit}</p>
                </div>
              </div>
            )}

            {/* Summary Review Card */}
            <Card className="border border-slate-200/90 shadow-sm bg-white overflow-hidden">
              <div className="p-6 sm:p-8 space-y-6">
                <div className="border-b border-slate-100 pb-4">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <Badge variant="default">{category}</Badge>
                    <Badge variant="outline" className="text-slate-600">
                      Kompleksitas: {complexityLevel}
                    </Badge>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {estimatedDuration}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-tight">
                    {title || "Judul Proyek Belum Diisi"}
                  </h2>
                </div>

                {/* Key Metrics Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-sm">
                  <div>
                    <span className="text-xs text-slate-500 block">Estimasi Anggaran Proyek</span>
                    <strong className="text-base font-bold text-blue-700">
                      {formatIDR(budgetMin)} &mdash; {formatIDR(budgetMax)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Target Durasi Pengerjaan</span>
                    <strong className="text-base font-bold text-slate-800">{estimatedDuration}</strong>
                  </div>
                </div>

                {/* Scope & Description */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Deskripsi & Ruang Lingkup Proyek
                  </h3>
                  <div className="p-4 rounded-xl bg-white border border-slate-200 text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                    {description || "Deskripsi belum diisi."}
                  </div>
                </div>

                {/* Deliverables */}
                {deliverables.trim() && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Deliverable & Hasil Pekerjaan
                    </h3>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 whitespace-pre-line">
                      {deliverables}
                    </div>
                  </div>
                )}

                {/* Tech Stack */}
                {suggestedStack.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Keahlian / Teknologi Terkait
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {suggestedStack.map((tech) => (
                        <Badge key={tech} variant="secondary">
                          {tech}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Escrow Milestone Guarantee Banner */}
                <div className="p-4 sm:p-5 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 flex items-start gap-3.5">
                  <div className="p-2 rounded-xl bg-blue-600 text-white shrink-0 mt-0.5">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="space-y-1 text-xs sm:text-sm">
                    <p className="font-bold text-blue-950">
                      Garansi Keamanan Pembayaran Milestone Escrow
                    </p>
                    <p className="text-blue-800 leading-relaxed text-xs">
                      Setelah proyek dipublikasikan dan Anda memilih talenta terbaik, dana proyek disimpan dengan aman di sistem rekening escrow Solusiku. Dana baru dicairkan ke talenta setelah Anda menyetujui setiap tahapan (milestone) hasil kerja.
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCurrentStep(2)}
                    className="w-full sm:w-auto text-xs sm:text-sm"
                  >
                    <ArrowLeft className="h-4 w-4 mr-1.5" />
                    Kembali untuk Mengedit
                  </Button>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSaveDraft}
                      disabled={draftSaving}
                      className="w-1/2 sm:w-auto text-xs"
                    >
                      <Save className="h-3.5 w-3.5 mr-1" />
                      Simpan Draft
                    </Button>

                    <Button
                      type="button"
                      onClick={handlePublishProject}
                      disabled={submitting}
                      className="w-1/2 sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-11 px-8 shadow-sm text-xs sm:text-sm"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          <span>Mempublikasikan...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4 mr-2" />
                          <span>Publikasikan Proyek Sekarang</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
