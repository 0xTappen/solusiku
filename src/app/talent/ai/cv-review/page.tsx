"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  FileText,
  Upload,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Clock,
  Briefcase,
  Layers,
  ShieldCheck,
  Cpu,
  Trash2,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  BarChart3,
  Award,
} from "lucide-react";

interface HealthStatus {
  connected: boolean;
  status: string;
  url: string;
  latencyMs?: number;
  message?: string;
}

interface CVReviewItem {
  id: string;
  targetRole: string;
  targetLevel: string;
  overallScore: number;
  scoreLabel: string;
  atsReadinessScore: number;
  createdAt: string;
  summary: string;
}

const ROLE_PRESETS = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Mobile Developer (React Native / Flutter)",
  "DevOps & Cloud Engineer",
  "Data Engineer",
  "AI / Machine Learning Engineer",
  "Cybersecurity & Penetration Tester",
  "QA Automation Engineer",
  "UI/UX Designer",
];

const LEVEL_OPTIONS = [
  { value: "Fresh Graduate / Entry Level", label: "Fresh Graduate / Entry Level (0-1 tahun)" },
  { value: "Junior (1-2 tahun)", label: "Junior Developer (1-2 tahun)" },
  { value: "Mid-Level (3-5 tahun)", label: "Mid-Level Developer (3-5 tahun)" },
  { value: "Senior (5-8 tahun)", label: "Senior Developer (5-8 tahun)" },
  { value: "Lead / Principal (8+ tahun)", label: "Lead / Principal Engineer (8+ tahun)" },
];

export default function CVReviewStudioPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<"analyze" | "history">("analyze");
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  // Form State
  const [inputMode, setInputMode] = useState<"file" | "manual">("file");
  const [file, setFile] = useState<File | null>(null);
  const [cvText, setCvText] = useState("");
  const [targetRole, setTargetRole] = useState("Full Stack Developer");
  const [targetLevel, setTargetLevel] = useState("Junior (1-2 tahun)");
  const [specialization, setSpecialization] = useState("");
  const [workPreference, setWorkPreference] = useState("Remote");
  const [targetJobDescription, setTargetJobDescription] = useState("");

  // Extracted metadata
  const [extracting, setExtracting] = useState(false);
  const [detectedSections, setDetectedSections] = useState<string[]>([]);
  const [extractError, setExtractError] = useState("");

  // Submitting analysis state
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [submitError, setSubmitError] = useState("");

  // History state
  const [history, setHistory] = useState<CVReviewItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchHealth();
    fetchHistory();
  }, []);

  async function fetchHealth() {
    setCheckingHealth(true);
    try {
      const res = await fetch("/api/cv/health");
      const data = await res.json();
      setHealth(data);
    } catch {
      setHealth({
        connected: false,
        status: "error",
        url: "http://localhost:4096",
        message: "Tidak dapat menghubungi server OpenCode.",
      });
    } finally {
      setCheckingHealth(false);
    }
  }

  async function fetchHistory() {
    setLoadingHistory(true);
    try {
      const res = await fetch("/api/cv/review");
      const data = await res.json();
      if (data.reviews) {
        setHistory(data.reviews);
      }
    } catch (err) {
      console.error("Failed to fetch history:", err);
    } finally {
      setLoadingHistory(false);
    }
  }

  async function handleFileUpload(selectedFile: File) {
    setFile(selectedFile);
    setExtractError("");
    setExtracting(true);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch("/api/cv/extract", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengekstrak dokumen CV.");
      }

      const extracted = data.data || data;
      setCvText(extracted.sanitizedText || extracted.rawText || "");
      if (extracted.metadata?.sectionsDetected) {
        setDetectedSections(extracted.metadata.sectionsDetected);
      }
    } catch (err: any) {
      setExtractError(err.message || "Gagal membaca berkas.");
    } finally {
      setExtracting(false);
    }
  }

  async function handleAnalyze() {
    if (!cvText.trim() || cvText.length < 50) {
      setSubmitError("Teks CV terlalu pendek. Harap masukkan minimal 50 karakter konten CV.");
      return;
    }

    setSubmitError("");
    setAnalyzing(true);
    setAnalysisStep(1);

    // Simulate animated step transitions while API is processing
    const stepTimer1 = setTimeout(() => setAnalysisStep(2), 2500);
    const stepTimer2 = setTimeout(() => setAnalysisStep(3), 6000);
    const stepTimer3 = setTimeout(() => setAnalysisStep(4), 11000);

    try {
      const res = await fetch("/api/cv/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cvText,
          targetRole,
          targetLevel,
          specialization: specialization.trim() || undefined,
          workPreference,
          targetJobDescription: targetJobDescription.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menganalisis CV.");
      }

      setAnalysisStep(5);
      // Wait a moment so the user sees the final step complete
      setTimeout(() => {
        router.push(`/talent/ai/cv-review/${data.reviewId}`);
      }, 800);
    } catch (err: any) {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      clearTimeout(stepTimer3);
      setSubmitError(err.message || "Terjadi kesalahan saat memproses review CV.");
      setAnalyzing(false);
    }
  }

  async function handleDeleteReview(id: string) {
    if (!confirm("Apakah Anda yakin ingin menghapus riwayat review CV ini?")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/cv/review/${id}`, { method: "DELETE" });
      if (res.ok) {
        setHistory((prev) => prev.filter((item) => item.id !== id));
      } else {
        alert("Gagal menghapus review.");
      }
    } catch {
      alert("Kesalahan jaringan saat menghapus.");
    } finally {
      setDeletingId(null);
    }
  }

  const getScoreBadgeClass = (score: number) => {
    if (score >= 85) return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (score >= 70) return "bg-blue-50 text-blue-700 border-blue-200";
    if (score >= 55) return "bg-amber-50 text-amber-700 border-amber-200";
    return "bg-rose-50 text-rose-700 border-rose-200";
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="corporate-card bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 rounded-2xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/20 via-transparent to-transparent pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              OpenCode AI Career Engine v1.0
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              AI CV Review & IT Career Analysis
            </h1>
            <p className="text-slate-300 text-sm leading-relaxed">
              Evaluasi komprehensif CV IT Anda berdasarkan standar rekrutmen profesional, kecocokan keahlian teknis, dampak proyek nyata, dan kesiapan sistem ATS.
            </p>
          </div>

          {/* OpenCode Service Status Pill */}
          <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-xl p-4 min-w-[240px] text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-300 font-medium flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-indigo-400" />
                OpenCode Service
              </span>
              <button
                onClick={fetchHealth}
                disabled={checkingHealth}
                title="Refresh Status"
                className="text-slate-400 hover:text-white transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingHealth ? "animate-spin" : ""}`} />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  health?.connected ? "bg-emerald-400 animate-pulse" : "bg-rose-400"
                }`}
              />
              <span className="font-semibold text-white">
                {health?.connected ? "Terhubung & Aktif" : "Offline / Standby"}
              </span>
              {health?.latencyMs && (
                <span className="text-slate-400 ml-auto">{health.latencyMs}ms</span>
              )}
            </div>
            <p className="text-slate-400 text-[11px] truncate">
              {health?.connected ? "Ready for generation" : health?.message || "Running local daemon"}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center border-b border-slate-200">
        <button
          onClick={() => setActiveTab("analyze")}
          className={`px-5 py-3 text-sm font-semibold border-b-2 flex items-center gap-2 transition ${
            activeTab === "analyze"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <FileText className="w-4 h-4" />
          Mulai Evaluasi CV Baru
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`px-5 py-3 text-sm font-semibold border-b-2 flex items-center gap-2 transition ${
            activeTab === "history"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Clock className="w-4 h-4" />
          Riwayat Analisis CV ({history.length})
        </button>
      </div>

      {/* Tab 1: Analyze */}
      {activeTab === "analyze" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main Form Left / Top */}
          <div className="lg:col-span-8 space-y-6">
            {/* Input Mode Selector */}
            <div className="corporate-card p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">1. Masukkan Dokumen CV</h2>
                  <p className="text-xs text-slate-500">Unggah file PDF/Word atau tempelkan teks CV Anda</p>
                </div>
                <div className="flex items-center bg-slate-100 p-1 rounded-lg text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setInputMode("file")}
                    className={`px-3 py-1.5 rounded-md transition ${
                      inputMode === "file"
                        ? "bg-white text-indigo-600 shadow-sm font-semibold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Upload Berkas
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputMode("manual")}
                    className={`px-3 py-1.5 rounded-md transition ${
                      inputMode === "manual"
                        ? "bg-white text-indigo-600 shadow-sm font-semibold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Salin Teks
                  </button>
                </div>
              </div>

              {inputMode === "file" && (
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.doc,.txt,.md"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
                    }}
                  />
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
                    }}
                    className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition flex flex-col items-center justify-center gap-3 ${
                      file
                        ? "border-indigo-400 bg-indigo-50/30"
                        : "border-slate-300 hover:border-indigo-500 bg-slate-50/50 hover:bg-slate-50"
                    }`}
                  >
                    <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
                      <Upload className="w-6 h-6" />
                    </div>
                    {file ? (
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-slate-800">{file.name}</p>
                        <p className="text-xs text-slate-500">
                          {(file.size / (1024 * 1024)).toFixed(2)} MB • Klik atau tarik berkas lain untuk mengganti
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-slate-800">
                          Tarik dan lepaskan berkas CV Anda di sini, atau{" "}
                          <span className="text-indigo-600 hover:underline">Pilih dari Komputer</span>
                        </p>
                        <p className="text-xs text-slate-500">Mendukung format PDF, DOCX, TXT (Maks. 5 MB)</p>
                      </div>
                    )}
                  </div>

                  {extracting && (
                    <div className="mt-3 flex items-center gap-2 text-xs text-indigo-600 font-medium">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Mengekstrak dan membersihkan teks CV...
                    </div>
                  )}

                  {extractError && (
                    <div className="mt-3 flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      {extractError}
                    </div>
                  )}
                </div>
              )}

              {/* Text Preview / Edit Area */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">Teks CV yang Diekstrak & Ditinjau:</span>
                  <div className="flex items-center gap-3">
                    <span>{cvText.length} karakter</span>
                    <span>~{cvText.split(/\s+/).filter(Boolean).length} kata</span>
                  </div>
                </div>

                <textarea
                  value={cvText}
                  onChange={(e) => setCvText(e.target.value)}
                  placeholder="Tempelkan atau tinjau konten CV Anda di sini (Riwayat pendidikan, keahlian teknis, pengalaman proyek, ringkasan profil)..."
                  rows={8}
                  className="w-full text-xs font-mono p-3.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/50 text-slate-800 leading-relaxed resize-y"
                />

                {detectedSections.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] font-semibold text-slate-500 mr-1">Bagian Terdeteksi:</span>
                    {detectedSections.map((sec) => (
                      <span
                        key={sec}
                        className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-medium"
                      >
                        ✓ {sec}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Target IT Role & Level Settings */}
            <div className="corporate-card p-6 space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-base font-bold text-slate-900">2. Parameter Posisi & Target Karir IT</h2>
                <p className="text-xs text-slate-500">
                  Sesuaikan penilaian agar relevan dengan ekspektasi peran yang Anda lamar
                </p>
              </div>

              {/* Preset Roles */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">Pilih Rekomendasi Target Role IT:</label>
                <div className="flex flex-wrap gap-2">
                  {ROLE_PRESETS.map((preset) => (
                    <button
                      type="button"
                      key={preset}
                      onClick={() => setTargetRole(preset)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                        targetRole === preset
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Role Kustom:
                  </label>
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="Contoh: Senior Go/Rust Backend Engineer"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tingkat Pengalaman:
                  </label>
                  <select
                    value={targetLevel}
                    onChange={(e) => setTargetLevel(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                  >
                    {LEVEL_OPTIONS.map((lvl) => (
                      <option key={lvl.value} value={lvl.value}>
                        {lvl.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Spesialisasi / Domain (Opsional):
                  </label>
                  <input
                    type="text"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    placeholder="Contoh: Fintech, SaaS B2B, E-Commerce, IoT"
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Preferensi Format Kerja:
                  </label>
                  <select
                    value={workPreference}
                    onChange={(e) => setWorkPreference(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
                  >
                    <option value="Remote">Remote (Kerja Jarak Jauh)</option>
                    <option value="Hybrid">Hybrid (Kombinasi Kantor/Rumah)</option>
                    <option value="Onsite">Onsite (Lokasi Kantor)</option>
                    <option value="Bebas/Fleksibel">Fleksibel / Freelance Project</option>
                  </select>
                </div>
              </div>

              {/* Target Job Description Optional */}
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Target Job Description / Kebutuhan Lowongan (Opsional):
                  </label>
                  <span className="text-[11px] text-slate-400">Untuk Role Gap Analysis</span>
                </div>
                <textarea
                  value={targetJobDescription}
                  onChange={(e) => setTargetJobDescription(e.target.value)}
                  placeholder="Tempelkan persyaratan pekerjaan dari lowongan yang ingin Anda lamar. AI akan mencocokkan keahlian Anda dengan persyaratan spesifik ini..."
                  rows={3}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50/30"
                />
              </div>

              {submitError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {submitError}
                </div>
              )}

              {/* Submit CTA */}
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={analyzing || !cvText.trim() || cvText.length < 50}
                className="w-full py-3.5 px-6 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-800 hover:from-indigo-500 hover:to-indigo-700 transition shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {analyzing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Sedang Menganalisis Dokumen...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Mulai Evaluasi CV dengan OpenCode AI
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Sidebar Info Right */}
          <div className="lg:col-span-4 space-y-6">
            {/* Criteria Breakdown Card */}
            <div className="corporate-card p-6 space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-600" />
                Bobot Penilaian Standar Industri
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Evaluasi dihitung menggunakan matriks pembobotan profesional yang merefleksikan proses screening tech recruiter:
              </p>

              <div className="space-y-3 pt-1">
                {[
                  { label: "Technical Skills & Stack", weight: "30%", desc: "Kedalaman, relevansi modern, pengelompokan stack" },
                  { label: "Project & Impact (STAR)", weight: "25%", desc: "Dampak bisnis terukur, arsitektur, tantangan teknik" },
                  { label: "Structure & Readability", weight: "20%", desc: "Hierarki visual, kerapian, konsistensi formatting" },
                  { label: "Role & Experience Alignment", weight: "15%", desc: "Kesesuaian dengan level dan posisi IT target" },
                  { label: "Writing & Professionalism", weight: "10%", desc: "Action verbs aktif, tata bahasa, kejelasan deskripsi" },
                ].map((item) => (
                  <div key={item.label} className="border-l-2 border-indigo-500 pl-3 py-1 space-y-0.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{item.label}</span>
                      <span className="font-bold text-indigo-600">{item.weight}</span>
                    </div>
                    <p className="text-[11px] text-slate-500">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Privacy & Quality Guarantee */}
            <div className="corporate-card p-6 space-y-4 bg-slate-50/60 border-dashed">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Privasi & Sanitasi Data
              </h3>
              <ul className="text-xs text-slate-600 space-y-2 list-disc pl-4 leading-relaxed">
                <li>Informasi sensitif (nomor KTP, nomor rekening, token API) disanitasi secara otomatis.</li>
                <li>Data CV Anda tidak dibagikan ke pihak ketiga selain server AI resmi terisolasi.</li>
                <li>Rekomendasi perbaikan dapat diterapkan langsung ke profil Talent Solusiku Anda.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: History */}
      {activeTab === "history" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Riwayat Analisis CV Anda</h2>
              <p className="text-xs text-slate-500">
                Lacak perkembangan skor dan perbaikan CV Anda dari waktu ke waktu
              </p>
            </div>
            <button
              onClick={fetchHistory}
              disabled={loadingHistory}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingHistory ? "animate-spin" : ""}`} />
              Segarkan
            </button>
          </div>

          {loadingHistory ? (
            <div className="corporate-card p-12 text-center text-xs text-slate-500 flex flex-col items-center justify-center gap-2">
              <RefreshCw className="w-5 h-5 animate-spin text-indigo-600" />
              Memuat riwayat analisis...
            </div>
          ) : history.length === 0 ? (
            <div className="corporate-card p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">Belum Ada Riwayat Analisis</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Anda belum pernah melakukan review CV. Mulai evaluasi pertama Anda untuk mendapatkan rekomendasi karir IT profesional!
              </p>
              <button
                onClick={() => setActiveTab("analyze")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition"
              >
                Mulai Review Sekarang
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {history.map((rev) => (
                <div
                  key={rev.id}
                  className="corporate-card p-5 space-y-4 hover:shadow-md transition flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-semibold text-indigo-600 uppercase tracking-wider">
                          {rev.targetLevel}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 line-clamp-1">{rev.targetRole}</h4>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border ${getScoreBadgeClass(
                          rev.overallScore
                        )}`}
                      >
                        {rev.overallScore}/100
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {rev.summary}
                    </p>

                    <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                      <span>ATS: {rev.atsReadinessScore}%</span>
                      <span>•</span>
                      <span>
                        {new Date(rev.createdAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <Link
                      href={`/talent/ai/cv-review/${rev.id}`}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                    >
                      Buka Laporan
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>

                    <button
                      onClick={() => handleDeleteReview(rev.id)}
                      disabled={deletingId === rev.id}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded transition"
                      title="Hapus review"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Progress Modal Overlay During Analysis */}
      {analyzing && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-100">
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mx-auto shadow-inner">
                <Sparkles className="w-7 h-7 animate-pulse" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Menganalisis CV Anda</h3>
              <p className="text-xs text-slate-500">
                OpenCode AI sedang membedah dokumen berdasarkan parameter {targetRole} ({targetLevel})...
              </p>
            </div>

            <div className="space-y-3">
              {[
                { step: 1, label: "Mengekstrak struktur & teks dokumen CV" },
                { step: 2, label: "Menghubungkan ke OpenCode AI Career Engine" },
                { step: 3, label: "Mengevaluasi keahlian teknis & proyek STAR" },
                { step: 4, label: "Menghitung kesiapan ATS & rekomendasi perbaikan" },
                { step: 5, label: "Menyimpan laporan evaluasi lengkap" },
              ].map((item) => (
                <div key={item.step} className="flex items-center gap-3 text-xs">
                  {analysisStep > item.step ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : analysisStep === item.step ? (
                    <RefreshCw className="w-4 h-4 text-indigo-600 animate-spin shrink-0" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                  )}
                  <span
                    className={
                      analysisStep >= item.step
                        ? "text-slate-800 font-medium"
                        : "text-slate-400"
                    }
                  >
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-indigo-600 h-1.5 transition-all duration-500 rounded-full"
                style={{ width: `${(analysisStep / 5) * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
