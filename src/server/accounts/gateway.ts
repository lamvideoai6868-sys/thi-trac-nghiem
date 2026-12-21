import "server-only";
import { adminClient } from "@/lib/supabase/admin";
import { serverClient } from "@/lib/supabase/server";
import { UserError, type Gateway } from "./core";

/** Chỉ đưa ra ngoài thông báo do CSDL của ta viết; lỗi khác ghi ở máy chủ. */
function fail(error: { code?: string; message: string }): never {
  if (error.code === "P0001" || error.code === "42501") throw new UserError(error.message);
  if (error.code === "23505" || error.code === "email_exists") throw new UserError("Mã này đã tồn tại.");
  console.error("Supabase:", error.code, error.message);
  throw new UserError("Máy chủ chưa thực hiện được. Thử lại sau.");
}

export async function supabaseGateway(): Promise<Gateway> {
  const user = await serverClient();
  return {
    async rpc<T>(fn: string, args?: Record<string, unknown>) {
      const { data, error } = await user.rpc(fn, args);
      if (error) fail(error);
      return data as T;
    },
    async createUser(email, password, createdBy) {
      const { data, error } = await adminClient().auth.admin.createUser({
        email, password, email_confirm: true, app_metadata: { provisioned_by: createdBy },
      });
      if (error) fail(error);
      return data.user!.id;
    },
    async updateUser(id, patch) {
      const { error } = await adminClient().auth.admin.updateUserById(id, patch.email ? { ...patch, email_confirm: true } : patch);
      if (error) fail(error);
    },
    async deleteUser(id) {
      const { error } = await adminClient().auth.admin.deleteUser(id);
      if (error) console.error("Không xóa được tài khoản dở dang", id, error.message);
    },
  };
}
