"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, MessageSquare, Menu, X, ChevronDown, LogOut } from "lucide-react";
import { CommandPalette } from "./command-palette";

type AuthUser = { name: string; role: "CLIENT" | "TALENT" | "ADMIN" };
const publicLinks = [
  ["/talents", "Find Talent"], ["/services", "IT Services"], ["/projects", "Projects"],
  ["/konsultasi", "Konsultasi AI"],
  ["/#how-it-works", "How It Works"], ["/#for-business", "For Business"], ["/#for-talent", "For Talent"],
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const account = useRef<HTMLDivElement>(null);
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
    setAccountOpen(false);
  }
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/auth/me", { signal: controller.signal }).then(r => r.ok ? r.json() : null)
      .then(data => setUser(data?.user ?? null)).catch(() => {});
    return () => controller.abort();
  }, [pathname]);
  useEffect(() => {
    function close(event: PointerEvent) { if (!account.current?.contains(event.target as Node)) setAccountOpen(false); }
    function escape(event: KeyboardEvent) { if (event.key === "Escape") { setAccountOpen(false); setMobileOpen(false); } }
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", escape); };
  }, []);
  async function logout() {
    setLogoutError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      setUser(null); setAccountOpen(false); setMobileOpen(false); router.push("/"); router.refresh();
    } catch { setLogoutError("Tidak dapat keluar. Coba lagi."); }
  }
  const dashboard = `/dashboard/${user?.role.toLowerCase() ?? "client"}`;
  const links = user ? [[dashboard, "Overview"], ["/projects", "Projects"], ["/talents", "Talent"], ["/businesses", "Businesses"], ["/konsultasi", "Konsultasi AI"], ["/ai-assistant", "AI Assistant"]] : publicLinks;
  return <header className="corporate-navbar">
    <div className="corporate-nav-inner">
      <Link href="/" aria-label="Solusiku beranda" className="corporate-brand">
        <Image
          src="/brand/solusiku-icon.png"
          alt="Solusiku"
          width={32}
          height={32}
          className="corporate-brand-logo"
          priority
        />
        <span>Solusiku</span>
      </Link>
      <nav aria-label="Navigasi utama" className="corporate-nav-links">{links.map(([href, label]) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>)}</nav>
      <div className="corporate-nav-actions"><CommandPalette />
        {user ? <>
          <Link href="/messages" aria-label="Pesan" className="nav-icon"><MessageSquare size={18} /></Link>
          <Link href="/notifications" aria-label="Notifikasi" className="nav-icon"><Bell size={18} /></Link>
          <div ref={account} className="relative account-control">
            <button id="toggle-account-menu" aria-expanded={accountOpen} aria-controls="account-navigation" onClick={() => setAccountOpen(!accountOpen)} className="account-trigger"><span>{user.name.charAt(0)}</span><span className="account-name">{user.name}</span><ChevronDown size={16} /></button>
            {accountOpen && <nav id="account-navigation" aria-label="Akun" className="account-popover"><p>{user.name}</p><Link href={dashboard}>Dashboard</Link><Link href="/profile/settings">Pengaturan profil</Link><button onClick={logout}><LogOut size={16} />Keluar</button>{logoutError && <p role="alert">{logoutError}</p>}</nav>}
          </div>
        </> : <Link href="/login" className="nav-sign-in">Sign In</Link>}
        {(!user || user.role === "CLIENT") && <Link href="/projects/create" className="nav-primary">Post a Project</Link>}
        <button id="toggle-mobile-navigation" className="nav-mobile-toggle" aria-label="Navigasi" aria-expanded={mobileOpen} aria-controls="mobile-navigation" onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X size={20} /> : <Menu size={20} />}</button>
      </div>
    </div>
    {mobileOpen && <nav id="mobile-navigation" className="mobile-navigation" aria-label="Navigasi seluler">{links.map(([href,label]) => <Link key={href} href={href} onClick={() => setMobileOpen(false)}>{label}</Link>)}{user ? <><Link href="/messages">Pesan</Link><Link href="/notifications">Notifikasi</Link><Link href="/profile/settings">Pengaturan</Link><button onClick={logout}>Keluar</button>{logoutError && <p role="alert">{logoutError}</p>}</> : <><Link href="/login">Sign In</Link><Link href="/register">Create Account</Link></>}</nav>}
  </header>;
}
