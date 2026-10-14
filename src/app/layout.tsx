import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";

export const metadata: Metadata = {
  title: "Solusiku - Marketplace Jasa IT & Talenta Digital untuk UMKM Indonesia",
  description:
    "Hubungkan UMKM Anda dengan talenta IT terpercaya: Fresh Graduate, Freelancer, Junior Developer, UI/UX Designer, Network Engineer & Cybersecurity. Dilengkapi AI Project Brief Assistant & Rekening Bersama Escrow Milestone.",
  keywords: [
    "marketplace jasa it",
    "jasa it umkm",
    "freelance developer indonesia",
    "ui ux designer umkm",
    "buat website kasir",
    "jaringan mikrotik kantor",
    "keamanan website umkm",
    "solusiku",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased flex flex-col min-h-screen bg-slate-50 text-slate-900 selection:bg-blue-600 selection:text-white">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
