import { Metadata } from "next";
import { AIConsultationWorkspace } from "@/components/ai-consultation-workspace";

export const metadata: Metadata = {
  title: "Konsultasi Harga & Proyek IT | Solusiku AI Consultant",
  description:
    "Tanya jawab estimasi harga jasa website, aplikasi mobile, desain UI/UX, dan standar tarif freelancer IT di Indonesia bersama AI Consultant Solusiku.",
};

export default function KonsultasiPage() {
  return (
    <div className="bg-white">
      <AIConsultationWorkspace />
    </div>
  );
}
