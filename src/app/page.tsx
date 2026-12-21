"use client";
import { ContestCard } from "@/components/exam/ContestCard";
import { ErrorBox, Loading } from "@/components/ui";
import { LinkButton } from "@/components/ui/Button";
import { useSession } from "@/components/layout/Session";
import { DEMO_MODE, service } from "@/lib/services";
import { useAsync } from "@/lib/useAsync";

export default function HomePage() {
  const { user, ready } = useSession();
  // Bản thật chỉ hiện cuộc thi của người đã đăng nhập (mỗi người có danh sách riêng).
  const signedIn = DEMO_MODE || !!user;
  const { data, error, loading, retry } = useAsync(() => (signedIn ? service.listContests() : Promise.resolve([])), `${ready}-${signedIn}`);
  return (
    <>
      <section className="rounded-2xl bg-brand-900 px-6 py-10 text-white sm:px-10 sm:py-14">
        <h1 className="max-w-2xl text-3xl font-extrabold text-balance sm:text-4xl">Hiểu luật, vững nghiệp vụ</h1>
        <p className="mt-3 max-w-xl text-brand-100">Thi trắc nghiệm trực tuyến dành cho cán bộ, chiến sĩ và người được Ban tổ chức cho phép tham gia.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <LinkButton href="/cuoc-thi" variant="secondary">Xem các cuộc thi</LinkButton>
          <LinkButton href="/dang-nhap">Đăng nhập dự thi</LinkButton>
        </div>
      </section>
      <h2 className="mt-10 mb-4 text-xl font-bold">Cuộc thi đang mở</h2>
      {!signedIn && ready && <p className="rounded-xl border border-stone-200 bg-white p-4">Đăng nhập để xem các cuộc thi bạn được tham gia.</p>}
      {loading && <Loading />}
      {error && <ErrorBox message={error} onRetry={retry} />}
      <div className="grid gap-4 md:grid-cols-2">
        {data?.filter((c) => c.status === "open").map((c) => <ContestCard key={c.id} contest={c} />)}
      </div>
    </>
  );
}
