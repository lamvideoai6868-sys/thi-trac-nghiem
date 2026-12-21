"use client";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { QuestionPalette } from "@/components/exam/QuestionPalette";
import { QuestionView } from "@/components/exam/QuestionView";
import { RequireRole, useSession } from "@/components/layout/Session";
import { Card, ErrorBox, Loading } from "@/components/ui";
import { Button, LinkButton } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { formatDuration } from "@/lib/format";
import { service } from "@/lib/services";
import type { AttemptPaper } from "@/lib/types";

export default function ExamPage() {
  return <RequireRole><Exam /></RequireRole>;
}

interface Draft extends AttemptPaper { flagged: string[] }

function Exam() {
  const { id } = useParams<{ id: string }>();
  const { user } = useSession();
  const router = useRouter();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft>();
  const [error, setError] = useState("");
  const [current, setCurrent] = useState(0);
  const [left, setLeft] = useState<number>();
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState<"saved" | "saving" | "error">("saved");
  const [online, setOnline] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const loaded = useRef(false);
  const unsynced = useRef(new Set<string>());   // câu đã chọn ở máy nhưng chưa chắc đã lên máy chủ
  const draftRef = useRef<Draft>(undefined);
  draftRef.current = draft;
  const flagKey = (attemptId: string) => `flag-${user?.id}-${attemptId}`;

  // Tải lại trang chỉ KHÔI PHỤC bài đang làm; tạo lượt mới là việc của nút "Bắt đầu" ở trang giới thiệu.
  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    service.resumeAttempt(id).then(
      (a) => {
        if (!a) { toast("info", "Không còn bài đang làm. Hãy vào trang cuộc thi để xem kết quả hoặc bắt đầu lượt mới."); return router.replace(`/gioi-thieu/${id}`); }
        let flagged: string[] = [];
        try { flagged = JSON.parse(sessionStorage.getItem(flagKey(a.attemptId)) ?? "[]"); } catch {}
        setDraft({ ...a, flagged });
      },
      (e: Error) => setError(e.message),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (draft) try { sessionStorage.setItem(flagKey(draft.attemptId), JSON.stringify(draft.flagged)); } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft?.flagged]);

  // Gửi lại toàn bộ đáp án khi mạng trở lại, và định kỳ nếu còn câu chưa chắc đã lưu.
  const resync = useCallback(async () => {
    const d = draftRef.current;
    if (!d || unsynced.current.size === 0) return;
    const sent = { ...d.answers }, ids = [...unsynced.current];
    try {
      await service.syncAnswers(d.attemptId, sent);
      // chỉ bỏ dấu "chưa lưu" của những câu mà đáp án không đổi trong lúc đang gửi
      for (const q of ids) if (draftRef.current?.answers[q] === sent[q]) unsynced.current.delete(q);
      setSaving(unsynced.current.size ? "saving" : "saved");
    } catch { setSaving("error"); }
  }, []);

  useEffect(() => {
    const update = () => { setOnline(navigator.onLine); if (navigator.onLine) void resync(); };
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    const timer = setInterval(() => void resync(), 20_000);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); clearInterval(timer); };
  }, [resync]);

  const submit = useCallback(async () => {
    const d = draftRef.current;
    if (!d) return;
    setSubmitting(true); setSubmitError("");
    try {
      await service.submitAttempt(d.attemptId, d.answers);
      try { sessionStorage.removeItem(flagKey(d.attemptId)); } catch {}
      toast("success", "Đã nộp bài thành công");
      router.replace(`/ket-qua/${id}`);
    } catch (e) {
      setSubmitError((e as Error).message);
      setSubmitting(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, router, toast]);

  useEffect(() => {
    if (!draft) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((draft.deadline - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [draft?.attemptId, draft?.deadline]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (left === 0 && !submitting && !submitError) void submit();
  }, [left, submitting, submitError, submit]);

  if (error) return <div className="space-y-4"><ErrorBox message={error} /><LinkButton href={`/gioi-thieu/${id}`} variant="secondary">Quay lại</LinkButton></div>;
  if (!draft) return <Loading label="Đang tải bài làm" />;
  if (submitting) return <Loading label="Đang nộp bài" />;

  const q = draft.questions[current];
  const total = draft.questions.length;
  const unanswered = total - Object.keys(draft.answers).length;
  const timeUp = left === 0;

  async function choose(optionId: string) {
    if (timeUp) return;
    const d = draft!;
    setDraft({ ...d, answers: { ...d.answers, [q.id]: optionId } });
    unsynced.current.add(q.id);
    setSaving("saving");
    try {
      await service.saveAnswer(d.attemptId, q.id, optionId);
      // chỉ coi là đã lưu nếu giữa chừng người thi không đổi lại đáp án của câu này
      if (draftRef.current?.answers[q.id] === optionId) unsynced.current.delete(q.id);
      setSaving(unsynced.current.size ? "saving" : "saved");
    } catch { setSaving("error"); }
  }
  const toggleFlag = () => setDraft((d) => d && { ...d, flagged: d.flagged.includes(q.id) ? d.flagged.filter((x) => x !== q.id) : [...d.flagged, q.id] });

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="space-y-4">
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white p-3">
          <p className="text-sm text-stone-600" aria-live="polite">
            {!online ? "Mất kết nối. Câu trả lời đang giữ trên máy, sẽ tự gửi khi có mạng." : saving === "saving" ? "Đang lưu…" : saving === "error" ? "Chưa lưu được, sẽ tự thử lại. Đừng đóng trang." : "Đã lưu"}
          </p>
          <p role="timer" aria-label="Thời gian còn lại" className={`text-2xl font-extrabold tabular-nums ${left !== undefined && left <= 60 ? "text-brand-600" : ""}`}>{left === undefined ? "--:--" : formatDuration(left)}</p>
        </div>
        <Card>
          <QuestionView question={q} index={current} total={total} selected={draft.answers[q.id]} onSelect={choose} />
          <div className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:justify-between">
            <Button variant="secondary" disabled={current === 0} onClick={() => setCurrent(current - 1)}>Câu trước</Button>
            <Button className="order-last col-span-2 sm:order-none" variant="secondary" aria-pressed={draft.flagged.includes(q.id)} onClick={toggleFlag}>{draft.flagged.includes(q.id) ? "Bỏ đánh dấu" : "Đánh dấu xem lại"}</Button>
            <Button variant="secondary" disabled={current === total - 1} onClick={() => setCurrent(current + 1)}>Câu sau</Button>
          </div>
        </Card>
      </div>
      <Card className="space-y-5">
        <QuestionPalette questions={draft.questions} answers={draft.answers} flagged={draft.flagged} current={current} onJump={setCurrent} />
        {submitError && <ErrorBox message={submitError} onRetry={submit} />}
        {confirming ? (
          <div role="alertdialog" aria-label="Xác nhận nộp bài" className="space-y-2">
            <p className="font-semibold text-brand-700">{unanswered ? `Còn ${unanswered} câu chưa trả lời.` : "Bạn đã trả lời đủ."} Nộp bài?</p>
            <Button className="w-full" onClick={submit}>Xác nhận nộp</Button>
            <Button className="w-full" variant="secondary" onClick={() => setConfirming(false)}>Làm tiếp</Button>
          </div>
        ) : <Button className="w-full" onClick={() => setConfirming(true)}>Nộp bài</Button>}
      </Card>
    </div>
  );
}
