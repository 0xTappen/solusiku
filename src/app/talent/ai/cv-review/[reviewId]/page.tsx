"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Sparkles,
  Printer,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  TrendingUp,
  Cpu,
  Layers,
  Check,
  X,
  Copy,
  UserCheck,
  ExternalLink,
  ChevronRight,
  Info,
  Clock,
  ShieldAlert,
  GraduationCap,
  Target,
  RefreshCw,
} from "lucide-react";

interface CategoryScore {
  id: string;
  category: string;
  score: number;
  weight: number;
  reasoning: string;
  strengths: string[];
  improvements: string[];
}

interface Recommendation {
  id: string;
  section: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
  issue: string;
  suggestion: string;
  originalSnippet?: string | null;
  improvedSnippet?: string | null;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
}

interface ReviewDetail {
  id: string;
  targetRole: string;
  targetLevel: string;
  specialization?: string | null;
  workPreference?: string | null;
  overallScore: number;
  scoreLabel: string;
  summary: string;
  atsReadinessScore: number;
  technicalAnalysis?: any;
  projectAnalysis?: any;
  structureAnalysis?: any;
  roleAlignmentAnalysis?: any;
  writingAnalysis?: any;
  atsAnalysis?: any;
  freshGradAnalysis?: any;
  profileSuggestions?: {
    title?: string;
    bio?: string;
    category?: string;
    skillsToAdd?: string[];
  } | null;
  categoryScores: CategoryScore[];
  recommendations: Recommendation[];
  createdAt: string;
  usages?: Array<{
    modelUsed: string;
    latencyMs: number;
    tokenUsage?: number | null;
  }>;
}

export default function CVReviewDetailPage({
  params,
}: {
  params: Promise<{ reviewId: string }>;
}) {
  const { reviewId } = use(params);
  const router = useRouter();

  const [review, setReview] = useState<ReviewDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Recommendation filters
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Apply to profile modal
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applyTitle, setApplyTitle] = useState(true);
  const [applyBio, setApplyBio] = useState(true);
  const [applyCategory, setApplyCategory] = useState(true);
  const [applySkills, setApplySkills] = useState(true);
  const [confirmProfileUpdate, setConfirmProfileUpdate] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applySuccessMessage, setApplySuccessMessage] = useState("");

  useEffect(() => {
    fetchReview();
  }, [reviewId]);

  async function fetchReview() {
    setLoading(true);
    try {
      const res = await fetch(`/api/cv/review/${reviewId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memuat hasil review.");
      setReview(data);
    } catch (err: any) {
      setError(err.message || "Review tidak ditemukan.");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateRecommendationStatus(
    recId: string,
    newStatus: "ACCEPTED" | "REJECTED" | "PENDING"
  ) {
    if (!review) return;
    try {
      const res = await fetch(`/api/cv/review/${reviewId}/recommendation/${recId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setReview((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            recommendations: prev.recommendations.map((r) =>
              r.id === recId ? { ...r, status: newStatus } : r
            ),
          };
        });
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  }

  function handleCopySnippet(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  async function handleApplyToProfile() {
    if (!review || !confirmProfileUpdate) return;
    setApplying(true);
    setApplySuccessMessage("");

    const payload: any = {};
    if (applyTitle && review.profileSuggestions?.title) {
      payload.title = review.profileSuggestions.title;
    }
    if (applyBio && review.profileSuggestions?.bio) {
      payload.bio = review.profileSuggestions.bio;
    }
    if (applyCategory && review.profileSuggestions?.category) {
      payload.category = review.profileSuggestions.category;
    }
    if (applySkills && review.profileSuggestions?.skillsToAdd) {
      payload.skillsToAdd = review.profileSuggestions.skillsToAdd;
    }

    try {
      const res = await fetch(`/api/cv/review/${reviewId}/apply-to-profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui profil.");

      setApplySuccessMessage(data.message || "Profil Talent berhasil diperbarui!");
      setTimeout(() => {
        setShowApplyModal(false);
        setApplySuccessMessage("");
      }, 2500);
    } catch (err: any) {
      alert(err.message || "Terjadi kesalahan.");
    } finally {
      setApplying(false);
    }
  }

  if (loading) {
    return (
      <div className="corporate-card p-16 text-center space-y-3 flex flex-col items-center justify-center">
        <RefreshCw className="w-8 h-8 animate-spin text-indigo-600" />
        <h3 className="text-base font-bold text-slate-800">Memuat Laporan Review CV...</h3>
        <p className="text-xs text-slate-500">Mempersiapkan rincian skor, analisis STAR, dan saran perbaikan</p>
      </div>
    );
  }

  if (error || !review) {
    return (
      <div className="corporate-card p-12 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
        <h3 className="text-base font-bold text-slate-800">{error || "Review Tidak Ditemukan"}</h3>
        <Link
          href="/talent/ai/cv-review"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Studio CV
        </Link>
      </div>
    );
  }

  const getScoreColorClass = (score: number) => {
    if (score >= 85) return "text-emerald-600 bg-emerald-50 border-emerald-200";
    if (score >= 70) return "text-blue-600 bg-blue-50 border-blue-200";
    if (score >= 55) return "text-amber-600 bg-amber-50 border-amber-200";
    return "text-rose-600 bg-rose-50 border-rose-200";
  };

  const filteredRecommendations = (review.recommendations || []).filter((rec) => {
    if (priorityFilter === "ALL") return true;
    return rec.priority === priorityFilter;
  });

  return (
    <div className="space-y-8 pb-12 print:space-y-4 print:pb-0">
      {/* Top Navigation & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <Link
          href="/talent/ai/cv-review"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Studio CV
        </Link>

        <div className="flex items-center gap-3">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition flex items-center gap-1.5 shadow-sm"
          >
            <Printer className="w-4 h-4" />
            Cetak / Simpan PDF
          </button>

          {review.profileSuggestions && (
            <button
              onClick={() => setShowApplyModal(true)}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-sm"
            >
              <UserCheck className="w-4 h-4" />
              Terapkan ke Profil Talent
            </button>
          )}
        </div>
      </div>

      {/* Hero Overview Card */}
      <div className="corporate-card p-6 sm:p-8 space-y-6 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-medium">
                {review.targetLevel}
              </span>
              {review.specialization && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-slate-300 text-xs font-medium">
                  {review.specialization}
                </span>
              )}
              {review.workPreference && (
                <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-slate-300 text-xs font-medium">
                  {review.workPreference}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Evaluasi CV: {review.targetRole}
            </h1>

            <p className="text-slate-300 text-sm leading-relaxed">{review.summary}</p>

            <div className="flex items-center gap-4 text-xs text-slate-400 pt-2 border-t border-white/10">
              <span>
                Tanggal:{" "}
                {new Date(review.createdAt).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </span>
              {review.usages?.[0] && (
                <>
                  <span>•</span>
                  <span>Model: {review.usages[0].modelUsed}</span>
                  <span>•</span>
                  <span>Latency: {(review.usages[0].latencyMs / 1000).toFixed(1)}s</span>
                </>
              )}
            </div>
          </div>

          {/* Scores Overview Column */}
          <div className="flex sm:flex-row md:flex-col gap-4 shrink-0">
            {/* Overall Score Gauge */}
            <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl p-5 text-center min-w-[170px] space-y-1">
              <p className="text-xs uppercase tracking-wider text-slate-300 font-semibold">
                Skor Keseluruhan
              </p>
              <div className="text-4xl sm:text-5xl font-black text-white tracking-tight">
                {review.overallScore}
                <span className="text-xl text-indigo-300 font-normal">/100</span>
              </div>
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                  review.overallScore >= 85
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                    : review.overallScore >= 70
                    ? "bg-blue-500/20 text-blue-300 border border-blue-400/30"
                    : review.overallScore >= 55
                    ? "bg-amber-500/20 text-amber-300 border border-amber-400/30"
                    : "bg-rose-500/20 text-rose-300 border border-rose-400/30"
                }`}
              >
                {review.scoreLabel}
              </span>
            </div>

            {/* ATS Score Gauge */}
            <div className="bg-white/10 backdrop-blur-md border border-white/10 rounded-2xl p-4 text-center min-w-[170px] space-y-1">
              <p className="text-xs uppercase tracking-wider text-slate-300 font-semibold">
                Kesiapan Sistem ATS
              </p>
              <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {review.atsReadinessScore}%
              </div>
              <p className="text-[11px] text-slate-300">
                {review.atsReadinessScore >= 80 ? "Sangat Ramah ATS" : "Perlu Penyesuaian Format"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Weighted Categories Breakdown */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Rincian Evaluasi 5 Aspek Kunci IT</h2>
            <p className="text-xs text-slate-500">
              Analisis mendalam dengan pembobotan sesuai standar tech screening rekruter profesional
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {(review.categoryScores || []).map((cat) => (
            <div
              key={cat.id}
              className="corporate-card p-5 space-y-4 flex flex-col justify-between hover:shadow-md transition"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest">
                      Bobot {Math.round(cat.weight * 100)}%
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">{cat.category}</h3>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${getScoreColorClass(
                      cat.score
                    )}`}
                  >
                    {cat.score}/100
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-1.5 rounded-full ${
                      cat.score >= 85
                        ? "bg-emerald-500"
                        : cat.score >= 70
                        ? "bg-blue-500"
                        : cat.score >= 55
                        ? "bg-amber-500"
                        : "bg-rose-500"
                    }`}
                    style={{ width: `${cat.score}%` }}
                  />
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{cat.reasoning}</p>

                {/* Strengths list */}
                {(cat.strengths?.length ?? 0) > 0 && (
                  <div className="space-y-1 pt-1">
                    <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Kekuatan:
                    </p>
                    <ul className="text-[11px] text-slate-600 space-y-1 pl-4 list-disc">
                      {cat.strengths?.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Improvements list */}
                {(cat.improvements?.length ?? 0) > 0 && (
                  <div className="space-y-1 pt-1">
                    <p className="text-[11px] font-semibold text-amber-700 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Peluang Peningkatan:
                    </p>
                    <ul className="text-[11px] text-slate-600 space-y-1 pl-4 list-disc">
                      {cat.improvements?.map((imp, idx) => (
                        <li key={idx}>{imp}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Technical Stack Gap & Role Alignment Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Role Alignment & Skills Analysis */}
        <div className="corporate-card p-6 space-y-5">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Pencocokan Keahlian (Skill Match & Gap)
              </h3>
              <p className="text-xs text-slate-500">
                Kesesuaian keahlian CV terhadap posisi {review.targetRole}
              </p>
            </div>
          </div>

          {/* Matched Skills */}
          {review.roleAlignmentAnalysis?.matchedSkills && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Keahlian yang Sudah Cocok & Terverifikasi:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {review.roleAlignmentAnalysis.matchedSkills.map((sk: string) => (
                  <span
                    key={sk}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium"
                  >
                    ✓ {sk}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Missing Skills */}
          {review.roleAlignmentAnalysis?.missingSkills && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-amber-700 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Keahlian yang Disarankan untuk Ditambahkan:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {review.roleAlignmentAnalysis.missingSkills.map((sk: string) => (
                  <span
                    key={sk}
                    className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium"
                  >
                    + {sk}
                  </span>
                ))}
              </div>
            </div>
          )}

          {review.roleAlignmentAnalysis?.recommendations && (
            <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg leading-relaxed border border-slate-100">
              <span className="font-semibold text-slate-800">Catatan Keselarasan: </span>
              {review.roleAlignmentAnalysis.recommendations}
            </p>
          )}
        </div>

        {/* ATS Readiness Detailed Breakdown */}
        <div className="corporate-card p-6 space-y-5">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <FileCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Pemeriksaan Format Sistem ATS (Applicant Tracking)
              </h3>
              <p className="text-xs text-slate-500">
                Skor Kesiapan ATS: <span className="font-bold text-blue-600">{review.atsReadinessScore}/100</span>
              </p>
            </div>
          </div>

          {/* Standard Headings */}
          {review.atsAnalysis?.standardHeadingsPresent && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700">
                Bagian Standar yang Ditemukan:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {review.atsAnalysis.standardHeadingsPresent.map((h: string) => (
                  <span
                    key={h}
                    className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium"
                  >
                    {h}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Formatting Risks */}
          {review.atsAnalysis?.formattingRisks && review.atsAnalysis.formattingRisks.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-rose-700 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                Risiko Format yang Dapat Mengganggu Pembaca ATS:
              </span>
              <ul className="text-xs text-slate-600 list-disc pl-4 space-y-1">
                {review.atsAnalysis.formattingRisks.map((risk: string, idx: number) => (
                  <li key={idx}>{risk}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Suggested Fixes */}
          {review.atsAnalysis?.suggestedFixes && (
            <div className="space-y-1.5 pt-1">
              <span className="text-xs font-semibold text-slate-800">
                Langkah Perbaikan Format ATS:
              </span>
              <ul className="text-xs text-slate-600 list-disc pl-4 space-y-1">
                {review.atsAnalysis.suggestedFixes.map((fix: string, idx: number) => (
                  <li key={idx}>{fix}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Fresh Graduate Highlights (Conditional) */}
      {review.freshGradAnalysis && (
        <div className="corporate-card p-6 space-y-4 bg-indigo-50/40 border-indigo-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Sorotan Potensi Fresh Graduate & Junior Developer
              </h3>
              <p className="text-xs text-slate-600">
                Evaluasi khusus untuk kandidat pemula berdasarkan fondasi akademis dan potensi berkembang
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="bg-white p-4 rounded-xl border border-indigo-100 space-y-1">
              <span className="text-xs font-bold text-indigo-700">Dampak Proyek Kuliah / Portofolio:</span>
              <p className="text-xs text-slate-600 leading-relaxed">
                {review.freshGradAnalysis.academicProjectImpact || "Portofolio relevan terdeteksi."}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-indigo-100 space-y-1">
              <span className="text-xs font-bold text-indigo-700">Fondasi CS & Fundamental:</span>
              <p className="text-xs text-slate-600 leading-relaxed">
                {review.freshGradAnalysis.foundationalCSKnowledge || "Pemahaman struktur data & algoritma tertera."}
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-indigo-100 space-y-1">
              <span className="text-xs font-bold text-indigo-700">Potensi Berkembang & Rekomendasi:</span>
              <p className="text-xs text-slate-600 leading-relaxed">
                {review.freshGradAnalysis.growthPotential || "Disarankan menambah proyek berbasis tim dan kontribusi open source."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Actionable Recommendations with Before/After Diff */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Rekomendasi Perbaikan & Format STAR ({review.recommendations?.length || 0})
            </h2>
            <p className="text-xs text-slate-500">
              Tinjau kalimat deskripsi sebelum dan sesudah perbaikan dengan metrik kuantitatif
            </p>
          </div>

          {/* Priority Filter */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-medium">
            {["ALL", "HIGH", "MEDIUM", "LOW"].map((p) => (
              <button
                key={p}
                onClick={() => setPriorityFilter(p)}
                className={`px-3 py-1 rounded-md transition ${
                  priorityFilter === p
                    ? "bg-white text-indigo-600 shadow-sm font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {p === "ALL" ? "Semua" : p}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredRecommendations.length === 0 ? (
            <div className="corporate-card p-8 text-center text-xs text-slate-500">
              Tidak ada rekomendasi dengan filter prioritas ini.
            </div>
          ) : (
            filteredRecommendations.map((rec) => (
              <div
                key={rec.id}
                className={`corporate-card p-5 sm:p-6 space-y-4 transition border ${
                  rec.status === "ACCEPTED"
                    ? "border-emerald-300 bg-emerald-50/20"
                    : rec.status === "REJECTED"
                    ? "border-slate-200 opacity-60 bg-slate-50/50"
                    : "hover:shadow-md"
                }`}
              >
                {/* Header Badge */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        rec.priority === "HIGH"
                          ? "bg-rose-100 text-rose-700 border border-rose-200"
                          : rec.priority === "MEDIUM"
                          ? "bg-amber-100 text-amber-700 border border-amber-200"
                          : "bg-blue-100 text-blue-700 border border-blue-200"
                      }`}
                    >
                      Prioritas {rec.priority}
                    </span>
                    <span className="text-xs font-semibold text-slate-600 px-2 py-0.5 bg-slate-100 rounded-md">
                      Bagian: {rec.section}
                    </span>
                  </div>

                  {/* Status Indicator */}
                  <div className="flex items-center gap-2">
                    {rec.status === "ACCEPTED" && (
                      <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                        <Check className="w-4 h-4" /> Diterima
                      </span>
                    )}
                    {rec.status === "REJECTED" && (
                      <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                        <X className="w-4 h-4" /> Ditolak
                      </span>
                    )}

                    {/* Action toggles */}
                    <button
                      onClick={() =>
                        handleUpdateRecommendationStatus(
                          rec.id,
                          rec.status === "ACCEPTED" ? "PENDING" : "ACCEPTED"
                        )
                      }
                      className={`p-1.5 rounded-lg border text-xs font-medium transition ${
                        rec.status === "ACCEPTED"
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "border-slate-200 text-slate-600 hover:border-emerald-500 hover:text-emerald-600 bg-white"
                      }`}
                      title="Tandai Diterima"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() =>
                        handleUpdateRecommendationStatus(
                          rec.id,
                          rec.status === "REJECTED" ? "PENDING" : "REJECTED"
                        )
                      }
                      className={`p-1.5 rounded-lg border text-xs font-medium transition ${
                        rec.status === "REJECTED"
                          ? "bg-slate-700 text-white border-slate-700"
                          : "border-slate-200 text-slate-600 hover:border-rose-500 hover:text-rose-600 bg-white"
                      }`}
                      title="Tandai Ditolak"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Issue and suggestion */}
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-900">{rec.issue}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{rec.suggestion}</p>
                </div>

                {/* Before vs After Diff block */}
                {(rec.originalSnippet || rec.improvedSnippet) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    {/* Original */}
                    {rec.originalSnippet && (
                      <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200 text-xs space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                          Sebelum (Versi Asli CV):
                        </span>
                        <p className="text-rose-900 font-mono text-[11px] leading-relaxed">
                          &ldquo;{rec.originalSnippet}&rdquo;
                        </p>
                      </div>
                    )}

                    {/* Improved */}
                    {rec.improvedSnippet && (
                      <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-1 relative group">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                            Rekomendasi STAR (Tindakan + Metrik Hasil):
                          </span>
                          <button
                            onClick={() => handleCopySnippet(rec.id, rec.improvedSnippet!)}
                            className="text-emerald-700 hover:text-emerald-900 text-[11px] font-semibold flex items-center gap-1 transition"
                            title="Salin kalimat rekomendasi"
                          >
                            {copiedId === rec.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" /> Tersalin!
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" /> Salin
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-emerald-950 font-mono text-[11px] leading-relaxed font-medium">
                          &ldquo;{rec.improvedSnippet}&rdquo;
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Suggested Profile Updates Section */}
      {review.profileSuggestions && (
        <div className="corporate-card p-6 space-y-5 bg-gradient-to-r from-indigo-50/50 via-slate-50 to-indigo-50/50 border-indigo-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                Sinkronisasi Profil Solusiku
              </span>
              <h3 className="text-base font-bold text-slate-900">
                Rekomendasi Pembaruan Profil Publik Talent
              </h3>
              <p className="text-xs text-slate-600">
                OpenCode AI telah memformulasikan headline, ringkasan bio, dan tag keahlian terbaik untuk profil marketplace Anda.
              </p>
            </div>
            <button
              onClick={() => setShowApplyModal(true)}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition flex items-center gap-2 shrink-0"
            >
              <UserCheck className="w-4 h-4" />
              Terapkan ke Profil Saya
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {review.profileSuggestions.title && (
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1">
                <span className="text-[11px] font-semibold text-slate-500">Rekomendasi Judul / Headline:</span>
                <p className="text-sm font-bold text-slate-900">{review.profileSuggestions.title}</p>
              </div>
            )}

            {review.profileSuggestions.category && (
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1">
                <span className="text-[11px] font-semibold text-slate-500">Kategori Spesialisasi:</span>
                <p className="text-sm font-bold text-slate-900">{review.profileSuggestions.category}</p>
              </div>
            )}

            {review.profileSuggestions.bio && (
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1 md:col-span-2">
                <span className="text-[11px] font-semibold text-slate-500">Rekomendasi Ringkasan Bio Profesional:</span>
                <p className="text-xs text-slate-700 leading-relaxed">{review.profileSuggestions.bio}</p>
              </div>
            )}

            {review.profileSuggestions.skillsToAdd && review.profileSuggestions.skillsToAdd.length > 0 && (
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2 md:col-span-2">
                <span className="text-[11px] font-semibold text-slate-500">
                  Daftar Keahlian Kunci untuk Profil Talent Anda:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {review.profileSuggestions.skillsToAdd.map((sk) => (
                    <span
                      key={sk}
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-medium"
                    >
                      + {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Apply to Profile */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-100">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900">
                Konfirmasi Sinkronisasi Profil Talent
              </h3>
              <p className="text-xs text-slate-500">
                Pilih informasi yang ingin Anda perbarui di profil publik Talent Solusiku Anda:
              </p>
            </div>

            {applySuccessMessage ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                {applySuccessMessage}
              </div>
            ) : (
              <div className="space-y-3">
                {review.profileSuggestions?.title && (
                  <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyTitle}
                      onChange={(e) => setApplyTitle(e.target.checked)}
                      className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-slate-800">Judul / Headline:</span>
                      <p className="text-slate-600">{review.profileSuggestions.title}</p>
                    </div>
                  </label>
                )}

                {review.profileSuggestions?.bio && (
                  <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyBio}
                      onChange={(e) => setApplyBio(e.target.checked)}
                      className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-slate-800">Bio Profesional:</span>
                      <p className="text-slate-600 line-clamp-2">{review.profileSuggestions.bio}</p>
                    </div>
                  </label>
                )}

                {review.profileSuggestions?.category && (
                  <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applyCategory}
                      onChange={(e) => setApplyCategory(e.target.checked)}
                      className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-slate-800">Kategori Pekerjaan:</span>
                      <p className="text-slate-600">{review.profileSuggestions.category}</p>
                    </div>
                  </label>
                )}

                {review.profileSuggestions?.skillsToAdd && review.profileSuggestions.skillsToAdd.length > 0 && (
                  <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={applySkills}
                      onChange={(e) => setApplySkills(e.target.checked)}
                      className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-slate-800">
                        Tambahkan {review.profileSuggestions.skillsToAdd.length} Keahlian Baru:
                      </span>
                      <p className="text-slate-600">
                        {review.profileSuggestions.skillsToAdd.join(", ")}
                      </p>
                    </div>
                  </label>
                )}

                <div className="pt-2 border-t border-slate-200">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmProfileUpdate}
                      onChange={(e) => setConfirmProfileUpdate(e.target.checked)}
                      className="rounded text-indigo-600 focus:ring-indigo-500"
                    />
                    Saya mengonfirmasi pembaruan profil Talent Solusiku dengan data di atas.
                  </label>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowApplyModal(false)}
                disabled={applying}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleApplyToProfile}
                disabled={!confirmProfileUpdate || applying || !!applySuccessMessage}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {applying ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  "Konfirmasi & Simpan"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
