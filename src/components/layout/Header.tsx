"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { useSession } from "./Session";

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useSession();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const links = [
    { href: "/", label: "Trang chủ" },
    { href: "/cuoc-thi", label: "Cuộc thi" },
    { href: "/xep-hang", label: "Xếp hạng" },
    ...(user ? [{ href: "/thi-sinh", label: "Thông tin của tôi" }] : []),
    ...(user && user.role !== "candidate" ? [{ href: user.role === "admin" ? "/quan-tri" : "/quan-tri/cuoc-thi", label: "Quản trị" }] : []),
  ];
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  // Đang làm bài thì ẩn menu để tránh bấm nhầm rời trang.
  const inExam = pathname.startsWith("/lam-bai");

  return (
    <header className="bg-brand-600 text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 px-4 py-3">
        <Link href="/" className="flex min-w-0 flex-1 items-center gap-3">
          <Logo className="size-11 shrink-0" />
          <span className="text-xs leading-snug font-extrabold uppercase sm:text-sm">Hệ thống thi tìm hiểu<br />pháp luật và nghiệp vụ Công an</span>
        </Link>
        {!inExam && (
          <>
            <button type="button" className="min-h-11 rounded-lg border border-white/60 px-3 text-sm font-semibold lg:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
              {open ? "Đóng" : "Menu"}
            </button>
            <nav id="menu" aria-label="Điều hướng chính" className={`${open ? "flex" : "hidden"} w-full flex-col gap-1 pt-3 lg:flex lg:w-auto lg:flex-row lg:items-center lg:pt-0`}>
              {links.map((l) => (
                <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined} className={`rounded-lg px-3 py-2 text-sm font-semibold ${active(l.href) ? "bg-white text-brand-700" : "hover:bg-brand-700"}`}>
                  {l.label}
                </Link>
              ))}
              {user ? (
                <button type="button" className="rounded-lg border border-white/60 px-3 py-2 text-left text-sm font-semibold" onClick={async () => { await signOut(); router.push("/"); router.refresh(); }}>Đăng xuất</button>
              ) : (
                <Link href="/dang-nhap" className="rounded-lg bg-gold-400 px-4 py-2 text-sm font-bold text-brand-900">Đăng nhập</Link>
              )}
            </nav>
          </>
        )}
      </div>
    </header>
  );
}
