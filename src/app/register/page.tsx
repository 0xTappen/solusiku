"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Lock,
  Mail,
  User,
  Loader2,
  AlertCircle,
  Briefcase,
  Code2,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function RegisterPage() {
  const router = useRouter();

  const [role, setRole] = useState<"CLIENT" | "TALENT">("CLIENT");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError("Password minimal 6 karakter");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Registrasi gagal");
      }

      if (role === "CLIENT") {
        router.push("/dashboard/client");
      } else {
        router.push("/dashboard/talent");
      }
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan saat registrasi");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center space-y-2">
          <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-emerald-500 text-white font-black text-2xl shadow-md shadow-blue-500/20">
            S
          </div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">
            Daftar Akun Solusiku
          </h2>
          <p className="text-xs text-slate-500">
            Pilih peran Anda dan mulai transformasi digital Anda sekarang.
          </p>
        </div>

        {/* Role Selector Card */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRole("CLIENT")}
            className={`p-4 rounded-2xl border text-left transition-all ${
              role === "CLIENT"
                ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-600 shadow-sm"
                : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <div className={`p-2 rounded-xl w-fit mb-2 ${role === "CLIENT" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700"}`}>
              <Briefcase className="h-5 w-5" />
            </div>
            <h4 className="font-bold text-slate-900 text-xs">Saya UMKM (Klien)</h4>
            <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
              Ingin membuat project & mencari talenta IT terpercaya.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setRole("TALENT")}
            className={`p-4 rounded-2xl border text-left transition-all ${
              role === "TALENT"
                ? "border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-600 shadow-sm"
                : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <div className={`p-2 rounded-xl w-fit mb-2 ${role === "TALENT" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700"}`}>
              <Code2 className="h-5 w-5" />
            </div>
            <h4 className="font-bold text-slate-900 text-xs">Saya Talenta IT</h4>
            <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
              Ingin menawarkan jasa, bidding project, dan bekerja.
            </p>
          </button>
        </div>

        <Card className="border border-slate-200/90 shadow-sm bg-white">
          <CardContent className="p-6 sm:p-8 space-y-4">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  {role === "CLIENT" ? "Nama Lengkap / Pemilik Usaha *" : "Nama Lengkap Talenta *"}
                </label>
                <div className="relative">
                  <User className="h-4 w-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <Input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Ahmad Fauzi"
                    className="pl-10 text-xs"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Email Aktif *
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
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Kata Sandi (Minimal 6 karakter) *
                </label>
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

              <div className="text-[11px] text-slate-500 leading-relaxed">
                Dengan mendaftar, Anda menyetujui Ketentuan Layanan Escrow Rekber dan Kebijakan Privasi Solusiku.
              </div>

              <Button
                type="submit"
                disabled={loading}
                className={`w-full text-white font-bold text-xs h-11 shadow-md ${
                  role === "CLIENT"
                    ? "bg-blue-600 hover:bg-blue-700 shadow-blue-500/20"
                    : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20"
                }`}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span>
                    Daftar Sebagai {role === "CLIENT" ? "UMKM (Klien)" : "Talenta IT"}
                  </span>
                )}
              </Button>
            </form>

            <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
              Sudah memiliki akun?{" "}
              <Link href="/login" className="font-bold text-blue-600 hover:underline">
                Masuk di sini
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
