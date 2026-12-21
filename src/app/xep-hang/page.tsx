"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { RequireRole } from "@/components/layout/Session";
import { Empty, ErrorBox, Loading, PageHeader, Select, Table } from "@/components/ui";
import { formatDuration, formatScore } from "@/lib/format";
import { service } from "@/lib/services";
import { useAsync } from "@/lib/useAsync";

export default function RankingPage() {
  return <RequireRole><Suspense fallback={<Loading />}><Ranking /></Suspense></RequireRole>;
}

function Ranking() {
  const router = useRouter();
  const wanted = useSearchParams().get("cuoc-thi");
  const contests = useAsync(() => service.listContests());
  const id = wanted ?? contests.data?.[0]?.id;
  const ranking = useAsync(() => (id ? service.getRanking(id) : Promise.resolve([])), id ?? "");
  const current = contests.data?.find((c) => c.id === id);

  if (contests.loading) return <Loading />;
  if (!contests.data) return <ErrorBox message={contests.error ?? "Không tải được danh sách cuộc thi."} onRetry={contests.retry} />;
  if (contests.data.length === 0) return <Empty>Bạn chưa có cuộc thi nào.</Empty>;
  const data = ranking.data;
  return (
    <>
      <PageHeader title="Bảng xếp hạng" description="Xếp theo điểm cao nhất của mỗi người. Bằng điểm thì ai làm nhanh hơn xếp trên." />
      <div className="mb-5 max-w-lg">
        <Select label="Cuộc thi" value={id} onChange={(e) => router.replace(`/xep-hang?cuoc-thi=${e.target.value}`)}>
          {contests.data.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </Select>
      </div>
      {ranking.loading && <Loading />}
      {ranking.error && <ErrorBox message={ranking.error} onRetry={ranking.retry} />}
      {data && (data.length === 0 ? (
        <Empty>{current?.joined === false ? "Chưa có kết quả." : "Chưa có kết quả, hoặc Ban tổ chức chưa công bố bảng xếp hạng (thường mở sau khi cuộc thi kết thúc)."}</Empty>
      ) : (
        <Table head={["Hạng", "Họ và tên", "Đơn vị", "Điểm", "Thời gian"]}
          rows={data.map((r) => [
            <span key="r" className={`grid size-8 place-items-center rounded-full font-bold ${r.rank <= 3 ? "bg-gold-400 text-brand-900" : ""}`}>{r.rank}</span>,
            r.fullName, r.unit, formatScore(r.score), formatDuration(r.durationSeconds),
          ])} />
      ))}
    </>
  );
}
