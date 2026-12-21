import type { ExamQuestion } from "@/lib/types";

export function QuestionPalette({ questions, answers, flagged, current, onJump }: { questions: ExamQuestion[]; answers: Record<string, string>; flagged: string[]; current: number; onJump: (i: number) => void }) {
  return (
    <div>
      <h2 className="mb-3 font-bold">Phiếu trả lời</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
        {questions.map((q, i) => {
          const done = Boolean(answers[q.id]);
          const flag = flagged.includes(q.id);
          return (
            <button key={q.id} type="button" onClick={() => onJump(i)} aria-current={i === current}
              aria-label={`Câu ${i + 1}${done ? ", đã trả lời" : ""}${flag ? ", cần xem lại" : ""}`}
              className={`aspect-square rounded-full border-2 text-sm font-bold ${done ? "border-brand-600 bg-brand-600 text-white" : "border-stone-300 bg-white"} ${flag ? "ring-4 ring-gold-400" : ""} ${i === current ? "outline-3 outline-offset-2 outline-stone-900" : ""}`}>
              {i + 1}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-stone-500">Đỏ: đã trả lời. Viền vàng: cần xem lại.</p>
    </div>
  );
}
