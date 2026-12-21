"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Badge, Card, Empty, ErrorBox, Field, Loading, PageHeader, Select } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { DEMO_MODE, service } from "@/lib/services";
import { useAsync } from "@/lib/useAsync";
import type { BankQuestion } from "@/lib/types";

const blank = { text: "", topic: "", level: "Dễ" as BankQuestion["level"], options: ["", "", "", ""], correct: 0 };

export default function QuestionBankPage() {
  const toast = useToast();
  const { data, error, loading, retry } = useAsync(() => service.listQuestions());
  const [list, setList] = useState<BankQuestion[]>([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<typeof blank | null>(null);
  const [formError, setFormError] = useState("");
  useEffect(() => { if (data) setList(data); }, [data]);

  const [saving, setSaving] = useState(false);
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form || saving) return;
    if (!form.text.trim() || !form.topic.trim() || form.options.some((o) => !o.trim())) return setFormError("Điền đủ câu hỏi, lĩnh vực và 4 phương án.");
    setSaving(true); setFormError("");
    try {
      await service.createQuestion({ topic: form.topic, level: form.level, text: form.text, options: form.options, correctIndex: form.correct });
      setForm(null);
      toast("success", DEMO_MODE ? "Đã thêm vào danh sách mẫu. Tải lại trang sẽ mất." : "Đã lưu và duyệt câu hỏi.");
      retry();
    } catch (err) { setFormError((err as Error).message); }
    finally { setSaving(false); }
  }
  const shown = list.filter((q) => `${q.text} ${q.topic}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <PageHeader title="Ngân hàng câu hỏi" description={`${list.length} câu hỏi`}
        actions={<div className="flex gap-2">
          <Button variant="secondary" onClick={() => toast("info", "Nhập từ Excel sẽ làm ở bước sau.")}>Nhập Excel</Button>
          <Button onClick={() => setForm(form ? null : blank)}>{form ? "Đóng biểu mẫu" : "Thêm câu hỏi"}</Button>
        </div>} />
      {form && (
        <Card className="mb-4">
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2" noValidate>
            <div className="sm:col-span-2"><Field label="Nội dung câu hỏi" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} /></div>
            <Field label="Lĩnh vực" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} />
            <Select label="Độ khó" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value as BankQuestion["level"] })}>{["Dễ", "Trung bình", "Khó"].map((l) => <option key={l}>{l}</option>)}</Select>
            {form.options.map((o, i) => <Field key={i} label={`Phương án ${"ABCD"[i]}`} value={o} onChange={(e) => setForm({ ...form, options: form.options.map((x, j) => (j === i ? e.target.value : x)) })} />)}
            <Select label="Đáp án đúng" value={form.correct} onChange={(e) => setForm({ ...form, correct: Number(e.target.value) })}>{[0, 1, 2, 3].map((i) => <option key={i} value={i}>{"ABCD"[i]}</option>)}</Select>
            {formError && <div className="sm:col-span-2"><ErrorBox message={formError} /></div>}
            <Button type="submit" className="sm:col-span-2" disabled={saving}>{saving ? "Đang lưu…" : "Lưu câu hỏi"}</Button>
          </form>
        </Card>
      )}
      <Field label="Tìm kiếm" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nội dung hoặc lĩnh vực" />
      {loading && <Loading />}
      {error && <ErrorBox message={error} onRetry={retry} />}
      {!loading && !error && shown.length === 0 && <Empty>Không có câu hỏi phù hợp.</Empty>}
      <div className="mt-4 space-y-3">
        {shown.map((q) => (
          <Card key={q.id}>
            <div className="mb-2 flex flex-wrap gap-2"><Badge tone="gray">{q.topic}</Badge><Badge tone="amber">{q.level}</Badge></div>
            <p className="font-semibold">{q.text}</p>
            <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">{q.options.map((o, i) => <li key={o.id} className={o.id === q.correctOptionId ? "font-bold text-emerald-700" : ""}>{"ABCD"[i]}. {o.text}{o.id === q.correctOptionId && " ✓"}</li>)}</ol>
          </Card>
        ))}
      </div>
    </>
  );
}
