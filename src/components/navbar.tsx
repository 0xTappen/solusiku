"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Sparkles,
  Search,
  Briefcase,
  Users,
  Layers,
  Bell,
  MessageSquare,
  ShieldCheck,
  Menu,
  X,
  LogOut,
  User as UserIcon,
  ChevronDown,
} from "lucide-react";
import { Button } from "./ui/button";
import { ThemeToggle } from "./theme-provider";
import { CommandPalette } from "./command-palette";
import { Badge } from "./ui/badge";

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "CLIENT" | "TALENT" | "ADMIN";
  avatarUrl?: string | null;
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(2);

  useEffect(() => {
    // Fetch current user from API
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
        } else {
          setUser(null);
        }
      })
      .catch(() => setUser(null));
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setDropdownOpen(false);
    router.push("/");
    router.refresh();
  };

  const switchDemoRole = async (email: string) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: "solusiku123" }),
      });
      if (res.ok) {
        setDropdownOpen(false);
        router.refresh();
        window.location.reload();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const navLinks = [
    { href: "/projects", label: "Project", icon: Briefcase },
    { href: "/talents", label: "Cari Talent", icon: Users },
    { href: "/services", label: "Marketplace", icon: Layers },
    { href: "/#tentang-kami", label: "Tentang Kami", icon: ShieldCheck },
  ];

  return (
    <header className="neu-navbar">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-emerald-500 shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <span className="text-xl font-black tracking-wider text-white">S</span>
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-extrabold tracking-tight text-slate-900 group-hover:text-blue-600 transition-colors">
                Solusiku<span className="text-emerald-500">.</span>
              </span>
              <span className="text-xs font-medium text-slate-500 tracking-wide uppercase">
                Marketplace IT UMKM
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden xl:flex items-center gap-1 pl-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "text-blue-600 bg-blue-50/80 font-semibold"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="ml-auto flex items-center gap-2"><CommandPalette /><ThemeToggle compact /></div>
        {/* Action Controls & User Account */}
        <div className="hidden xl:flex items-center gap-3">
          {/* AI Project Brief Generator Button */}
          <Link href="/projects/create">
            <Button
              size="sm"
              className="bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700 text-white shadow-sm flex items-center gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300 animate-pulse" />
              <span>Buat Project + AI</span>
            </Button>
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              {/* Messages Shortcut */}
              <Link href="/messages" title="Pesan Real-time">
                <Button aria-label="Buka pesan" variant="ghost" size="icon" className="relative text-slate-600">
                  <MessageSquare className="h-5 w-5" />
                </Button>
              </Link>

              {/* Notifications */}
              <Link href="/notifications" title="Notifikasi">
                <Button variant="ghost" size="icon" className="relative text-slate-600">
                  <Bell className="h-5 w-5" />
                  {unreadNotifications > 0 && (
                    <span className="absolute top-2 right-2 flex h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white animate-ping" />
                  )}
                </Button>
              </Link>

              {/* Profile Dropdown */}
              <div className="relative">
                <button
                  id="toggle-account-menu" aria-label="Menu akun" aria-expanded={dropdownOpen} onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2.5 rounded-full p-1.5 hover:bg-slate-100 transition-colors border border-slate-200"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-white font-bold text-xs">
                    {user.name.charAt(0)}
                  </div>
                  <div className="hidden lg:flex flex-col text-left">
                    <span className="text-xs font-semibold text-slate-900 line-clamp-1">{user.name}</span>
                    <span className="text-xs text-emerald-600 font-bold uppercase">{user.role}</span>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white p-2 shadow-xl border border-slate-200 text-sm z-50 animate-in fade-in zoom-in-95 duration-100">
                    <div className="p-3 border-b border-slate-100">
                      <p className="font-semibold text-slate-900">{user.name}</p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                      <Badge
                        variant={user.role === "CLIENT" ? "default" : user.role === "TALENT" ? "secondary" : "dark"}
                        className="mt-2 text-xs"
                      >
                        {user.role === "CLIENT" ? "UMKM / Klien" : user.role === "TALENT" ? "Talenta IT" : "Admin Solusiku"}
                      </Badge>
                    </div>

                    <div className="py-1">
                      {user.role === "CLIENT" && (
                        <Link
                          href="/dashboard/client"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Briefcase className="h-4 w-4" />
                          <span>Dashboard UMKM</span>
                        </Link>
                      )}
                      {user.role === "TALENT" && (
                        <Link
                          href="/dashboard/talent"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 hover:bg-emerald-50 hover:text-emerald-600"
                        >
                          <Briefcase className="h-4 w-4" />
                          <span>Dashboard Talenta</span>
                        </Link>
                      )}
                      {user.role === "ADMIN" && (
                        <Link
                          href="/dashboard/admin"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <ShieldCheck className="h-4 w-4" />
                          <span>Admin Control Panel</span>
                        </Link>
                      )}

                      <Link
                        href="/profile/settings"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100"
                      >
                        <UserIcon className="h-4 w-4" />
                        <span>Pengaturan Profil</span>
                      </Link>
                    </div>

                    {/* Quick Demo Switcher */}
                    <div className="pt-2 border-t border-slate-100 text-xs">
                      <p className="px-3 py-1 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        Beralih Akun Uji Coba:
                      </p>
                      <div className="grid grid-cols-3 gap-1 px-2 py-1">
                        <button
                          onClick={() => switchDemoRole("kopi.nusantara@gmail.com")}
                          className="px-2 py-1 rounded bg-blue-50 text-blue-700 text-xs font-medium hover:bg-blue-100"
                        >
                          UMKM
                        </button>
                        <button
                          onClick={() => switchDemoRole("rizky.dev@gmail.com")}
                          className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-xs font-medium hover:bg-emerald-100"
                        >
                          Talent
                        </button>
                        <button
                          onClick={() => switchDemoRole("admin@solusiku.id")}
                          className="px-2 py-1 rounded bg-slate-100 text-slate-800 text-xs font-medium hover:bg-slate-200"
                        >
                          Admin
                        </button>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100">
                      <button
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 px-3 py-2 rounded-lg text-rose-600 hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Keluar</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {/* Quick Demo Switcher for Unauthenticated Users */}
              <div className="hidden min-[1600px]:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 text-xs">
                <span className="text-xs font-medium text-slate-500">Uji Akun:</span>
                <button
                  onClick={() => switchDemoRole("kopi.nusantara@gmail.com")}
                  className="px-2 py-0.5 rounded bg-white text-blue-700 font-semibold shadow-xs hover:bg-blue-50"
                >
                  UMKM
                </button>
                <button
                  onClick={() => switchDemoRole("rizky.dev@gmail.com")}
                  className="px-2 py-0.5 rounded bg-white text-emerald-700 font-semibold shadow-xs hover:bg-emerald-50"
                >
                  Talent
                </button>
                <button
                  onClick={() => switchDemoRole("admin@solusiku.id")}
                  className="px-2 py-0.5 rounded bg-white text-slate-900 font-semibold shadow-xs hover:bg-slate-200"
                >
                  Admin
                </button>
              </div>

              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Masuk
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Daftar</Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex xl:hidden items-center gap-2">
          <Link href="/projects/create">
            <Button size="sm" className="h-8 px-2.5 text-xs bg-blue-600">
              <Sparkles className="h-3 w-3 mr-1 text-amber-300" />
              Brief AI
            </Button>
          </Link>
          <button
            id="toggle-mobile-navigation" aria-label="Buka atau tutup navigasi" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile menu dropdown */}
      {mobileMenuOpen && (
        <div className="xl:hidden border-b border-slate-200 bg-white p-4 space-y-3">
          <div className="space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100"
              >
                <link.icon className="h-4 w-4" />
                <span>{link.label}</span>
              </Link>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100">
            {user ? (
              <div className="space-y-2">
                <div className="px-3 py-1">
                  <p className="font-semibold text-slate-900">{user.name}</p>
                  <p className="text-xs text-slate-500">{user.role}</p>
                </div>
                <Link
                  href={user.role === "CLIENT" ? "/dashboard/client" : user.role === "TALENT" ? "/dashboard/talent" : "/dashboard/admin"}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg bg-blue-50 text-blue-700 font-medium text-sm"
                >
                  Buka Dashboard
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-3 py-2 rounded-lg text-rose-600 text-sm hover:bg-rose-50"
                >
                  Keluar
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Masuk
                  </Button>
                </Link>
                <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full">Daftar</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
