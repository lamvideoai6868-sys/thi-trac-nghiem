import type { ExamQuestion } from "@/lib/types";

export function QuestionView({ question, index, total, selected, onSelect }: { question: ExamQuestion; index: number; total: number; selected?: string; onSelect: (optionId: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-4 text-lg font-bold">
        <span className="mb-1 block text-sm font-semibold text-stone-500">Câu {index + 1} trên {total}</span>
        {question.text}
      </legend>
      <div className="flex flex-col gap-3">
        {question.options.map((o, i) => {
          const on = selected === o.id;
          return (
            <label key={o.id} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 p-3 ${on ? "border-brand-600 bg-brand-50" : "border-stone-200 bg-white hover:border-stone-400"}`}>
              <input type="radio" name={question.id} checked={on} onChange={() => onSelect(o.id)} className="peer sr-only" />
              <span className={`grid size-9 shrink-0 place-items-center rounded-full border-2 border-brand-600 font-bold peer-focus-visible:ring-4 peer-focus-visible:ring-gold-400 ${on ? "bg-brand-600 text-white" : "text-brand-600"}`}>{"ABCD"[i]}</span>
              <span>{o.text}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
