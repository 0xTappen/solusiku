"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, FolderKanban, Send, MessageSquare, Wallet, Settings, Bot, Users } from "lucide-react";

export function NeuSidebar() {
  const pathname = usePathname();
  const role = pathname.includes("/admin") ? "admin" : pathname.includes("/talent") ? "talent" : "client";
  const base = `/dashboard/${role}`;
  const links = [
    { label: "Overview", href: base, icon: LayoutDashboard },
    { label: "Projects", href: role === "admin" ? "/projects" : `${base}#projects`, icon: FolderKanban },
    ...(role === "talent" ? [{ label: "Proposals", href: `${base}#proposals`, icon: Send }] : []),
    ...(role === "admin" ? [{ label: "Users", href: `${base}#users`, icon: Users }] : []),
    { label: "Messages", href: "/messages", icon: MessageSquare },
    { label: "Payments", href: `${base}#payments`, icon: Wallet },
    { label: "AI Assistant", href: "/projects/create", icon: Bot },
    { label: "Settings", href: "/profile/settings", icon: Settings },
  ];
  return <><aside className="neu-sidebar neu-card"><p className="px-4 text-xs font-semibold uppercase tracking-widest text-slate-500">Workspace</p><p className="px-4 mt-2 mb-7 text-lg font-semibold">{role === "client" ? "Bisnis UMKM" : role === "talent" ? "Talent Studio" : "Administrasi"}</p><nav aria-label="Navigasi dashboard">{links.map(({ label, href, icon: Icon }) => <Link key={label} href={href} aria-current={href === pathname ? "page" : undefined}><Icon className="h-[18px] w-[18px]" />{label}</Link>)}</nav><div className="mt-8 border-t border-slate-200 px-4 pt-5 text-xs leading-relaxed text-slate-500">Kelola pekerjaan dan kolaborasi bisnis Anda.</div></aside><nav aria-label="Navigasi dashboard seluler" className="neu-bottom-nav neu-card overflow-x-auto">{links.map(({ label, href, icon: Icon }) => <Link key={label} href={href}><Icon className="h-4 w-4" /><span>{label}</span></Link>)}</nav></>;
}
