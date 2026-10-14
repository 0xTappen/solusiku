"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Scale, CheckCircle2, AlertTriangle, Loader2, X } from "lucide-react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Card, CardContent } from "./ui/card";
import { Textarea } from "./ui/textarea";
import { formatDate } from "@/lib/utils";

export function AdminDisputeTable({ disputes }: { disputes: any[] }) {
  const router = useRouter();
  const [selectedDispute, setSelectedDispute] = useState<any | null>(null);
  const [resolutionStatus, setResolutionStatus] = useState("RESOLVED");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [refundAmount, setRefundAmount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleResolve = async () => {
    if (!selectedDispute) return;
    if (!resolutionNotes.trim()) {
      setError("Catatan resolusi mediasi wajib diisi");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/disputes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          disputeId: selectedDispute.id,
          resolutionStatus,
          resolutionNotes,
          refundAmount: Number(refundAmount) || 0,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyelesaikan sengketa");
      }

      setSelectedDispute(null);
      setResolutionNotes("");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Gagal memproses resolusi sengketa");
    } finally {
      setLoading(false);
    }
  };

  if (disputes.length === 0) {
    return (
      <Card className="border border-slate-200/90 bg-white p-6 text-center text-xs text-slate-400">
        Tidak ada sengketa atau dispute aktif saat ini.
      </Card>
    );
  }

  return (
    <>
      <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase text-[10px] tracking-wider">
            <tr>
              <th className="p-3.5 pl-5">Project / Kontrak</th>
              <th className="p-3.5">Pelapor (Inisiator)</th>
              <th className="p-3.5">Terlapor</th>
              <th className="p-3.5">Alasan Dispute</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 pr-5">Aksi Admin</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {disputes.map((d) => (
              <tr key={d.id} className="hover:bg-slate-50/60">
                <td className="p-3.5 pl-5 font-bold text-slate-900 max-w-xs truncate">
                  {d.contract?.project?.title || d.contractId}
                </td>
                <td className="p-3.5">
                  <span className="font-semibold text-slate-800">{d.initiator.name}</span>
                  <span className="text-[10px] text-slate-400 block">{d.initiator.role}</span>
                </td>
                <td className="p-3.5">
                  <span className="font-semibold text-slate-800">{d.respondent.name}</span>
                  <span className="text-[10px] text-slate-400 block">{d.respondent.role}</span>
                </td>
                <td className="p-3.5 text-slate-600 max-w-xs truncate">
                  <span className="font-medium text-slate-900 block">{d.reason}</span>
                  <span className="text-[11px] text-slate-400">{d.description}</span>
                </td>
                <td className="p-3.5">
                  <Badge
                    variant={d.status === "OPEN" ? "danger" : "secondary"}
                    className="text-[10px]"
                  >
                    {d.status}
                  </Badge>
                </td>
                <td className="p-3.5 pr-5">
                  {d.status === "OPEN" ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        setSelectedDispute(d);
                        setResolutionNotes("");
                      }}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-[11px] h-8 font-semibold"
                    >
                      Mediasi & Selesaikan
                    </Button>
                  ) : (
                    <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Selesai
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mediation Modal */}
      {selectedDispute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-100">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h4 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Scale className="h-5 w-5 text-blue-600" />
                <span>Keputusan Mediasi Sengketa</span>
              </h4>
              <button onClick={() => setSelectedDispute(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p><span className="text-slate-400">Project:</span> <strong>{selectedDispute.contract?.project?.title}</strong></p>
              <p><span className="text-slate-400">Pelapor:</span> {selectedDispute.initiator.name} ({selectedDispute.initiator.role})</p>
              <p><span className="text-slate-400">Masalah:</span> &ldquo;{selectedDispute.description}&rdquo;</p>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-xs">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Keputusan Mediasi Admin
                </label>
                <select
                  value={resolutionStatus}
                  onChange={(e) => setResolutionStatus(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-300 px-3 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="RESOLVED">Mediasi Damai / Pengerjaan Dilanjutkan</option>
                  <option value="REFUND_CLIENT">Pengembalian Dana Parsial / Penuh ke Klien (Refund)</option>
                  <option value="PAYOUT_TALENT">Pencairan Dana ke Talenta (Pekerjaan Valid)</option>
                  <option value="DISMISSED">Tolak Laporan (Tidak Cukup Bukti)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Catatan Resmi Mediasi *
                </label>
                <Textarea
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  rows={4}
                  placeholder="Tuliskan alasan keputusan admin dan instruksi teknis kepada kedua belah pihak..."
                  required
                />
              </div>
            </div>

            <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
              <Button variant="outline" size="sm" onClick={() => setSelectedDispute(null)}>
                Batal
              </Button>
              <Button
                onClick={handleResolve}
                disabled={loading || !resolutionNotes.trim()}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Kirim Putusan Mediasi"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
