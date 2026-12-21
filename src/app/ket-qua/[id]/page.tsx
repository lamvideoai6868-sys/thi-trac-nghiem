"use client";
import { useParams } from "next/navigation";
import { RequireRole } from "@/components/layout/Session";
import { Card, ErrorBox, Loading, Stat } from "@/components/ui";
import { LinkButton } from "@/components/ui/Button";
import { formatDate, formatDuration, formatScore } from "@/lib/format";
import { DEMO_MODE, service } from "@/lib/services";
import { useAsync } from "@/lib/useAsync";

export default function ResultPage() {
  return <RequireRole><Result /></RequireRole>;
}

function Result() {
  const { id } = useParams<{ id: string }>();
  const { data: r, error, loading, retry } = useAsync(() => service.getResult(id), id);
  if (loading) return <Loading label="Đang lấy kết quả" />;
  if (!r) return <ErrorBox message={error ?? "Không lấy được kết quả."} onRetry={retry} />;

  const links = (
    <div className="flex flex-wrap gap-3">
      <LinkButton href={`/xep-hang?cuoc-thi=${id}`}>Xem xếp hạng</LinkButton>
      <LinkButton href="/cuoc-thi" variant="secondary">Về danh sách cuộc thi</LinkButton>
    </div>
  );

  if (r.state !== "ok") {
    const text = {
      none: "Bạn chưa có bài nào đã nộp trong cuộc thi này.",
      hidden: "Bài của bạn đã được ghi nhận. Ban tổ chức không công bố điểm cá nhân của cuộc thi này.",
      pending: r.state === "pending" ? `Bài của bạn đã được ghi nhận. Điểm sẽ được công bố sau khi cuộc thi kết thúc (${formatDate(r.availableAt)}).` : "",
    }[r.state];
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Card className="text-center">
          <h1 className="text-xl font-bold">{r.state === "none" ? "Chưa có kết quả" : "Đã nộp bài"}</h1>
          <p className="mt-2 text-stone-700">{text}</p>
        </Card>
        {links}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {DEMO_MODE && <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-900">Điểm dưới đây là điểm mẫu, không chấm từ bài bạn vừa làm. Bản thật chấm điểm trên máy chủ.</p>}
      <Card className="text-center">
        <h1 className="text-xl font-bold">Kết quả của bạn</h1>
        <p className="my-3 text-7xl font-extrabold text-brand-600 tabular-nums">{formatScore(r.score)}</p>
        <p className="text-stone-600">Nộp lúc {formatDate(r.submittedAt)}</p>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2">
        <Stat label="Số câu đúng" value={`${r.correct}/${r.total}`} />
        <Stat label="Thời gian làm bài" value={formatDuration(r.durationSeconds)} />
      </div>
      {links}
    </div>
  );
}
