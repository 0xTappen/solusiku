"use client";

import { Children, useState, type ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import { NeuSelect } from "./ui/neu";
import { Input } from "./ui/input";
import { Button } from "./ui/button";

type FilterItem = { price: number; rating: number; skills: string; days?: number };
export function MarketplaceFilters({ items, children, mode }: { items: FilterItem[]; children: ReactNode; mode: "talents" | "services" }) {
  const [skill, setSkill] = useState("");
  const [budget, setBudget] = useState("");
  const [rating, setRating] = useState("");
  const [days, setDays] = useState("");
  const cards = Children.toArray(children);
  const matches = items.map((item, index) => ({ item, index })).filter(({ item }) => (!skill || item.skills.toLowerCase().includes(skill.toLowerCase())) && (!budget || item.price <= Number(budget)) && (!rating || item.rating >= Number(rating)) && (!days || (item.days !== undefined && item.days <= Number(days))));
  return <><section aria-label="Filter tambahan marketplace" className="neu-card mb-8 p-5"><div className="mb-4 flex items-center gap-2 text-sm font-semibold"><SlidersHorizontal className="h-4 w-4" />Sesuaikan kebutuhan Anda</div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><label htmlFor="marketplace-skill" className="text-xs font-medium text-slate-600">Keahlian<Input id="marketplace-skill" className="mt-2" placeholder="Contoh: React, desain" value={skill} onChange={e => setSkill(e.target.value)} /></label><label htmlFor="marketplace-budget" className="text-xs font-medium text-slate-600">{mode === "talents" ? "Maksimum tarif per jam (Rp)" : "Maksimum budget (Rp)"}<Input id="marketplace-budget" className="mt-2" type="number" min="0" placeholder="Tanpa batas" value={budget} onChange={e => setBudget(e.target.value)} /></label><label htmlFor="marketplace-rating" className="text-xs font-medium text-slate-600">Rating minimum<NeuSelect id="marketplace-rating" className="mt-2" value={rating} onChange={e => setRating(e.target.value)}><option value="">Semua rating</option><option value="4">4.0 ke atas</option><option value="4.5">4.5 ke atas</option></NeuSelect></label>{mode === "services" ? <label htmlFor="marketplace-days" className="text-xs font-medium text-slate-600">Estimasi pengerjaan<NeuSelect id="marketplace-days" className="mt-2" value={days} onChange={e => setDays(e.target.value)}><option value="">Semua durasi</option><option value="7">Hingga 7 hari</option><option value="14">Hingga 14 hari</option><option value="30">Hingga 30 hari</option></NeuSelect></label> : <p className="self-center text-xs text-slate-500">Durasi pengerjaan disepakati saat menyusun project bersama talent.</p>}</div><div className="mt-4 flex items-center justify-between"><p aria-live="polite" className="text-xs text-slate-500">{matches.length} hasil sesuai filter tambahan</p><Button id="reset-marketplace-filters" size="sm" variant="ghost" onClick={() => {setSkill("");setBudget("");setRating("");setDays("");}}>Reset filter</Button></div></section><div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">{matches.map(({ index }) => cards[index])}</div>{matches.length === 0 && <div className="neu-card p-10 text-center"><h2 className="text-lg font-semibold">Belum ada hasil yang sesuai</h2><p className="mt-2 text-sm text-slate-500">Kurangi filter atau coba kategori dan kata kunci lain.</p></div>}</>;
}
