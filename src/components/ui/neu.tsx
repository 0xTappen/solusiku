"use client";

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
