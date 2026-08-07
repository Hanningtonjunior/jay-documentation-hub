"use client";

import * as React from "react";
import type {
  ToastActionElement,
  ToastProps,
} from "@/components/ui/toast";

type ToastRecord = ToastProps & {
  id: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: ToastActionElement;
};

type ToastInput = Omit<ToastRecord, "id">;
type ToastState = { toasts: ToastRecord[] };

let nextId = 0;
let memoryState: ToastState = { toasts: [] };
const listeners = new Set<(state: ToastState) => void>();

function publish(toasts: ToastRecord[]) {
  memoryState = { toasts };
  listeners.forEach((listener) => listener(memoryState));
}

function dismiss(id?: string) {
  publish(id ? memoryState.toasts.filter((item) => item.id !== id) : []);
}

export function toast(input: ToastInput) {
  const id = String(++nextId);
  const record: ToastRecord = {
    ...input,
    id,
    open: true,
    onOpenChange(open) {
      input.onOpenChange?.(open);
      if (!open) dismiss(id);
    },
  };

  publish([record, ...memoryState.toasts].slice(0, 3));

  return {
    id,
    dismiss: () => dismiss(id),
    update: (updates: Partial<ToastInput>) => {
      publish(memoryState.toasts.map((item) => (
        item.id === id ? { ...item, ...updates } : item
      )));
    },
  };
}

export function useToast() {
  const [state, setState] = React.useState(memoryState);

  React.useEffect(() => {
    listeners.add(setState);
    return () => {
      listeners.delete(setState);
    };
  }, []);

  return {
    ...state,
    toast,
    dismiss,
  };
}
