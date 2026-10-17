import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AIConsultationWorkspace } from "@/components/ai-consultation-workspace";

export const metadata: Metadata = {
  title: "Konsultasi Harga & Proyek IT | Solusiku AI Consultant",
  description:
    "Tanya jawab estimasi harga jasa website, aplikasi mobile, desain UI/UX, dan standar tarif freelancer IT di Indonesia bersama AI Consultant Solusiku.",
};

export default async function KonsultasiPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <div className="bg-white">
      <AIConsultationWorkspace key={user.id} userId={user.id} />
    </div>
  );
}
