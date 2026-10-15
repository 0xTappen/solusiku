import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ProfileSettingsForm } from "@/components/profile-settings-form";
import { Badge } from "@/components/ui/badge";


export default async function ProfileSettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <Badge variant="default" className="mb-2">Akun & Profil</Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Pengaturan Profil {user.role === "CLIENT" ? "UMKM" : "Talenta IT"}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Lengkapi data usaha atau keahlian teknis Anda untuk meningkatkan kredibilitas di Solusiku.
          </p>
        </div>

        <div className="settings-composition"><aside className="corporate-card p-6"><h2 className="text-lg font-semibold">Profil profesional</h2><p className="text-sm text-slate-500 mt-3">Lengkapi informasi yang relevan untuk membangun kepercayaan dalam kolaborasi. Jangan sertakan informasi pribadi sensitif pada deskripsi publik.</p><a href="/notifications" className="block mt-6 text-sm text-blue-600">Lihat pemberitahuan akun</a></aside>
        <ProfileSettingsForm user={user} /></div>
      </div>
    </div>
  );
}
