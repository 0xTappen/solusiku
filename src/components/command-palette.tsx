"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight } from "lucide-react";
import { Modal } from "./ui/primitives";
const destinations = [
  { label: "AI Workspace", href: "/ai-assistant", keywords: "brief technology requirements" },
  { label: "Marketplace jasa IT", href: "/services", keywords: "marketplace kategori jasa" },
  { label: "Cari talent", href: "/talents", keywords: "freelancer profesional" },
  { label: "Project", href: "/projects", keywords: "pekerjaan lowongan" },
  { label: "Buat project / AI Assistant", href: "/projects/create", keywords: "brief ai" },
  { label: "Pesan", href: "/messages", keywords: "messages chat" },
  { label: "Notifikasi", href: "/notifications", keywords: "notifications" },
  { label: "Pengaturan profil", href: "/profile/settings", keywords: "settings tema" },
  ...["Web Development", "Mobile App", "UI/UX Design", "Network & Server", "Cybersecurity", "IT Support"].map(category => ({ label: category, href: `/services?category=${encodeURIComponent(category)}`, keywords: "kategori jasa" })),
];
export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [role, setRole] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {e.preventDefault();setOpen(v => !v);} };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
  useEffect(() => {if (open) {setQuery("");setActive(0);input.current?.focus();fetch("/api/auth/me").then(r => r.ok ? r.json() : null).then(data => setRole(data?.user?.role?.toLowerCase() || null)).catch(() => setRole(null));}}, [open]);
  const routes = role ? [{ label: "Dashboard", href: `/dashboard/${role}`, keywords: "overview" }, { label: "Pembayaran", href: `/dashboard/${role}#payments`, keywords: "payments earnings" }, ...destinations] : destinations;
  const results = routes.filter(item => `${item.label} ${item.keywords}`.toLowerCase().includes(query.toLowerCase()));
  function navigate(href: string) {setOpen(false);router.push(href);}
  return <><button id="open-command-palette" aria-label="Cari halaman (Control atau Command K)" className="command-trigger" onClick={() => setOpen(true)}><Search className="h-4 w-4" /><span className="hidden sm:inline">Cari halaman</span><kbd className="hidden lg:inline">Ctrl K</kbd></button><Modal open={open} onClose={() => setOpen(false)} title="Navigasi cepat"><input ref={input} id="command-query" role="combobox" aria-label="Cari halaman atau kategori" aria-expanded="true" aria-controls="command-results" aria-autocomplete="list" aria-activedescendant={results.length ? `command-result-${active}` : undefined} value={query} onChange={e => {setQuery(e.target.value);setActive(0);}} onKeyDown={e => {if(e.key === "ArrowDown") {e.preventDefault();setActive(i => Math.max(0, Math.min(i+1,results.length-1)));}if(e.key === "ArrowUp"){e.preventDefault();setActive(i => Math.max(0,i-1));}if(e.key === "Enter" && results[active]){e.preventDefault();navigate(results[active].href);}}} placeholder="Project, talent, pesan, kategori..." className="w-full px-4 py-3" /><div id="command-results" role="listbox" aria-label="Halaman" className="command-results mt-4">{results.map((item,index) => <div key={item.href} id={`command-result-${index}`} role="option" aria-selected={active === index} onMouseMove={() => setActive(index)} onClick={() => navigate(item.href)} className="command-result">{item.label}<ArrowRight className="h-4 w-4" /></div>)}{!results.length && <p role="status" className="p-5 text-sm">Tidak ada halaman yang sesuai.</p>}</div><p className="mt-4 text-xs">Gunakan tombol panah, Enter untuk membuka, dan Escape untuk menutup.</p></Modal></>;
}
