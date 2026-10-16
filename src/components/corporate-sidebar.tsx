"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, FolderKanban, Send, MessageSquare, Wallet, Settings, Bot, Users, Sparkles, Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { Modal } from "./ui/primitives";

export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/auth/me", { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => setRole(data?.user?.role?.toLowerCase() ?? null))
      .catch(() => {});
    return () => controller.abort();
  }, [pathname]);
  const base = `/dashboard/${role}`;
  const links = role === "admin" ? [
    {label:"Overview",href:base,icon:LayoutDashboard},
    ...[["Users","users"],["Businesses","businesses"],["Talents","talents"],["Projects","projects"],["Proposals","proposals"],["Transactions","transactions"],["Payments","payments"],["Verification","verification"],["Disputes","disputes"],["AI Usage","ai-usage"],["CV Reviews","cv-reviews"],["Categories","categories"],["Audit Logs","audit-logs"]].map(([label,section])=>({label,href:`${base}/${section}`,icon:FolderKanban})),
    {label:"Settings",href:"/profile/settings",icon:Settings},
  ] : [
    { label: "Overview", href: base, icon: LayoutDashboard },
    { label: role === "talent" ? "Active Work" : "My Projects", href: `${base}#projects`, icon: FolderKanban },
    ...(role === "talent" ? [{label:"Find Projects", href:"/projects", icon:FolderKanban}] : role === "client" ? [{label:"Find Talent",href:"/talents",icon:Users}] : []),
    ...(role === "talent" ? [{ label: "Proposals", href: `${base}#proposals`, icon: Send }] : []),
    ...(role === "talent" ? [{ label: "AI CV Review", href: "/talent/ai/cv-review", icon: Sparkles }] : []),
    { label: "Messages", href: "/messages", icon: MessageSquare },
    { label: role === "talent" ? "Earnings" : "Payments", href: `${base}#payments`, icon: Wallet },
    { label: "AI Assistant", href: "/ai-assistant", icon: Bot },
    { label: "Settings", href: "/profile/settings", icon: Settings },
  ];
  if (!role) return <aside className="corporate-sidebar" aria-label="Memuat navigasi" />;
  const navigation = <nav aria-label="Navigasi dashboard" className="workspace-links">{links.map(({ label, href, icon: Icon }) => <Link key={label} href={href} onClick={() => setOpen(false)} aria-current={href === pathname ? "page" : undefined}><Icon aria-hidden="true" className="h-[18px] w-[18px]" />{label}</Link>)}</nav>;
  return <>
    <aside className="corporate-sidebar corporate-card"><p className="px-4 text-xs font-semibold uppercase tracking-widest text-slate-500">Workspace</p><p className="px-4 mt-2 mb-7 text-lg font-semibold">{role === "client" ? "Bisnis UMKM" : role === "talent" ? "Talent Studio" : "Administrasi"}</p>{navigation}<div className="mt-8 border-t border-slate-200 px-4 pt-5 text-xs leading-relaxed text-slate-500">Kelola pekerjaan dan kolaborasi bisnis Anda.</div></aside>
    <div className="workspace-mobile-bar"><Link href={base}>Overview</Link><Link href="/messages">Pesan</Link><button id="workspace-menu-toggle" type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={18} />Menu workspace</button></div>
    <Modal open={open} onClose={() => setOpen(false)} title="Menu workspace">{navigation}</Modal>
  </>;
}
