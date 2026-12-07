import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "SocioCare",
  description: "Digital token queue for the clinic — by SocioKraft",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "SocioCare" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0d9488",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="bg-gradient-to-b from-brand-50 via-slate-50 to-slate-50 text-slate-900 min-h-screen font-sans">
        {children}
      </body>
    </html>
  );
}
