"use client";
import { statusBadge } from "@/components/exam/ContestCard";
import { ErrorBox, Loading, PageHeader, Stat, Table } from "@/components/ui";
import { LinkButton } from "@/components/ui/Button";
import { formatDate } from "@/lib/format";
import { service } from "@/lib/services";
import { useAsync } from "@/lib/useAsync";

export default function AdminPage() {
  const { data, error, loading, retry } = useAsync(async () => Promise.all([service.listContests(), service.getStatistics()]));
  if (loading) return <Loading />;
  if (!data) return <ErrorBox message={error ?? "Không tải được dữ liệu."} onRetry={retry} />;
  const [contests, stats] = data;
  return (
    <>
      <PageHeader title="Tổng quan quản trị" actions={<LinkButton href="/quan-tri/cuoc-thi">Tạo cuộc thi</LinkButton>} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Người tham gia" value={stats.participants.toLocaleString("vi-VN")} />
        <Stat label="Đã nộp bài" value={stats.submitted.toLocaleString("vi-VN")} />
        <Stat label="Đang hoặc chưa nộp" value={(stats.participants - stats.submitted).toLocaleString("vi-VN")} />
      </div>
      <Table head={["Cuộc thi", "Trạng thái", "Kết thúc"]} rows={contests.map((c) => [c.title, statusBadge[c.status], formatDate(c.endsAt)])} />
    </>
  );
}
