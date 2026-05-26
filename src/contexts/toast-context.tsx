"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

type ToastVariant = "error" | "info" | "success";

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (message: string, variant?: ToastVariant) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  success: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, variant: ToastVariant = "info") => {
      const id =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : String(Date.now());
      setItems((prev) => [...prev.slice(-2), { id, message, variant }]);
      window.setTimeout(() => dismiss(id), 4000);
    },
    [dismiss]
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      toast,
      error: (m) => toast(m, "error"),
      info: (m) => toast(m, "info"),
      success: (m) => toast(m, "success"),
    }),
    [toast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed left-0 right-0 top-0 z-[200] flex flex-col items-center gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]"
        aria-live="polite"
      >
        {items.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto max-w-md rounded-xl px-4 py-2.5 text-sm font-medium shadow-lg",
              t.variant === "error" && "bg-red-600 text-white",
              t.variant === "success" && "bg-[#00BE6E] text-white",
              t.variant === "info" && "bg-gray-900/90 text-white"
            )}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      toast: () => {},
      error: () => {},
      info: () => {},
      success: () => {},
    };
  }
  return ctx;
}

/** 非 React 环境回调（request.ts onError） */
let globalToastError: ((msg: string) => void) | null = null;
let globalToastInfo: ((msg: string) => void) | null = null;

export function bindGlobalToastError(fn: (msg: string) => void) {
  globalToastError = fn;
}

export function bindGlobalToastInfo(fn: (msg: string) => void) {
  globalToastInfo = fn;
}

export function toastErrorGlobal(message: string) {
  globalToastError?.(message);
}

export function toastInfoGlobal(message: string) {
  globalToastInfo?.(message);
}
