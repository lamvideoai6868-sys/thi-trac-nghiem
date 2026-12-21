"use client";
import { RequireRole, useSession } from "@/components/layout/Session";
import { Card, PageHeader } from "@/components/ui";
import { Button, LinkButton } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export default function ProfilePage() {
  return <RequireRole><Profile /></RequireRole>;
}

function Profile() {
  const user = useSession().user!;
  const toast = useToast();
  const rows = [["Họ và tên", user.fullName], ["Tên đăng nhập", user.username], ["Đơn vị", user.unit], ["Vai trò", user.role === "admin" ? "Quản trị viên" : user.role === "organizer" ? "Ban tổ chức" : "Thí sinh"]];
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Thông tin thí sinh" description="Thông tin do Ban tổ chức quản lý." />
      <Card>
        <dl className="divide-y divide-stone-200">{rows.map(([k, v]) => <div key={k} className="flex flex-wrap justify-between gap-2 py-3"><dt className="text-stone-500">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
        <div className="mt-4 flex flex-wrap gap-3">
          <LinkButton href="/cuoc-thi">Vào thi</LinkButton>
          <Button variant="secondary" onClick={() => toast("info", "Đổi mật khẩu sẽ có khi nối máy chủ.")}>Đổi mật khẩu</Button>
        </div>
      </Card>
    </div>
  );
}
