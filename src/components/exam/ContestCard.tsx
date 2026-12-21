import type { Contest } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { Badge, Card } from "@/components/ui";
import { LinkButton } from "@/components/ui/Button";

export const statusBadge = {
  open: <Badge tone="green">Đang mở</Badge>,
  upcoming: <Badge tone="amber">Sắp diễn ra</Badge>,
  closed: <Badge tone="gray">Đã kết thúc</Badge>,
  suspended: <Badge tone="red">Tạm dừng</Badge>,
  draft: <Badge tone="gray">Bản nháp</Badge>,
};

export function ContestCard({ contest }: { contest: Contest }) {
  return (
    <Card className="flex flex-col gap-3">
      <div>{statusBadge[contest.status]}</div>
      <h2 className="text-lg font-bold text-balance">{contest.title}</h2>
      <p className="text-sm text-stone-600">{contest.summary}</p>
      <p className="text-sm">{contest.questionCount} câu, {contest.durationMinutes} phút. Đóng lúc {formatDate(contest.endsAt)}.</p>
      <div className="mt-auto pt-2">
        <LinkButton href={`/gioi-thieu/${contest.id}`} variant={contest.status === "open" ? "primary" : "secondary"}>Xem chi tiết</LinkButton>
      </div>
    </Card>
  );
}
