"use client";
import { useState } from "react";
import { ContestCard } from "@/components/exam/ContestCard";
import { Empty, ErrorBox, Loading, PageHeader } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { service } from "@/lib/services";
import { useAsync } from "@/lib/useAsync";

const filters = [["all", "Tất cả"], ["open", "Đang mở"], ["upcoming", "Sắp diễn ra"], ["closed", "Đã kết thúc"]] as const;

export default function ContestListPage() {
  const { data, error, loading, retry } = useAsync(() => service.listContests());
  const [filter, setFilter] = useState<(typeof filters)[number][0]>("all");
  const list = data?.filter((c) => filter === "all" || c.status === filter);
  return (
    <>
      <PageHeader title="Danh sách cuộc thi" description="Chọn cuộc thi để xem thể lệ và vào thi." />
      <div className="mb-5 flex flex-wrap gap-2">
        {filters.map(([key, label]) => <Button key={key} variant={filter === key ? "primary" : "secondary"} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</Button>)}
      </div>
      {loading && <Loading />}
      {error && <ErrorBox message={error} onRetry={retry} />}
      {list?.length === 0 && <Empty>Không có cuộc thi nào trong nhóm này.</Empty>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{list?.map((c) => <ContestCard key={c.id} contest={c} />)}</div>
    </>
  );
}
