"use client";
import { useEffect, useState } from "react";
import { Badge, ErrorBox, Field, Loading, PageHeader, Table } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { service } from "@/lib/services";
import { useAsync } from "@/lib/useAsync";
import type { User } from "@/lib/types";

export function DemoAccounts() {
  const toast = useToast();
  const { data, error, loading, retry } = useAsync(() => service.listUsers());
  const [list, setList] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  useEffect(() => { if (data) setList(data); }, [data]);

  const toggle = (u: User) => {
    setList(list.map((x) => (x.id === u.id ? { ...x, active: !x.active } : x)));
    toast("success", `${u.active ? "Đã khóa" : "Đã mở"} ${u.username} trong danh sách mẫu.`);
  };
  const shown = list.filter((u) => `${u.fullName} ${u.username} ${u.unit}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <PageHeader title="Quản lý tài khoản" actions={<Button onClick={() => toast("info", "Cấp tài khoản sẽ làm khi nối máy chủ.")}>Nhập danh sách từ Excel</Button>} />
      <div className="mb-4"><Field label="Tìm kiếm" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tên, mã hoặc đơn vị" /></div>
      {loading && <Loading />}
      {error && <ErrorBox message={error} onRetry={retry} />}
      {data && <Table head={["Họ và tên", "Tên đăng nhập", "Đơn vị", "Vai trò", "Trạng thái", "Thao tác"]}
        rows={shown.map((u) => [u.fullName, u.username, u.unit, u.role === "admin" ? "Quản trị" : "Thí sinh",
          <Badge key="b" tone={u.active ? "green" : "red"}>{u.active ? "Hoạt động" : "Đã khóa"}</Badge>,
          <Button key="t" variant={u.active ? "danger" : "secondary"} disabled={u.role === "admin"} onClick={() => toggle(u)}>{u.active ? "Khóa" : "Mở"}</Button>])} />}
    </>
  );
}
