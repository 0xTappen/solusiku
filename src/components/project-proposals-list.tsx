"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { formatIDR } from "@/lib/utils";
import { Star, Clock, ShieldCheck, Loader2, Sparkles, UserCheck } from "lucide-react";
import { Modal } from "./ui/primitives";
import styles from "./proposal-confirmation.module.css";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Card, CardContent } from "./ui/card";

interface ProposalItem {
  id: string;
  proposedBudget: number;
  proposedDuration: string;
  coverLetter: string;
  aiAssisted: boolean;
  status: string;
  createdAt: string | Date;
  talent: {
    id: string;
    name: string;
    avatarUrl?: string | null;
    city?: string | null;
    talentProfile?: {
      title: string;
      rating: number;
      reviewCount: number;
      skills: Array<{ skill: { name: string } }>;
    } | null;
  };
}

export function ProjectProposalsList({
  proposals,
  projectId,
}: {
  proposals: ProposalItem[];
  projectId: string;
}) {
  const router = useRouter();
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<ProposalItem | null>(null);
  const submitting = useRef(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const handleAcceptProposal = async (proposalId: string) => {
    if (submitting.current) return;
    submitting.current = true;

    setAcceptingId(proposalId);
    setError("");

    try {
      const res = await fetch("/api/proposals", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposalId }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyetujui proposal");
      }

      setSelected(null);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan saat menyetujui proposal");
    } finally {
      submitting.current = false;
      setAcceptingId(null);
    }
  };

  if (proposals.length === 0) {
    return (
      <div className="p-8 rounded-2xl border border-slate-200 bg-white text-center">
        <p className="text-sm text-slate-500 font-medium">Belum ada proposal yang masuk.</p>
        <p className="text-xs text-slate-400 mt-1">
          Project Anda sedang ditampilkan ke ribuan talenta IT di Solusiku.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4"><section className="corporate-card p-5"><h3 className="font-semibold">Bandingkan proposal</h3><p className="text-xs text-slate-500 mt-2">Pilih hingga tiga proposal. Perbandingan tidak mengubah status penawaran.</p><div className="flex flex-wrap gap-4 my-4">{proposals.map(p=><label key={p.id} className="text-sm flex items-center gap-2"><input type="checkbox" checked={compareIds.includes(p.id)} disabled={!compareIds.includes(p.id)&&compareIds.length>=3} onChange={()=>setCompareIds(ids=>ids.includes(p.id)?ids.filter(id=>id!==p.id):[...ids,p.id])} />{p.talent.name}</label>)}</div>{compareIds.length>0&&<div className="grid md:grid-cols-3 gap-4">{proposals.filter(p=>compareIds.includes(p.id)).map(p=><article key={p.id} className="border border-slate-200 rounded-lg p-4"><h4 className="font-semibold">{p.talent.name}</h4><dl className="text-sm space-y-3 mt-4"><div><dt className="text-xs text-slate-500">Penawaran</dt><dd>{formatIDR(p.proposedBudget)}</dd></div><div><dt className="text-xs text-slate-500">Durasi</dt><dd>{p.proposedDuration}</dd></div><div><dt className="text-xs text-slate-500">Rating</dt><dd>{p.talent.talentProfile?.rating ?? 'Belum tersedia'}</dd></div><div><dt className="text-xs text-slate-500">Keahlian</dt><dd>{p.talent.talentProfile?.skills.map(s=>s.skill.name).join(', ')||'Belum tersedia'}</dd></div></dl><details className="mt-4"><summary className="text-sm cursor-pointer">Pendekatan & pengantar</summary><p className="text-xs whitespace-pre-line mt-3">{p.coverLetter}</p></details></article>)}</div>}</section>
      {error && !selected && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {error}
        </div>
      )}

      {proposals.map((prop) => {
        const talent = prop.talent;
        const profile = talent.talentProfile;
        const isAccepting = acceptingId === prop.id;

        return (
          <Card key={prop.id} className="border border-slate-200/90 bg-white hover:border-blue-300 transition-all">
            <CardContent className="p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                    {talent.avatarUrl ? (
                      <img src={talent.avatarUrl} alt={talent.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center bg-blue-600 text-white font-bold text-sm">
                        {talent.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <Link href={`/talents/${talent.id}`} className="font-bold text-slate-900 text-sm hover:text-blue-600 transition-colors">
                        {talent.name}
                      </Link>
                      {prop.aiAssisted && (
                        <Badge variant="outline" className="text-xs text-indigo-700 border-indigo-200 bg-indigo-50 flex items-center gap-1">
                          <Sparkles className="h-2.5 w-2.5" /> AI Assisted
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-blue-600 font-medium">{profile?.title || "IT Specialist"}</p>
                    <div className="flex items-center gap-1 mt-0.5 text-xs">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      <span className="font-bold text-slate-800">{profile?.rating ? profile.rating.toFixed(1) : "5.0"}</span>
                      <span className="text-slate-400">({profile?.reviewCount || 0} ulasan)</span>
                    </div>
                  </div>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <span className="text-xs text-slate-400 uppercase font-semibold block">Penawaran Biaya:</span>
                  <span className="text-lg font-semibold text-blue-600">{formatIDR(prop.proposedBudget)}</span>
                  <span className="text-xs text-slate-500 block flex items-center sm:justify-end gap-1 mt-0.5">
                    <Clock className="h-3 w-3" /> Durasi: {prop.proposedDuration}
                  </span>
                </div>
              </div>

              {/* Cover Letter */}
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                  Surat Penawaran / Cover Letter:
                </span>
                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50/70 p-3.5 rounded-xl border border-slate-100">
                  {prop.coverLetter}
                </p>
              </div>

              {/* Skills */}
              {profile?.skills && profile.skills.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {profile.skills.map((s, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs">
                      {s.skill.name}
                    </span>
                  ))}
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2">
                <Link href={`/messages?recipientId=${talent.id}&projectId=${projectId}`}>
                  <Button variant="outline" size="sm" className="text-xs">
                    Kirim Pesan
                  </Button>
                </Link>

                <Button
                  id={`select-proposal-${prop.id}`}
                  onClick={() => { setError(""); setSelected(prop); }}
                  disabled={acceptingId !== null}
                  size="sm"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1.5"
                >
                  {isAccepting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Membuat Kontrak...</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>Pilih Talenta Ini & Buat Kontrak</span>
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
      <Modal open={selected !== null} onClose={() => { if (!submitting.current) { setSelected(null); setError(""); } }} title="Mulai kerja sama?">
        {selected && <div className={styles.summary}>
          <p className={styles.intro}>Periksa kembali penawaran sebelum memilih talenta dan membuat kontrak proyek.</p>
          <div className={styles.talent}><span className={styles.avatar}>{selected.talent.name.charAt(0)}</span><div><strong>{selected.talent.name}</strong><p>{selected.talent.talentProfile?.title || "IT Specialist"}</p></div></div>
          <dl className={styles.details}><div><dt>Nilai penawaran</dt><dd>{formatIDR(selected.proposedBudget)}</dd></div><div><dt>Estimasi pengerjaan</dt><dd>{selected.proposedDuration}</dd></div></dl>
          <p className={styles.note}><ShieldCheck size={16} />Kontrak akan dibuat berdasarkan proposal ini. Pembayaran milestone dilakukan secara terpisah; tidak ada pembayaran pada langkah ini.</p>
          {error && <p role="alert" className={styles.error}>{error}</p>}
          <div className={styles.actions}>
            <button id="cancel-proposal-accept" type="button" className={styles.cancel} disabled={acceptingId !== null} onClick={() => { setSelected(null); setError(""); }}>Batal</button>
            <button id="confirm-proposal-accept" type="button" className={styles.confirm} disabled={acceptingId !== null} onClick={() => handleAcceptProposal(selected.id)}>{acceptingId ? <Loader2 size={16} className="animate-spin" /> : <UserCheck size={16} />}{acceptingId ? "Membuat kontrak..." : "Ya, buat kontrak"}</button>
          </div>
        </div>}
      </Modal>    </div>
  );
}
