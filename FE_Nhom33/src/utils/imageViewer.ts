export interface ImageViewerState {
  open: boolean;
  urls: string[];
  index: number;
}

let state: ImageViewerState = { open: false, urls: [], index: 0 };
const listeners = new Set<() => void>();

const emit = () => {
  listeners.forEach((listener) => listener());
};

export const subscribeImageViewer = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getImageViewerSnapshot = () => state;

export const openImageViewer = (urls: string[], index = 0) => {
  const list = (Array.isArray(urls) ? urls : [urls]).filter(Boolean);
  if (list.length === 0) return;
  const safeIndex = Math.min(Math.max(index, 0), list.length - 1);
  state = { open: true, urls: list, index: safeIndex };
  emit();
};

export const closeImageViewer = () => {
  if (!state.open) return;
  state = { ...state, open: false };
  emit();
};

export const setImageViewerIndex = (index: number) => {
  if (!state.open || state.urls.length === 0) return;
  const safeIndex = Math.min(Math.max(index, 0), state.urls.length - 1);
  if (safeIndex === state.index) return;
  state = { ...state, index: safeIndex };
  emit();
};
