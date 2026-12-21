import { DEMO_MODE } from "@/lib/services";
import { requirePage } from "@/server/account";
import type { Organization } from "@/server/accounts/core";
import { supabaseGateway } from "@/server/accounts/gateway";
import { AccountsClient } from "./AccountsClient";
import { DemoAccounts } from "./DemoAccounts";

export default async function AccountsPage() {
  if (DEMO_MODE) return <DemoAccounts />;
  const me = await requirePage("staff"); // chặn ở máy chủ trước khi gửi trang
  const orgs = await (await supabaseGateway()).rpc<Organization[]>("account_organizations");
  return <AccountsClient myId={me.id} isAdmin={me.roles.includes("system_admin")} orgs={orgs} />;
}
