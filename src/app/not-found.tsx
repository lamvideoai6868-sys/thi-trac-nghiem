import { LinkButton } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <h1 className="mb-4 text-2xl font-bold">Không tìm thấy trang</h1>
      <LinkButton href="/">Về trang chủ</LinkButton>
    </div>
  );
}
