"use client";

import * as React from "react";
import { forwardRef, useEffect, useId, useRef, type SelectHTMLAttributes, type ReactNode } from "react";
import { X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
export { Card as Card } from "./card";
export { Button as Button } from "./button";
export { Input as Input } from "./input";
export { Badge as Badge } from "./badge";

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...props }, ref) => <select ref={ref} className={cn("corporate-input w-full px-3 py-2 text-sm", className)} {...props} />);
Select.displayName = "Select";

export function MetricCard({ label, value, icon: Icon, description }: { label: string; value: ReactNode; icon?: LucideIcon; description?: string }) {
  return <div className="corporate-card corporate-stat"><div className="flex items-center justify-between gap-3"><p>{label}</p>{Icon && <Icon aria-hidden="true" className="h-5 w-5 text-blue-600" />}</div><strong>{value}</strong>{description && <p className="mt-2">{description}</p>}</div>;
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      if (trigger?.isConnected) trigger.focus();
    };
  }, [open]);
  return <dialog ref={ref} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
  }} className="corporate-modal corporate-card m-auto backdrop:bg-slate-900/40">
    <div className="modal-heading"><h2 id={titleId} className="text-xl font-semibold">{title}</h2><button id={`${titleId}-close`} type="button" aria-label="Tutup dialog" onClick={onClose} className="corporate-button modal-close"><X className="h-5 w-5" /></button></div>
    <div className="modal-content">{children}</div>
  </dialog>;
}

export { Textarea as Textarea } from "./textarea";
export function Skeleton({ className }: { className?: string }) { return <div aria-hidden="true" className={cn("corporate-skeleton h-5 w-full", className)} />; }
export function Progress({ value, label }: { value: number; label: string }) { const progress = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0)); return <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="corporate-progress"><span style={{ width: `${progress}%` }} /></div>; }
export function DataTable({ caption, children }: { caption: string; children: ReactNode }) { return <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={caption}><table className="corporate-table"><caption className="sr-only">{caption}</caption>{children}</table></div>; }
export function Tooltip({ text, children }: { text: string; children: ReactNode }) { const id = useId(); return <span className="corporate-tooltip" tabIndex={0} aria-describedby={id}>{children}<span id={id} role="tooltip">{text}</span></span>; }
export function Dropdown({ label, children }: { label: string; children: ReactNode }) { return <details className="corporate-dropdown"><summary className="corporate-button cursor-pointer px-4 py-3">{label}</summary><div className="corporate-card absolute right-0 top-full z-30 mt-2 min-w-48 p-3">{children}</div></details>; }
export function Tabs({ tabs, label }: { tabs: { id: string; label: string; content: ReactNode }[]; label: string }) {
 const [selected, setSelected] = React.useState(tabs[0]?.id);
 const prefix = useId();
 return <div><div role="tablist" aria-label={label} className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-2">{tabs.map((tab, index) => <button key={tab.id} id={`${prefix}-${tab.id}`} role="tab" type="button" aria-selected={selected === tab.id} aria-controls={`${prefix}-panel-${tab.id}`} tabIndex={selected === tab.id ? 0 : -1} className="corporate-tab px-4 py-3 text-sm" onClick={() => setSelected(tab.id)} onKeyDown={event => {let next = index;if(event.key === "ArrowRight") next = (index + 1) % tabs.length;else if(event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;else if(event.key === "Home") next=0;else if(event.key === "End") next=tabs.length-1;else return;event.preventDefault();setSelected(tabs[next].id);document.getElementById(`${prefix}-${tabs[next].id}`)?.focus();}}>{tab.label}</button>)}</div>{tabs.map(tab => <div key={tab.id} id={`${prefix}-panel-${tab.id}`} role="tabpanel" aria-labelledby={`${prefix}-${tab.id}`} hidden={selected !== tab.id} tabIndex={0} className="pt-5">{tab.content}</div>)}</div>;
}
