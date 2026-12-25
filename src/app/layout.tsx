import type { Metadata } from "next";
import React, { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "nunepaho - Ngốc nên phải học ",
  description:
    "Ứng dụng học từ vựng tiếng Trung HSK kết hợp thuật toán ghi nhớ lặp lại ngắt quãng FSRS.",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        {/* Bọc AppShell trong Suspense để thỏa mãn điều kiện Prerendering của Next.js 16 */}
        <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
          <AppShell>{children}</AppShell>
        </Suspense>
      </body>
    </html>
  );
}