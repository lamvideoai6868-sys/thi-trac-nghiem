import type { ReactNode } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { DEMO_MODE } from "@/lib/services";
import { requirePage } from "@/server/account";

export default async function Layout({ children }: { children: ReactNode }) {
  if (!DEMO_MODE) await requirePage("staff");
  return <AdminLayout>{children}</AdminLayout>;
}
