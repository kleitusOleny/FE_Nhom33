import type { ToastType } from "@/types/Toaster";

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

type Listener = (item: ToastItem) => void;

const listeners = new Set<Listener>();
let counter = 0;

const notify = (message: string, type: ToastType) => {
  if (!message) return;
  const item: ToastItem = {
    id: `${Date.now()}-${counter++}`,
    message,
    type,
  };
  listeners.forEach((listener) => listener(item));
};

/** Gọi toast từ bất kỳ đâu: toast.success("..."), toast.error("..."), v.v. */
export const toast = {
  show: (message: string, type: ToastType = "info") => notify(message, type),
  success: (message: string) => notify(message, "success"),
  error: (message: string) => notify(message, "error"),
  warning: (message: string) => notify(message, "warning"),
  info: (message: string) => notify(message, "info"),
  reconnect: (message: string) => notify(message, "reconnect"),
};

export const subscribeToast = (listener: Listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
