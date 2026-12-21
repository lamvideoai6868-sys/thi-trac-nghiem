"use client";
import { useState, type FormEvent } from "react";
import { useSession } from "@/components/layout/Session";
import { Card, ErrorBox, Field, Loading } from "@/components/ui";
import { Button, LinkButton } from "@/components/ui/Button";
import { passwordProblem } from "@/lib/access";
import { DEMO_MODE } from "@/lib/services";
import { changePassword } from "@/lib/services/supabase";

export default function ChangePasswordPage() {
  const { user, ready } = useSession();
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const problem = passwordProblem(password) ?? (password !== again ? "Hai lần nhập chưa giống nhau." : null);
    if (problem) return setError(problem);
    setBusy(true); setError("");
    try {
      await changePassword(password);
      window.location.assign("/thi-sinh"); // tải lại để lấy trạng thái mới
    } catch (err) { setError((err as Error).message); setBusy(false); }
  }

  if (!ready) return <Loading />;
  if (!user || DEMO_MODE) return (
    <Card className="mx-auto max-w-md text-center">
      <p className="mb-4">{DEMO_MODE ? "Bản xem trước không đổi mật khẩu." : "Bạn cần đăng nhập trước."}</p>
      <LinkButton href="/dang-nhap">Đến trang đăng nhập</LinkButton>
    </Card>
  );
  return (
    <Card className="mx-auto max-w-md">
      <h1 className="text-2xl font-extrabold">Đổi mật khẩu</h1>
      <p className="mt-1 mb-5 text-sm text-stone-600">Ít nhất 10 ký tự, có cả chữ và số.</p>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field label="Mật khẩu mới" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Field label="Nhập lại mật khẩu mới" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
        {error && <ErrorBox message={error} />}
        <Button type="submit" disabled={busy}>{busy ? "Đang lưu…" : "Đổi mật khẩu"}</Button>
      </form>
    </Card>
  );
}
