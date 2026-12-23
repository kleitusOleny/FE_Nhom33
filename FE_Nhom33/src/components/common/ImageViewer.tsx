import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  closeImageViewer,
  getImageViewerSnapshot,
  setImageViewerIndex,
  subscribeImageViewer,
} from "@/utils/imageViewer";
import { downloadAttachment, getFileNameFromUrl } from "@/services/storageService";

const VIDEO_EXTENSIONS = ["mp4", "webm", "mov", "m4v", "avi", "mkv", "ogv"];

const isVideoUrl = (url: string) => {
  const clean = url.split("?")[0].split("#")[0];
  const extension = clean.slice(clean.lastIndexOf(".") + 1).toLowerCase();
  return VIDEO_EXTENSIONS.includes(extension);
};

/**
 * Tên hiển thị của ảnh: lấy từ đoạn cuối URL. Nhiều CDN trả về URL dạng
 * `.../800/600` hoặc không có tên nên khi chỉ còn một con số (hoặc fallback
 * "attachment") thì ẩn tiêu đề thay vì hiện "600".
 */
const getDisplayTitle = (url: string): string => {
  const name = getFileNameFromUrl(url);
  if (name === "attachment" || /^\d+(x\d+)?$/.test(name)) return "";
  return name;
};

/**
 * Trình xem ảnh/video toàn màn hình: zoom, kéo ảnh, chuyển ảnh, tải xuống.
 * Mở bằng `openImageViewer(urls, index)` từ bất kỳ component nào.
 */
export function ImageViewer() {
  const viewer = useSyncExternalStore(
    subscribeImageViewer,
    getImageViewerSnapshot,
    getImageViewerSnapshot
  );

  const [zoomState, setZoomState] = useState({ index: viewer.index, scale: 1 });
  const [downloading, setDownloading] = useState(false);
  const dragConstraintsRef = useRef<HTMLDivElement>(null);

  const currentUrl = viewer.urls[viewer.index] ?? "";
  const isVideo = currentUrl ? isVideoUrl(currentUrl) : false;
  const displayTitle = currentUrl ? getDisplayTitle(currentUrl) : "";
  const total = viewer.urls.length;
  const hasPrev = viewer.index > 0;
  const hasNext = viewer.index < total - 1;

  // Zoom tự đặt lại khi chuyển ảnh (không dùng setState trong effect)
  const scale = zoomState.index === viewer.index ? zoomState.scale : 1;

  const applyScale = useCallback(
    (next: number | ((value: number) => number)) => {
      setZoomState((previous) => {
        const base = previous.index === viewer.index ? previous.scale : 1;
        return {
          index: viewer.index,
          scale: typeof next === "function" ? next(base) : next,
        };
      });
    },
    [viewer.index]
  );

  const resetZoom = useCallback(() => applyScale(1), [applyScale]);

  const goPrev = useCallback(() => {
    setImageViewerIndex(viewer.index - 1);
  }, [viewer.index]);

  const goNext = useCallback(() => {
    setImageViewerIndex(viewer.index + 1);
  }, [viewer.index]);

  useEffect(() => {
    if (!viewer.open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeImageViewer();
      if (event.key === "ArrowLeft") goPrev();
      if (event.key === "ArrowRight") goNext();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [viewer.open, goPrev, goNext]);

  const handleDownload = async () => {
    if (!currentUrl) return;
    setDownloading(true);
    try {
      await downloadAttachment(currentUrl, getFileNameFromUrl(currentUrl));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <AnimatePresence>
      {viewer.open && currentUrl && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[1800] flex flex-col bg-black/95 select-none"
          onClick={() => closeImageViewer()}
        >
          {/* Thanh tiêu đề tối mờ: icon trắng đọc được trên cả ảnh sáng */}
          <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-black/60 px-4 py-3 text-white backdrop-blur-sm">
            <div className="flex min-w-0 items-center gap-2">
              {displayTitle && (
                <p className="min-w-0 truncate text-sm font-medium">{displayTitle}</p>
              )}
              {total > 1 && (
                <span className="shrink-0 text-xs text-white/60">
                  {viewer.index + 1} / {total}
                </span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {!isVideo && (
                <>
                  <button
                    type="button"
                    title="Thu nhỏ"
                    onClick={(event) => {
                      event.stopPropagation();
                      applyScale((value) => Math.max(1, value / 1.5));
                    }}
                    className="cursor-pointer rounded-full p-2 transition hover:bg-white/15"
                  >
                    <ZoomOut size={18} />
                  </button>
                  <button
                    type="button"
                    title="Phóng to"
                    onClick={(event) => {
                      event.stopPropagation();
                      applyScale((value) => Math.min(5, value * 1.5));
                    }}
                    className="cursor-pointer rounded-full p-2 transition hover:bg-white/15"
                  >
                    <ZoomIn size={18} />
                  </button>
                  {scale > 1 && (
                    <button
                      type="button"
                      title="Về kích thước gốc"
                      onClick={(event) => {
                        event.stopPropagation();
                        resetZoom();
                      }}
                      className="cursor-pointer rounded-full p-2 transition hover:bg-white/15"
                    >
                      <RotateCcw size={18} />
                    </button>
                  )}
                </>
              )}
              <button
                type="button"
                title="Tải xuống"
                disabled={downloading}
                onClick={(event) => {
                  event.stopPropagation();
                  void handleDownload();
                }}
                className="cursor-pointer rounded-full p-2 transition hover:bg-white/15 disabled:opacity-50"
              >
                <Download size={18} />
              </button>
              <button
                type="button"
                title="Đóng (Esc)"
                onClick={(event) => {
                  event.stopPropagation();
                  closeImageViewer();
                }}
                className="cursor-pointer rounded-full p-2 transition hover:bg-white/15"
              >
                <X size={22} />
              </button>
            </div>
          </div>

          <div
            ref={dragConstraintsRef}
            className="relative flex flex-1 items-center justify-center overflow-hidden px-4"
            onClick={(event) => event.stopPropagation()}
          >
            {hasPrev && (
              <button
                type="button"
                aria-label="Ảnh trước"
                onClick={goPrev}
                className="absolute left-2 z-10 cursor-pointer rounded-full bg-black/40 p-2 text-white transition hover:bg-black/70 sm:left-6"
              >
                <ChevronLeft size={30} />
              </button>
            )}

            {isVideo ? (
              <video
                key={currentUrl}
                src={currentUrl}
                controls
                autoPlay
                className="max-h-[80vh] max-w-full rounded-lg bg-black"
              />
            ) : (
              <motion.img
                key={currentUrl}
                src={currentUrl}
                alt={getFileNameFromUrl(currentUrl)}
                drag={scale > 1}
                dragConstraints={dragConstraintsRef}
                dragElastic={0.15}
                onClick={() => applyScale((value) => (value === 1 ? 2.5 : 1))}
                style={{ scale }}
                className={`max-h-[80vh] max-w-full rounded-lg object-contain ${
                  scale > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
                }`}
              />
            )}

            {hasNext && (
              <button
                type="button"
                aria-label="Ảnh sau"
                onClick={goNext}
                className="absolute right-2 z-10 cursor-pointer rounded-full bg-black/40 p-2 text-white transition hover:bg-black/70 sm:right-6"
              >
                <ChevronRight size={30} />
              </button>
            )}
          </div>

          {total > 1 && (
            <div
              className="flex gap-2 overflow-x-auto border-t border-white/10 bg-black/60 px-4 py-3"
              onClick={(event) => event.stopPropagation()}
            >
              {viewer.urls.map((url, index) => (
                <button
                  key={`${url}-${index}`}
                  type="button"
                  onClick={() => setImageViewerIndex(index)}
                  className={`h-14 w-14 shrink-0 overflow-hidden rounded-md border-2 transition ${
                    index === viewer.index
                      ? "border-indigo-400 opacity-100"
                      : "border-transparent opacity-50 hover:opacity-90"
                  }`}
                >
                  <img
                    src={url}
                    alt={`preview-${index}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <p className="border-t border-white/10 bg-black/60 py-2 text-center text-[11px] text-white/70">
            Nhấn vào ảnh để zoom, kéo để di chuyển, dùng ← → để chuyển ảnh, Esc để đóng
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
