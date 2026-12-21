import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

/** Lớp chặn đầu tiên: làm mới phiên, đuổi khách chưa đăng nhập. Quyền chi tiết kiểm tra ở trang và CSDL. */
export async function proxy(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") return NextResponse.next();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return NextResponse.redirect(new URL("/dang-nhap", request.url));
  return response;
}

export const config = { matcher: ["/quan-tri/:path*", "/thi-sinh/:path*", "/cuoc-thi/:path*", "/gioi-thieu/:path*", "/lam-bai/:path*", "/ket-qua/:path*", "/xep-hang", "/doi-mat-khau"] };
