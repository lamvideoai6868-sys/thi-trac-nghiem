"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Kind = "success" | "error" | "info";
const ToastContext = createContext<(kind: Kind, message: string) => void>(() => {});
export const useToast = () => useContext(ToastContext);

const look: Record<Kind, string> = { success: "bg-emerald-700", error: "bg-brand-700", info: "bg-stone-800" };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<{ id: number; kind: Kind; message: string }[]>([]);
  const push = useCallback((kind: Kind, message: string) => {
    const id = Date.now() + Math.random();
    setItems((list) => [...list, { id, kind, message }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 4000);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:left-auto sm:items-end">
        {items.map((t) => <p key={t.id} className={`rounded-lg px-4 py-3 text-sm font-semibold text-white shadow-lg ${look[t.kind]}`}>{t.message}</p>)}
      </div>
    </ToastContext.Provider>
  );
}
