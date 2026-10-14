"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { formatIDR, formatDate } from "@/lib/utils";
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  RotateCcw,
  DollarSign,
  Loader2,
  AlertCircle,
  FileCheck,
  Send,
  X,
} from "lucide-react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Card, CardContent } from "./ui/card";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

interface MilestoneItem {
  id: string;
  order: number;
  title: string;
  description: string;
  amount: number;
  status: string; // PENDING, FUNDED, SUBMITTED, REVISION_REQUESTED, APPROVED
  submissionNotes?: string | null;
  submissionUrl?: string | null;
  revisionNotes?: string | null;
  approvedAt?: string | Date | null;
}

interface ContractData {
  id: string;
  totalAmount: number;
  platformFee: number;
  talentEarnings: number;
  status: string;
  milestones: MilestoneItem[];
}

export function ProjectMilestonesTracker({
  contract,
  projectId,
  isClient,
  isTalent,
  currentUserId,
}: {
  contract: ContractData;
  projectId: string;
  isClient: boolean;
  isTalent: boolean;
  currentUserId: string;
}) {
  const router = useRouter();
  const [loadingMilestoneId, setLoadingMilestoneId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  // Modal States
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [activeMilestoneId, setActiveMilestoneId] = useState<string | null>(null);
  const [submissionNotes, setSubmissionNotes] = useState("");
  const [submissionUrl, setSubmissionUrl] = useState("");

  const [revisionModalOpen, setRevisionModalOpen] = useState(false);
  const [revisionNotes, setRevisionNotes] = useState("");

  const approvedCount = contract.milestones.filter((m) => m.status === "APPROVED").length;
  const progressPercent = Math.round((approvedCount / contract.milestones.length) * 100);

  // 1. Client initiates escrow payment
  const handlePayMilestone = async (milestoneId: string) => {
    setLoadingMilestoneId(milestoneId);
    setActionError("");
    try {
      const res = await fetch("/api/milestones/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ milestoneId, gateway: "SIMULATOR" }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memulai pembayaran milestone");
      }
      if (data.payment?.paymentUrl) {
        router.push(data.payment.paymentUrl);
      }
    } catch (err: any) {
      setActionError(err.message || "Gagal memproses pembayaran");
      setLoadingMilestoneId(null);
    }
  };

  // 2. Client approves milestone
  const handleApproveMilestone = async (milestoneId: string) => {
    if (!confirm("Konfirmasi persetujuan milestone? Dana akan dicairkan ke saldo talenta.")) {
      return;
    }
    setLoadingMilestoneId(milestoneId);
    setActionError("");
    try {
      const res = await fetch("/api/milestones/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ milestoneId, action: "APPROVE" }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyetujui milestone");
      }
      router.refresh();
    } catch (err: any) {
      setActionError(err.message || "Gagal memproses approval");
    } finally {
      setLoadingMilestoneId(null);
    }
  };

  // 3. Client requests revision
  const handleRequestRevisionSubmit = async () => {
    if (!activeMilestoneId) return;
    setLoadingMilestoneId(activeMilestoneId);
    setActionError("");
    try {
      const res = await fetch("/api/milestones/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          milestoneId: activeMilestoneId,
          action: "REQUEST_REVISION",
          revisionNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal meminta revisi");
      }
      setRevisionModalOpen(false);
      setRevisionNotes("");
      router.refresh();
    } catch (err: any) {
      setActionError(err.message || "Gagal meminta revisi");
    } finally {
      setLoadingMilestoneId(null);
    }
  };

  // 4. Talent submits deliverable
  const handleDeliverableSubmit = async () => {
    if (!activeMilestoneId) return;
    setLoadingMilestoneId(activeMilestoneId);
    setActionError("");
    try {
      const res = await fetch("/api/milestones/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          milestoneId: activeMilestoneId,
          submissionNotes,
          submissionUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyerahkan deliverable");
      }
      setSubmitModalOpen(false);
      setSubmissionNotes("");
      setSubmissionUrl("");
      router.refresh();
    } catch (err: any) {
      setActionError(err.message || "Gagal menyerahkan deliverable");
    } finally {
      setLoadingMilestoneId(null);
    }
  };

  const getMilestoneStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="outline" className="text-amber-800 bg-amber-50 border-amber-200">Belum Didanai Klien</Badge>;
      case "FUNDED":
        return <Badge variant="secondary" className="text-emerald-800 bg-emerald-100 border-emerald-200">Dana Diamankan di Escrow</Badge>;
      case "SUBMITTED":
        return <Badge variant="default" className="text-blue-800 bg-blue-100 border-blue-200">Menunggu Review Klien</Badge>;
      case "REVISION_REQUESTED":
        return <Badge variant="danger" className="text-rose-800 bg-rose-100 border-rose-200">Permintaan Revisi</Badge>;
      case "APPROVED":
        return <Badge variant="accent" className="text-emerald-900 bg-emerald-200 border-emerald-300 font-bold">Disetujui & Cair</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Progress Bar Header */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
        <div className="flex items-center justify-between text-xs font-semibold mb-2">
          <span className="text-slate-600">
            Progress Project: {approvedCount} dari {contract.milestones.length} Milestone Selesai
          </span>
          <span className="text-emerald-600 font-bold">{progressPercent}%</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 rounded-full transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Milestones Cards */}
      <div className="space-y-3">
        {contract.milestones.map((m) => {
          const isLoading = loadingMilestoneId === m.id;

          return (
            <Card
              key={m.id}
              className={`border transition-all ${
                m.status === "APPROVED"
                  ? "border-emerald-200 bg-emerald-50/20"
                  : m.status === "SUBMITTED"
                  ? "border-blue-300 bg-blue-50/20"
                  : "border-slate-200/90 bg-white"
              }`}
            >
              <CardContent className="p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-xl font-bold text-xs ${
                        m.status === "APPROVED"
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {m.status === "APPROVED" ? <CheckCircle2 className="h-4 w-4" /> : m.order}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{m.title}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">{m.description}</p>
                    </div>
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <span className="text-base font-black text-slate-900 block">
                      {formatIDR(m.amount)}
                    </span>
                    <div className="mt-1">{getMilestoneStatusBadge(m.status)}</div>
                  </div>
                </div>

                {/* Submissions Details (if submitted or approved) */}
                {m.submissionNotes && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-700">Catatan Penyerahan Talenta:</span>
                      {m.submissionUrl && (
                        <a
                          href={m.submissionUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 hover:underline flex items-center gap-1 font-semibold"
                        >
                          <span>Buka Preview Hasil</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <p className="text-slate-600 italic whitespace-pre-line">&ldquo;{m.submissionNotes}&rdquo;</p>
                  </div>
                )}

                {/* Revision Notes (if requested) */}
                {m.status === "REVISION_REQUESTED" && m.revisionNotes && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs space-y-1">
                    <span className="font-bold text-rose-800">Catatan Revisi Klien:</span>
                    <p className="text-rose-700 whitespace-pre-line">&ldquo;{m.revisionNotes}&rdquo;</p>
                  </div>
                )}

                {/* Action Controls */}
                <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
                  {/* CLIENT ACTIONS */}
                  {isClient && (
                    <>
                      {m.status === "PENDING" && (
                        <Button
                          onClick={() => handlePayMilestone(m.id)}
                          disabled={isLoading}
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
                        >
                          {isLoading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <ShieldCheck className="h-3.5 w-3.5" />
                          )}
                          <span>Bayar & Amankan Dana di Escrow ({formatIDR(m.amount)})</span>
                        </Button>
                      )}

                      {m.status === "SUBMITTED" && (
                        <>
                          <Button
                            onClick={() => {
                              setActiveMilestoneId(m.id);
                              setRevisionModalOpen(true);
                            }}
                            variant="outline"
                            size="sm"
                            className="text-xs text-slate-700 border-slate-300 flex items-center gap-1"
                          >
                            <RotateCcw className="h-3.5 w-3.5 text-rose-500" />
                            <span>Minta Revisi</span>
                          </Button>

                          <Button
                            onClick={() => handleApproveMilestone(m.id)}
                            disabled={isLoading}
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-emerald-500/20"
                          >
                            {isLoading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            <span>Setujui & Cairkan Dana ke Talenta</span>
                          </Button>
                        </>
                      )}
                    </>
                  )}

                  {/* TALENT ACTIONS */}
                  {isTalent && (
                    <>
                      {(m.status === "FUNDED" || m.status === "REVISION_REQUESTED") && (
                        <Button
                          onClick={() => {
                            setActiveMilestoneId(m.id);
                            setSubmitModalOpen(true);
                          }}
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>Serahkan Hasil Pekerjaan</span>
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* MODAL 1: TALENT SUBMIT DELIVERABLE */}
      {submitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h4 className="font-bold text-slate-900 text-base">Serahkan Hasil Milestone</h4>
              <button onClick={() => setSubmitModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Catatan Penyerahan Pekerjaan *
                </label>
                <Textarea
                  value={submissionNotes}
                  onChange={(e) => setSubmissionNotes(e.target.value)}
                  placeholder="Jelaskan fitur yang telah selesai, kredensial demo (jika ada), dan petunjuk pengujian..."
                  rows={4}
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Link Preview / Repository / Dokumen (Opsional)
                </label>
                <Input
                  value={submissionUrl}
                  onChange={(e) => setSubmissionUrl(e.target.value)}
                  placeholder="https://preview-aplikasi.vercel.app atau link Google Drive"
                />
              </div>
            </div>

            <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
              <Button variant="outline" size="sm" onClick={() => setSubmitModalOpen(false)}>
                Batal
              </Button>
              <Button
                onClick={handleDeliverableSubmit}
                disabled={loadingMilestoneId !== null || !submissionNotes.trim()}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
              >
                {loadingMilestoneId ? <Loader2 className="h-4 w-4 animate-spin" /> : "Kirim ke Klien"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: CLIENT REQUEST REVISION */}
      {revisionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h4 className="font-bold text-slate-900 text-base text-rose-600">Minta Revisi Milestone</h4>
              <button onClick={() => setRevisionModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Detail Hal Yang Perlu Diperbaiki *
                </label>
                <Textarea
                  value={revisionNotes}
                  onChange={(e) => setRevisionNotes(e.target.value)}
                  placeholder="Tuliskan dengan jelas poin-poin yang belum sesuai dengan spesifikasi awal..."
                  rows={4}
                  required
                />
              </div>
            </div>

            <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
              <Button variant="outline" size="sm" onClick={() => setRevisionModalOpen(false)}>
                Batal
              </Button>
              <Button
                onClick={handleRequestRevisionSubmit}
                disabled={loadingMilestoneId !== null || !revisionNotes.trim()}
                size="sm"
                className="bg-rose-600 hover:bg-rose-700 text-white font-semibold"
              >
                {loadingMilestoneId ? <Loader2 className="h-4 w-4 animate-spin" /> : "Kirim Permintaan Revisi"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
