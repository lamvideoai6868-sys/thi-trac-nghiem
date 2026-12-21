"use client";
import { useCallback, useEffect, useState } from "react";

/** Gói một lời gọi dữ liệu thành ba trạng thái: đang tải, lỗi, có dữ liệu. */
export function useAsync<T>(load: () => Promise<T>, key = "") {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let live = true;
    setState({ loading: true });
    load().then(
      (data) => live && setState({ data, loading: false }),
      (e: Error) => live && setState({ error: e.message, loading: false }),
    );
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, turn]);
  const retry = useCallback(() => setTurn((t) => t + 1), []);
  return { ...state, retry };
}
