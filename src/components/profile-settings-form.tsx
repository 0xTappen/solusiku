"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, CheckCircle2, AlertCircle, Save } from "lucide-react";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";

export function ProfileSettingsForm({ user }: { user: any }) {
  const router = useRouter();

  // Basic info
  const [name, setName] = useState(user.name || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [city, setCity] = useState(user.city || "");
  const [bio, setBio] = useState(user.profile?.bio || "");

  // Client specifics
  const bp = user.businessProfile;
  const [companyName, setCompanyName] = useState(bp?.companyName || "");
  const [industry, setIndustry] = useState(bp?.industry || "Food & Beverage");
  const [companySize, setCompanySize] = useState(bp?.companySize || "1-10");
  const [address, setAddress] = useState(bp?.address || "");
  const [website, setWebsite] = useState(bp?.website || "");
  const [npwp, setNpwp] = useState(bp?.npwp || "");

  // Talent specifics
  const tp = user.talentProfile;
  const [title, setTitle] = useState(tp?.title || "");
  const [category, setCategory] = useState(tp?.category || "Web Development");
  const [hourlyRate, setHourlyRate] = useState(tp?.hourlyRate || 100000);
  const [experienceYears, setExperienceYears] = useState(tp?.experienceYears || 1);
  const [education, setEducation] = useState(tp?.education || "");
  const [portfolioUrl, setPortfolioUrl] = useState(tp?.portfolioUrl || "");
  const [githubUrl, setGithubUrl] = useState(tp?.githubUrl || "");

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess(false);

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          city,
          bio,
          businessProfile:
            user.role === "CLIENT"
              ? { companyName, industry, companySize, address, website, npwp }
              : undefined,
          talentProfile:
            user.role === "TALENT"
              ? { title, category, hourlyRate, experienceYears, education, portfolioUrl, githubUrl }
              : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan perubahan");
      }

      setSuccess(true);
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan saat menyimpan");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="border border-slate-200/90 shadow-sm bg-white">
        <CardContent className="p-6 sm:p-8 space-y-4">
          <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-3">
            Informasi Dasar Akun
          </h3>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Profil Anda berhasil diperbarui!</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Nama Lengkap
              </label>
              <Input value={name} onChange={(e) => setName(e.target.value)} required />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Email Akun (Permanen)
              </label>
              <Input value={user.email} disabled className="bg-slate-50 text-slate-500" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Nomor WhatsApp / HP
              </label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="081234567890" />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                Kota Domisili
              </label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Contoh: Bandung" />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-800 block mb-1">
              Bio / Ringkasan Singkat
            </label>
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              placeholder="Ceritakan latar belakang Anda atau usaha Anda..."
            />
          </div>
        </CardContent>
      </Card>

      {/* UMKM Business Profile Section */}
      {user.role === "CLIENT" && (
        <Card className="border border-slate-200/90 shadow-sm bg-white">
          <CardContent className="p-6 sm:p-8 space-y-4">
            <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-3">
              Profil Bisnis / UMKM
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Nama Usaha / Toko
                </label>
                <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Contoh: Kopi Kenangan Nusantara" />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Sektor Industri
                </label>
                <select
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm text-slate-800 bg-white"
                >
                  <option value="Food & Beverage">Food & Beverage (Kafe / Resto)</option>
                  <option value="Retail & Toko Kelontong">Retail / Toko / Swalayan</option>
                  <option value="Fashion & Pakaian">Fashion & Tekstil</option>
                  <option value="Jasa Profesional">Jasa & Servis</option>
                  <option value="Logistik & Distribusi">Logistik & Gudang</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Alamat Usaha
                </label>
                <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Jl. Sudirman No. 12" />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Website Usaha (Jika Ada)
                </label>
                <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://tokoanda.id" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Talent Profile Section */}
      {user.role === "TALENT" && (
        <Card className="border border-slate-200/90 shadow-sm bg-white">
          <CardContent className="p-6 sm:p-8 space-y-4">
            <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-3">
              Keahlian & Portofolio Talenta IT
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Judul Profesi
                </label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Full Stack Developer (Next.js & React)" />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Kategori Spesialisasi
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-11 rounded-xl border border-slate-300 px-3 text-sm text-slate-800 bg-white"
                >
                  <option value="Web Development">Web Development</option>
                  <option value="Mobile App">Mobile App</option>
                  <option value="UI/UX Design">UI/UX Design</option>
                  <option value="Network & Server">Network & Server</option>
                  <option value="Cybersecurity">Cybersecurity</option>
                  <option value="IT Support">IT Support</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Tarif Per Jam (Rp)
                </label>
                <Input
                  type="number"
                  step={10000}
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Tahun Pengalaman
                </label>
                <Input
                  type="number"
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Link GitHub
                </label>
                <Input value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} placeholder="https://github.com/username" />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Link Portofolio / Website
                </label>
                <Input value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="https://portfolio.dev" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={saving}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-11 px-8 shadow-md shadow-blue-500/20 flex items-center gap-2"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span>Simpan Perubahan Profil</span>
        </Button>
      </div>
    </form>
  );
}
