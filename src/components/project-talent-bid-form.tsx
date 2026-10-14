"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Loader2, Send, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { formatIDR } from "@/lib/utils";

export function ProjectTalentBidForm({
  project,
  currentUserId,
}: {
  project: {
    id: string;
    title: string;
    budgetMin: number;
    budgetMax: number;
    estimatedDuration: string;
  };
  currentUserId: string;
}) {
  const router = useRouter();

  const [proposedBudget, setProposedBudget] = useState(
    Math.round((project.budgetMin + project.budgetMax) / 2)
  );
  const [proposedDuration, setProposedDuration] = useState(project.estimatedDuration || "14 Hari");
  const [coverLetter, setCoverLetter] = useState("");
  const [milestonesPlanJson, setMilestonesPlanJson] = useState("");

  const [aiLoading, setAiLoading] = useState(false);
  const [aiAssisted, setAiAssisted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // AI Proposal Assistant
  const handleAIAssist = async () => {
    setAiLoading(true);
    setError("");
    try {
      const res = await fetch("/api/ai/proposal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: project.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menghasilkan proposal dengan AI");
      }

      if (data.proposal) {
        setCoverLetter(data.proposal.coverLetter);
        setProposedBudget(data.proposal.proposedBudget || proposedBudget);
        setProposedDuration(data.proposal.proposedDuration || proposedDuration);
        if (data.proposal.milestonesPlan) {
          setMilestonesPlanJson(JSON.stringify(data.proposal.milestonesPlan));
        }
        setAiAssisted(true);
      }
    } catch (err: any) {
      setError(err.message || "Gagal menghubungkan ke AI");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coverLetter || coverLetter.trim().length < 30) {
      setError("Cover letter minimal 30 karakter agar dapat meyakinkan klien.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: project.id,
          coverLetter,
          proposedBudget: Number(proposedBudget),
          proposedDuration,
          aiAssisted,
          milestonesPlan: milestonesPlanJson || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengirimkan proposal");
      }

      router.refresh();
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan saat mengirim proposal");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="border border-slate-200/90 bg-white shadow-sm">
      <CardContent className="p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h4 className="font-bold text-slate-900 text-base">Ajukan Penawaran untuk Project Ini</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Jelaskan pendekatan teknis dan pengalaman Anda yang relevan dengan kebutuhan UMKM ini.
            </p>
          </div>

          <Button
            type="button"
            onClick={handleAIAssist}
            disabled={aiLoading}
            variant="outline"
            size="sm"
            className="border-indigo-200 bg-indigo-50/80 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold flex items-center gap-1.5 shrink-0"
          >
            {aiLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
            )}
            <span>Bantu Susun Proposal dengan AI</span>
          </Button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {aiAssisted && (
          <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
            <span>Draf proposal berhasil disusun oleh AI. Anda bebas menyesuaikan teks dan nominal di bawah sebelum mengirimkannya!</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Nominal Penawaran Anda (Rp) *
              </label>
              <Input
                type="number"
                step={50000}
                value={proposedBudget}
                onChange={(e) => setProposedBudget(Number(e.target.value))}
                required
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                {formatIDR(proposedBudget)}
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Estimasi Durasi Pengerjaan *
              </label>
              <Input
                value={proposedDuration}
                onChange={(e) => setProposedDuration(e.target.value)}
                placeholder="Contoh: 14 Hari"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-800 block mb-1">
              Surat Penawaran / Cover Letter *
            </label>
            <Textarea
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              rows={8}
              placeholder="Ceritakan mengapa Anda talenta yang tepat, solusi teknis yang akan Anda bangun, dan jaminan kualitas pekerjaan Anda..."
              required
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Hindari membagikan kontak pribadi atau rekening langsung. Semua transaksi wajib melalui sistem escrow Solusiku.
            </p>
          </div>

          <div className="pt-3 flex justify-end">
            <Button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-11 px-8 shadow-md shadow-blue-500/20 flex items-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Mengirimkan Proposal...</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Kirim Penawaran Sekarang</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
