import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import "./globals.css";

const font = Be_Vietnam_Pro({ subsets: ["vietnamese", "latin"], weight: ["400", "600", "700", "800"], variable: "--font-bvp" });

export const metadata: Metadata = {
  title: "Hệ thống thi tìm hiểu pháp luật và nghiệp vụ Công an",
  description: "Thi trắc nghiệm trực tuyến",
  icons: { apple: "/apple-icon.png" },
};
export const viewport: Viewport = { themeColor: "#c4121f" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={font.variable}>
      <body><AppShell>{children}</AppShell></body>
    </html>
  );
}
