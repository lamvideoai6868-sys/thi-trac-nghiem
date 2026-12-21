import "server-only"; // tệp này bị cấm đưa xuống trình duyệt
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

/** Khóa bí mật bỏ qua RLS. Chỉ dùng SAU KHI đã kiểm tra quyền của người gọi. */
export function adminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Thiếu SUPABASE_SECRET_KEY trên máy chủ.");
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
