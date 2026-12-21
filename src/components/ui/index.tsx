import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { Button } from "./Button";

export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-xl border border-stone-200 bg-white p-4 sm:p-6 ${className}`}>{children}</section>
);

export const PageHeader = ({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-2xl font-extrabold text-balance sm:text-3xl">{title}</h1>
      {description && <p className="mt-1 text-stone-600">{description}</p>}
    </div>
    {actions}
  </div>
);

const tones = { green: "bg-emerald-100 text-emerald-800", amber: "bg-amber-100 text-amber-900", gray: "bg-stone-200 text-stone-700", red: "bg-brand-100 text-brand-700" };
export const Badge = ({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) => (
  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>
);

const control = "mt-1 block min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base";
export const Field = ({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) => (
  <label className="block text-sm font-semibold">{label}<input className={control} {...props} /></label>
);
export const Select = ({ label, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) => (
  <label className="block text-sm font-semibold">{label}<select className={control} {...props}>{children}</select></label>
);

export const Loading = ({ label = "Đang tải dữ liệu" }: { label?: string }) => (
  <div role="status" className="flex items-center justify-center gap-3 py-16 text-stone-600">
    <span className="size-6 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" />
    {label}…
  </div>
);

export const ErrorBox = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-brand-600 bg-brand-50 p-4 text-brand-700">
    <span>{message}</span>
    {onRetry && <Button variant="danger" onClick={onRetry}>Thử lại</Button>}
  </div>
);

export const Empty = ({ children }: { children: ReactNode }) => <p className="py-10 text-center text-stone-600">{children}</p>;

export const Stat = ({ label, value }: { label: string; value: ReactNode }) => (
  <Card><p className="text-sm text-stone-600">{label}</p><p className="mt-1 text-3xl font-extrabold tabular-nums">{value}</p></Card>
);

export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-stone-100 text-stone-700">
          <tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-stone-200">{r.map((c, j) => <td key={j} className="px-4 py-3">{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
