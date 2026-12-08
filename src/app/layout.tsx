import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f172a",
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://evaluasitiganolsembilan.vercel.app"
  ),
  applicationName: "Portal Evaluasi TUL III-09",
  // Portal internal berisi data penjualan: jangan diindeks mesin pencari
  robots: { index: false, follow: false },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Portal Evaluasi TUL III-09",
    title: "Dashboard Evaluasi TUL III-09",
    description:
      "Evaluasi Laporan Penjualan Tenaga Listrik TUL III-09: LPB vs Pascabayar, validasi TOTAL, dan rekonsiliasi EIS.",
  },
  title: "Dashboard Evaluasi TUL III-09",
  description:
    "Dashboard evaluasi Laporan Penjualan Tenaga Listrik (TUL III-09) AP2T Versi Pusat — unggah Excel bulanan, analisis LPB vs Pascabayar, validasi TOTAL, dan rekonsiliasi EIS.",
  keywords: ["TUL III-09", "PLN", "AP2T", "LPB", "pascabayar", "dashboard evaluasi", "penjualan tenaga listrik"],
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='20' fill='%23FFD400'/><path d='M55 10 L25 55 H45 L42 90 L75 42 H53 Z' fill='%230f172a'/></svg>",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
