"use client";

import * as React from "react";
import { forwardRef, useEffect, useId, useRef, type SelectHTMLAttributes, type ReactNode } from "react";
import { X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
export { Card as NeuCard } from "./card";
export { Button as NeuButton } from "./button";
export { Input as NeuInput } from "./input";
export { Badge as NeuBadge } from "./badge";

export const NeuSelect = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...props }, ref) => <select ref={ref} className={cn("neu-input w-full px-3 py-2 text-sm", className)} {...props} />);
NeuSelect.displayName = "NeuSelect";

export function NeuStatCard({ label, value, icon: Icon, description }: { label: string; value: ReactNode; icon?: LucideIcon; description?: string }) {
  return <div className="neu-card neu-stat"><div className="flex items-center justify-between gap-3"><p>{label}</p>{Icon && <Icon aria-hidden="true" className="h-5 w-5 text-blue-600" />}</div><strong>{value}</strong>{description && <p className="mt-2">{description}</p>}</div>;
}

export function NeuModal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);
  return <dialog ref={ref} aria-labelledby={titleId} onCancel={onClose} onClose={onClose} className="neu-modal neu-card m-auto backdrop:bg-slate-900/40"><div className="mb-6 flex items-center justify-between gap-4"><h2 id={titleId} className="text-xl font-semibold">{title}</h2><button type="button" aria-label="Tutup dialog" onClick={onClose} className="neu-button p-2"><X className="h-4 w-4" /></button></div>{children}</dialog>;
}

export { Textarea as NeuTextarea } from "./textarea";
export function NeuSkeleton({ className }: { className?: string }) { return <div aria-hidden="true" className={cn("neu-skeleton h-5 w-full", className)} />; }
export function NeuProgress({ value, label }: { value: number; label: string }) { const progress = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0)); return <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="neu-progress"><span style={{ width: `${progress}%` }} /></div>; }
export function NeuTable({ caption, children }: { caption: string; children: ReactNode }) { return <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={caption}><table className="neu-table"><caption className="sr-only">{caption}</caption>{children}</table></div>; }
export function NeuTooltip({ text, children }: { text: string; children: ReactNode }) { const id = useId(); return <span className="neu-tooltip" tabIndex={0} aria-describedby={id}>{children}<span id={id} role="tooltip">{text}</span></span>; }
export function NeuDropdown({ label, children }: { label: string; children: ReactNode }) { return <details className="neu-dropdown"><summary className="neu-button cursor-pointer px-4 py-3">{label}</summary><div className="neu-card absolute right-0 top-full z-30 mt-2 min-w-48 p-3">{children}</div></details>; }
export function NeuTabs({ tabs, label }: { tabs: { id: string; label: string; content: ReactNode }[]; label: string }) {
 const [selected, setSelected] = React.useState(tabs[0]?.id);
 const prefix = useId();
 return <div><div role="tablist" aria-label={label} className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-2">{tabs.map((tab, index) => <button key={tab.id} id={`${prefix}-${tab.id}`} role="tab" type="button" aria-selected={selected === tab.id} aria-controls={`${prefix}-panel-${tab.id}`} tabIndex={selected === tab.id ? 0 : -1} className="neu-tab px-4 py-3 text-sm" onClick={() => setSelected(tab.id)} onKeyDown={event => {let next = index;if(event.key === "ArrowRight") next = (index + 1) % tabs.length;else if(event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;else if(event.key === "Home") next=0;else if(event.key === "End") next=tabs.length-1;else return;event.preventDefault();setSelected(tabs[next].id);document.getElementById(`${prefix}-${tabs[next].id}`)?.focus();}}>{tab.label}</button>)}</div>{tabs.map(tab => <div key={tab.id} id={`${prefix}-panel-${tab.id}`} role="tabpanel" aria-labelledby={`${prefix}-${tab.id}`} hidden={selected !== tab.id} tabIndex={0} className="pt-5">{tab.content}</div>)}</div>;
}
