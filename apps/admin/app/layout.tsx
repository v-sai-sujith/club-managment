import type { Metadata } from "next";
import localFont from "next/font/local";
import { ToastProvider } from "@repo/ui/toast";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: "ClubPulse Admin Console",
  description: "Administrative oversight console for ClubPulse by Sai Sujith Vanaparthi.",
  authors: [{ name: "Sai Sujith Vanaparthi", url: "https://github.com/v-sai-sujith" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="light">
      <body className={`${geistSans.variable} ${geistMono.variable} bg-white text-slate-900`}>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
