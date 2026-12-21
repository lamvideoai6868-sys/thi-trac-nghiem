"use client";
import { ErrorBox } from "@/components/ui";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <ErrorBox message="Trang gặp lỗi ngoài dự kiến." onRetry={reset} />;
}
