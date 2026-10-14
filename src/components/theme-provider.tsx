"use client";
import { ThemeProvider, useTheme } from "next-themes";
import { useEffect, useState, type ReactNode } from "react";
import { Monitor } from "lucide-react";

export function AppThemeProvider({ children }: { children: ReactNode }) {
  return <ThemeProvider attribute="data-theme" defaultTheme="system" enableSystem storageKey="solusiku-theme" disableTransitionOnChange>{children}</ThemeProvider>;
}
export function ThemeToggle({ id = "theme-preference", compact = false }: { id?: string; compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return <label htmlFor={id} className="theme-control"><Monitor aria-hidden="true" className="h-4 w-4 shrink-0" /><span className={compact ? "sr-only" : "text-sm"}>Tampilan</span><select id={id} aria-label="Preferensi tema" value={mounted ? theme : "system"} disabled={!mounted} onChange={e => setTheme(e.target.value)} className="text-xs px-2"><option value="light">Terang</option><option value="dark">Gelap</option><option value="system">Sistem</option></select></label>;
}
