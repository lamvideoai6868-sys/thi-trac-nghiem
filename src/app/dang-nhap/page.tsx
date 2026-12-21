"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useSession } from "@/components/layout/Session";
import { Card, ErrorBox, Field } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { DEMO_MODE } from "@/lib/services";

export default function LoginPage() {
  const router = useRouter();
  const toast = useToast();
  const { signIn } = useSession();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!username || !password) return setError("Nhập tên đăng nhập và mật khẩu.");
    setBusy(true); setError("");
    try {
      const user = await signIn(username, password);
      toast("success", "Đăng nhập thành công");
      router.push(user.mustChangePassword ? "/doi-mat-khau" : user.role === "admin" ? "/quan-tri" : user.role === "organizer" ? "/quan-tri/tai-khoan" : DEMO_MODE ? "/cuoc-thi" : "/thi-sinh");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Card className="mx-auto max-w-md">
      <h1 className="text-2xl font-extrabold">Đăng nhập</h1>
      <p className="mt-1 mb-5 text-sm text-stone-600">Tài khoản do Ban tổ chức cấp.</p>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field label="Tên đăng nhập hoặc mã cán bộ" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
        <Field label="Mật khẩu" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        {error && <ErrorBox message={error} />}
        <Button type="submit" disabled={busy}>{busy ? "Đang đăng nhập…" : "Đăng nhập"}</Button>
      </form>
      {DEMO_MODE && <p className="mt-4 rounded-lg bg-stone-100 p-3 text-sm">Tài khoản mẫu: <b>thisinh</b> hoặc <b>quantri</b>, mật khẩu <b>123456</b>.</p>}
    </Card>
  );
}
