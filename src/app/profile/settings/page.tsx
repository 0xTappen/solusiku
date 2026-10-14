import { ThemeToggle } from "@/components/theme-provider";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ProfileSettingsForm } from "@/components/profile-settings-form";
import { Badge } from "@/components/ui/badge";


export default async function ProfileSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <Badge variant="default" className="mb-2">Akun & Profil</Badge>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            Pengaturan Profil {user.role === "CLIENT" ? "UMKM" : "Talenta IT"}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Lengkapi data usaha atau keahlian teknis Anda untuk meningkatkan kredibilitas di Solusiku.
          </p>
        </div>

        <section className="neu-card p-6" aria-labelledby="appearance-title"><h2 id="appearance-title" className="text-lg font-semibold mb-2">Preferensi tampilan</h2><p className="text-sm text-slate-500 mb-4">Pilih tema terang, gelap, atau ikuti pengaturan perangkat. Preferensi disimpan pada browser ini.</p><ThemeToggle id="settings-theme" /></section>
        <ProfileSettingsForm user={user} />
      </div>
    </div>
  );
}
