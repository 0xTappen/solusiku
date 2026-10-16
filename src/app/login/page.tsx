"use client";

import { AuthComposition } from "@/components/auth-composition";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Lock,
  Mail,
  Loader2,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Login gagal");
      }

      const role = data.user.role;
      if (role === "CLIENT") {
        router.push("/dashboard/client");
      } else if (role === "TALENT") {
        router.push("/dashboard/talent");
      } else {
        router.push("/dashboard/admin");
      }
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Email atau password tidak sesuai";
      setError(message || "Email atau password tidak sesuai");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("solusiku123");
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: demoEmail, password: "solusiku123" }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Login gagal");
      }

      const role = data.user.role;
      if (role === "CLIENT") {
        router.push("/dashboard/client");
      } else if (role === "TALENT") {
        router.push("/dashboard/talent");
      } else {
        router.push("/dashboard/admin");
      }
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Gagal masuk dengan akun demo";
      setError(message || "Gagal masuk dengan akun demo");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthComposition>
      <div className="max-w-md w-full space-y-6">
        <div className="text-center space-y-2">
          <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-2xl bg-blue-600 text-white font-semibold text-2xl shadow-sm">
            S
          </div>
          <h1 className="page-title text-slate-900">
            Masuk ke Solusiku
          </h1>
          <p className="text-xs text-slate-500">
            Marketplace Jasa IT & Talenta Digital untuk UMKM
          </p>
        </div>

        {/* Quick Demo Login Cards */}
        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-blue-900 font-bold text-xs">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <span>Uji Coba Cepat (1-Click Demo Accounts):</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleQuickDemoLogin("kopi.nusantara@gmail.com")}
              className="p-2.5 rounded-xl bg-white border border-blue-200 text-left hover:border-blue-500 hover:shadow-xs transition-all"
            >
              <span className="font-bold text-slate-900 text-xs block truncate">Klien UMKM</span>
              <span className="text-xs text-blue-600 font-medium block">Ahmad Fauzi</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickDemoLogin("rizky.dev@gmail.com")}
              className="p-2.5 rounded-xl bg-white border border-emerald-200 text-left hover:border-emerald-500 hover:shadow-xs transition-all"
            >
              <span className="font-bold text-slate-900 text-xs block truncate">Talenta IT</span>
              <span className="text-xs text-emerald-600 font-medium block">Rizky Pratama</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickDemoLogin("admin@solusiku.id")}
              className="p-2.5 rounded-xl bg-white border border-slate-300 text-left hover:border-slate-500 hover:shadow-xs transition-all"
            >
              <span className="font-bold text-slate-900 text-xs block truncate">Admin Panel</span>
              <span className="text-xs text-slate-500 font-medium block">Budi Santoso</span>
            </button>
          </div>
        </div>

        <Card className="border border-slate-200/90 shadow-sm bg-white">
          <CardContent className="p-6 sm:p-8 space-y-4">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Email Terdaftar
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@email.com"
                    className="pl-10 text-xs"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-800">
                    Kata Sandi
                  </label>
                  <span className="text-xs text-blue-600 hover:underline cursor-pointer">
                    Lupa sandi?
                  </span>
                </div>
                <div className="relative">
                  <Lock className="h-4 w-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-10 text-xs"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-11 shadow-sm"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span>Masuk ke Akun</span>
                )}
              </Button>
            </form>

            <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
              Belum punya akun?{" "}
              <Link href="/register" className="font-bold text-blue-600 hover:underline">
                Daftar Sekarang
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </AuthComposition>
  );
}
