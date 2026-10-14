import { AppThemeProvider } from "@/components/theme-provider";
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
    <html lang="id" suppressHydrationWarning>
      <body className="antialiased flex flex-col min-h-screen bg-slate-50 text-slate-900 selection:bg-blue-600 selection:text-white">
        <AppThemeProvider>
        <a href="#main-content" className="skip-link">Langsung ke konten</a>
        <Navbar />
        <main id="main-content" tabIndex={-1} className="flex-1">{children}</main>
        <Footer />
        </AppThemeProvider>
      </body>
    </html>
  );
}
