"use client";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { statusBadge } from "@/components/exam/ContestCard";
import { useSession } from "@/components/layout/Session";
import { Card, ErrorBox, Field, Loading } from "@/components/ui";
import { Button, LinkButton } from "@/components/ui/Button";
import { formatDate } from "@/lib/format";
import { DEMO_MODE, service } from "@/lib/services";
import { useAsync } from "@/lib/useAsync";

export default function ContestIntroPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useSession();
  const { data: c, error, loading, retry } = useAsync(() => service.getContest(id), id);
  const [code, setCode] = useState("");
  const [startError, setStartError] = useState("");
  const [starting, setStarting] = useState(false);

  if (loading) return <Loading />;
  if (!c) return <ErrorBox message={error ?? "Không tải được cuộc thi."} onRetry={retry} />;

  const used = c.attemptsUsed ?? 0;
  const outOfAttempts = !c.hasOpenAttempt && used >= c.maxAttempts;
  // Bấm "Bắt đầu" mới tạo lượt thi (tốn một lượt); mã sai hiện lỗi ngay tại đây, không vào phòng thi.
  async function start() {
    if (!c) return;
    if (c.hasOpenAttempt) return router.push(`/lam-bai/${c.id}`);
    if (c.requiresCode && !code.trim()) return setStartError("Nhập mã dự thi do Ban tổ chức cấp.");
    setStarting(true); setStartError("");
    try {
      await service.startAttempt(c.id, code.trim());
      router.push(`/lam-bai/${c.id}`);
    } catch (e) {
      setStartError((e as Error).message);
      setStarting(false);
    }
  }
  const facts = [["Bắt đầu", formatDate(c.startsAt)], ["Kết thúc", formatDate(c.endsAt)], ["Thời gian làm bài", `${c.durationMinutes} phút`], ["Số câu", c.questionCount], ["Số lượt thi", c.attemptsUsed === undefined ? c.maxAttempts : `${used}/${c.maxAttempts} đã dùng`]];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {statusBadge[c.status]}
      <h1 className="text-3xl font-extrabold text-balance">{c.title}</h1>
      <p className="text-stone-600">{c.summary}</p>
      <Card>
        <dl className="grid gap-4 sm:grid-cols-3">{facts.map(([k, v]) => <div key={k}><dt className="text-sm text-stone-500">{k}</dt><dd className="font-bold">{v}</dd></div>)}</dl>
      </Card>
      <Card>
        <h2 className="mb-2 font-bold">Thể lệ</h2>
        <ul className="list-disc space-y-1 pl-5">{c.rules.map((r) => <li key={r}>{r}</li>)}</ul>
      </Card>
      {c.status === "open" && (user ? (
        c.joined === false ? <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-900">Bạn đang xem với tư cách quản lý, không có tên trong danh sách dự thi.</p>
        : outOfAttempts ? (
          <Card className="space-y-3"><p className="font-semibold">Bạn đã dùng hết lượt thi.</p><LinkButton href={`/ket-qua/${c.id}`}>Xem kết quả</LinkButton></Card>
        ) : (
          <Card className="space-y-3">
            {c.hasOpenAttempt && <p className="font-semibold text-brand-700">Bạn đang có một bài làm dở. Đồng hồ vẫn chạy.</p>}
            {!c.hasOpenAttempt && c.requiresCode && <Field label={DEMO_MODE ? "Mã dự thi (mã mẫu: MAU123)" : "Mã dự thi"} value={code} onChange={(e) => { setCode(e.target.value); setStartError(""); }} autoCapitalize="characters" autoComplete="off" />}
            {startError && <ErrorBox message={startError} />}
            {!c.hasOpenAttempt && <p className="text-sm text-stone-600">Đồng hồ chạy ngay khi bạn bắt đầu và mất một lượt thi.</p>}
            <Button onClick={start} disabled={starting}>{starting ? "Đang chuẩn bị đề…" : c.hasOpenAttempt ? "Tiếp tục làm bài" : "Bắt đầu làm bài"}</Button>
          </Card>
        )
      ) : <LinkButton href="/dang-nhap">Đăng nhập để dự thi</LinkButton>)}
      {c.status !== "open" && c.status !== "upcoming" && c.joined !== false && (used > 0 || c.status === "closed") && (
        <div className="flex flex-wrap gap-3">
          {used > 0 && <LinkButton href={`/ket-qua/${c.id}`}>Xem kết quả</LinkButton>}
          <LinkButton href={`/xep-hang?cuoc-thi=${c.id}`} variant="secondary">Xem bảng xếp hạng</LinkButton>
        </div>
      )}
      {c.status === "suspended" && <p className="rounded-lg bg-brand-50 p-3 text-brand-700">Cuộc thi đang tạm dừng. Hãy chờ thông báo của Ban tổ chức.</p>}
    </div>
  );
}
