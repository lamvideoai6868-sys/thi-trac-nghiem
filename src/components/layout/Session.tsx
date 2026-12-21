"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@/lib/types";
import { DEMO_MODE, service } from "@/lib/services";
import { Card, Loading } from "@/components/ui";
import { LinkButton } from "@/components/ui/Button";

interface SessionValue {
  user: User | null;
  ready: boolean;
  signIn: (username: string, password: string) => Promise<User>;
  signOut: () => Promise<void>;
}
const SessionContext = createContext<SessionValue>(null as unknown as SessionValue);
export const useSession = () => useContext(SessionContext);
const KEY = "thi-demo-user";

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Bản thật: hỏi phiên Supabase. localStorage chỉ dùng cho bản xem trước.
    if (!DEMO_MODE) {
      service.currentUser!().then(setUser).catch(() => setUser(null)).finally(() => setReady(true));
      return;
    }
    try { setUser(JSON.parse(localStorage.getItem(KEY) ?? "null")); } catch {}
    setReady(true);
  }, []);
  const store = (u: User | null) => {
    setUser(u);
    if (DEMO_MODE) try { u ? localStorage.setItem(KEY, JSON.stringify(u)) : localStorage.removeItem(KEY); } catch {}
  };
  const signIn = async (name: string, password: string) => {
    const u = await service.signIn(name, password);
    store(u);
    return u;
  };
  const signOut = async () => { await service.signOut(); store(null); };
  return <SessionContext.Provider value={{ user, ready, signIn, signOut }}>{children}</SessionContext.Provider>;
}

/** Chặn ở giao diện cho dễ dùng. Quyền thật phải được máy chủ và RLS kiểm tra. */
export function RequireRole({ role, children }: { role?: "staff"; children: ReactNode }) {
  const { user, ready } = useSession();
  if (!ready) return <Loading label="Đang kiểm tra đăng nhập" />;
  if (user?.mustChangePassword) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <p className="mb-4 font-semibold">Bạn cần đổi mật khẩu tạm trước khi tiếp tục.</p>
        <LinkButton href="/doi-mat-khau">Đổi mật khẩu</LinkButton>
      </Card>
    );
  }
  if (!user || (role === "staff" && user.role === "candidate")) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <h1 className="text-xl font-bold">{role === "staff" ? "Cần tài khoản quản trị" : "Bạn cần đăng nhập"}</h1>
        <p className="mt-2 mb-4 text-stone-600">Đăng nhập bằng tài khoản phù hợp để xem trang này.</p>
        <LinkButton href="/dang-nhap">Đến trang đăng nhập</LinkButton>
      </Card>
    );
  }
  return <>{children}</>;
}
