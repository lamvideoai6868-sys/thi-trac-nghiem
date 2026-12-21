"use client";
import { Card, ErrorBox, Loading, PageHeader, Stat, Table } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { formatScore } from "@/lib/format";
import { service } from "@/lib/services";
import { useAsync } from "@/lib/useAsync";

export default function StatisticsPage() {
  const toast = useToast();
  const { data: s, error, loading, retry } = useAsync(() => service.getStatistics());
  if (loading) return <Loading />;
  if (!s) return <ErrorBox message={error ?? "Không tải được thống kê."} onRetry={retry} />;
  return (
    <>
      <PageHeader title="Thống kê" actions={<Button onClick={() => toast("info", "Xuất Excel cần máy chủ, sẽ làm ở bước sau.")}>Xuất Excel</Button>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Người tham gia" value={s.participants.toLocaleString("vi-VN")} />
        <Stat label="Tỷ lệ nộp bài" value={s.participants ? `${Math.round((s.submitted / s.participants) * 100)}%` : "0%"} />
        <Stat label="Điểm trung bình" value={formatScore(s.averageScore)} />
      </div>
      <Card className="mb-6">
        <h2 className="mb-4 font-bold">Tỷ lệ trả lời đúng ({s.byQuestion.length > 5 ? "10 câu khó nhất" : "theo câu"})</h2>
        {s.byQuestion.length === 0 && <p className="text-sm text-stone-600">Chưa có bài nộp nào.</p>}
        <ul className="space-y-3">{s.byQuestion.map((q) => (
          <li key={q.label} className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)_3rem] items-center gap-3 text-sm sm:grid-cols-[minmax(0,18rem)_minmax(0,1fr)_3rem]">
            <span className="truncate" title={q.label}>{q.label}</span>
            <span className="h-3 overflow-hidden rounded-full bg-stone-200"><span className="block h-full bg-brand-600" style={{ width: `${q.correctRate}%` }} /></span>
            <span className="text-right tabular-nums">{q.correctRate}%</span>
          </li>
        ))}</ul>
      </Card>
      <Table head={["Đơn vị", "Người tham gia", "Điểm trung bình"]} rows={s.byUnit.map((u) => [u.unit, u.participants, formatScore(u.averageScore)])} />
    </>
  );
}
