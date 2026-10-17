import type { Metadata } from "next";
import "./globals.css";
import "./saas.css";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { AIConsultantWidget } from "@/components/ai-consultant-widget";
import { NavigationLoadingProvider } from "@/components/navigation-loading";
import { RouteTransition } from "@/components/page-skeleton";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: {
    default: "Solusiku - Marketplace Jasa IT & Talenta Digital untuk UMKM Indonesia",
    template: "%s | Solusiku",
  },
  description:
    "Hubungkan UMKM Anda dengan talenta IT terpercaya: Fresh Graduate, Freelancer, Junior Developer, UI/UX Designer, Network Engineer & Cybersecurity. Dilengkapi AI Project Brief Assistant dan pengelolaan milestone project.",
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
  icons: {
    icon: [
      { url: "/favicon/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon/android-icon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/favicon/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/favicon/favicon.ico" },
    ],
    apple: [
      { url: "/favicon/apple-icon-180x180.png", sizes: "180x180", type: "image/png" },
      { url: "/favicon/apple-icon.png" },
    ],
    other: [
      {
        rel: "apple-touch-icon-precomposed",
        url: "/favicon/apple-icon-precomposed.png",
      },
    ],
  },
  manifest: "/favicon/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased flex flex-col min-h-screen bg-slate-50 text-slate-900 selection:bg-blue-600 selection:text-white">
        <Suspense fallback={null}>
          <NavigationLoadingProvider>
            <a href="#main-content" className="skip-link">Langsung ke konten</a>
            <Navbar />
            <main id="main-content" tabIndex={-1} className="flex-1">
              <RouteTransition>{children}</RouteTransition>
            </main>
            <Footer />
            <AIConsultantWidget />
          </NavigationLoadingProvider>
        </Suspense>
      </body>
    </html>
  );
}

