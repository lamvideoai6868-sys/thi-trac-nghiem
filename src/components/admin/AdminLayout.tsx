"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { RequireRole, useSession } from "@/components/layout/Session";

const items = [
  { href: "/quan-tri", label: "Tổng quan" },
  { href: "/quan-tri/cuoc-thi", label: "Cuộc thi" },
  { href: "/quan-tri/cau-hoi", label: "Ngân hàng câu hỏi" },
  { href: "/quan-tri/tai-khoan", label: "Tài khoản" },
  { href: "/quan-tri/thong-ke", label: "Thống kê" },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useSession();
  const shown = user?.role === "organizer" ? items.filter((i) => ["/quan-tri/cuoc-thi", "/quan-tri/tai-khoan", "/quan-tri/thong-ke"].includes(i.href)) : items;
  return (
    <RequireRole role="staff">
      <div className="grid gap-6 md:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Quản trị" className="flex gap-2 overflow-x-auto md:flex-col">
          {shown.map((i) => (
            <Link key={i.href} href={i.href} aria-current={pathname === i.href ? "page" : undefined}
              className={`rounded-lg px-3 py-2.5 text-sm font-semibold whitespace-nowrap ${pathname === i.href ? "bg-brand-600 text-white" : "bg-white hover:bg-stone-100"}`}>
              {i.label}
            </Link>
          ))}
        </nav>
        <div className="min-w-0">
          {user?.role === "organizer" && !shown.some((i) => i.href === pathname)
            ? <p>Ban tổ chức dùng các trang <Link className="font-semibold underline" href="/quan-tri/cuoc-thi">Cuộc thi</Link> và <Link className="font-semibold underline" href="/quan-tri/tai-khoan">Tài khoản</Link>.</p>
            : children}
        </div>
      </div>
    </RequireRole>
  );
}
