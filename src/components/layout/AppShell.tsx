"use client";
import type { ReactNode } from "react";
import { DEMO_MODE } from "@/lib/services";
import { ToastProvider } from "@/components/ui/Toast";
import { SessionProvider } from "./Session";
import { Header } from "./Header";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <ToastProvider>
        <div className="flex min-h-dvh flex-col">
          <Header />
          {DEMO_MODE && <p className="bg-gold-400 px-4 py-1.5 text-center text-xs font-semibold text-brand-900">Bản xem trước: toàn bộ người, đơn vị và điểm số là dữ liệu mẫu.</p>}
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">{children}</main>
          <footer className="border-t border-stone-200 py-4 text-center text-xs text-stone-500">Hệ thống thi tìm hiểu pháp luật và nghiệp vụ Công an</footer>
        </div>
      </ToastProvider>
    </SessionProvider>
  );
}
