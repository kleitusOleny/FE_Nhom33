import { useCallback, useEffect, useRef, useState } from "react";
import { Clock4, Film, Loader2, Search, TriangleAlert, X } from "lucide-react";
import {
    GIPHY_PAGE_SIZE,
    fetchGifsByKeyword,
    fetchTrendingGifs,
    type GiphyGif,
} from "@/services/giphyService";

type GifTab = "trending" | "search" | "recent";

const RECENT_KEY = "gif_recent_v1";
const RECENT_LIMIT = 18;

interface RecentGif {
    url: string;
    preview: string;
}

const loadRecent = (): RecentGif[] => {
    try {
        const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
        if (!Array.isArray(parsed)) return [];
        return parsed.filter(
            (item): item is RecentGif =>
                Boolean(item) && typeof item.url === "string" && typeof item.preview === "string"
        );
    } catch {
        return [];
    }
};

const saveRecent = (items: RecentGif[]) => {
    try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(items));
    } catch {
        // bỏ qua lỗi dung lượng
    }
};

// Cache theo từng trang để không gọi lại API khi chuyển tab
const pageCache = new Map<string, GiphyGif[]>();

export default function GifPicker({
    onSelect,
    onClose,
}: {
    onSelect: (gifUrl: string) => void;
    onClose: () => void;
}) {
    const [tab, setTab] = useState<GifTab>("trending");
    const [query, setQuery] = useState("");
    const [debouncedQuery, setDebouncedQuery] = useState("");
    const [gifs, setGifs] = useState<GiphyGif[]>([]);
    const [recent, setRecent] = useState<RecentGif[]>(loadRecent);
    const [offset, setOffset] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const requestIdRef = useRef(0);
    const stateRef = useRef({ gifs, offset, hasMore, loading });

    useEffect(() => {
        stateRef.current = { gifs, offset, hasMore, loading };
    }, [gifs, offset, hasMore, loading]);

    // Debounce ô tìm kiếm
    useEffect(() => {
        const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 400);
        return () => window.clearTimeout(timer);
    }, [query]);

    const searchTerm = debouncedQuery;
    const isSearchTab = tab === "search";
    const isRecentTab = tab === "recent";
    const canFetch = !isRecentTab && (!isSearchTab || searchTerm.length > 0);

    const loadPage = useCallback(
        async (nextOffset: number, replace: boolean) => {
            const cacheKey = `${isSearchTab ? `s:${searchTerm}` : "trending"}:${nextOffset}`;
            const cached = pageCache.get(cacheKey);

            if (cached) {
                setGifs((prev) => (replace ? cached : [...prev, ...cached]));
                setOffset(nextOffset + cached.length);
                setHasMore(cached.length >= GIPHY_PAGE_SIZE);
                setError("");
                return;
            }

            const requestId = ++requestIdRef.current;
            setLoading(true);
            setError("");

            try {
                const page = isSearchTab
                    ? await fetchGifsByKeyword(searchTerm, nextOffset)
                    : await fetchTrendingGifs(nextOffset);

                if (requestId !== requestIdRef.current) return;

                pageCache.set(cacheKey, page);

                if (replace) {
                    setGifs(page);
                } else {
                    setGifs((prev) => {
                        const ids = new Set(prev.map((gif) => gif.id));
                        return [...prev, ...page.filter((gif) => !ids.has(gif.id))];
                    });
                }
                setOffset(nextOffset + page.length);
                setHasMore(page.length >= GIPHY_PAGE_SIZE);
            } catch (err) {
                if (requestId === requestIdRef.current) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Không tải được GIF. Vui lòng thử lại."
                    );
                    setHasMore(false);
                }
            } finally {
                if (requestId === requestIdRef.current) setLoading(false);
            }
        },
        [isSearchTab, searchTerm]
    );

    // Đặt lại danh sách mỗi khi đổi tab hoặc từ khoá
    const resetList = useCallback(() => {
        setGifs([]);
        setOffset(0);
        setHasMore(true);
        setError("");
    }, []);

    useEffect(() => {
        if (!canFetch) return;
        // Hoãn một nhịp để gộp các lần đổi tab/từ khoá liên tiếp thành một lần gọi API
        const timer = window.setTimeout(() => {
            void loadPage(0, true);
        }, 0);
        return () => window.clearTimeout(timer);
    }, [canFetch, loadPage]);

    // Cuộn gần cuối danh sách thì tải trang kế tiếp
    const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
        if (isRecentTab) return;
        const el = event.currentTarget;
        if (el.scrollTop + el.clientHeight < el.scrollHeight - 120) return;

        const { gifs: current, offset: currentOffset, hasMore: more, loading: busy } =
            stateRef.current;
        if (busy || !more || current.length === 0) return;
        void loadPage(currentOffset, false);
    };

    const pickGif = (url: string, preview: string) => {
        const nextRecent: RecentGif[] = [
            { url, preview },
            ...recent.filter((item) => item.url !== url),
        ].slice(0, RECENT_LIMIT);
        setRecent(nextRecent);
        saveRecent(nextRecent);
        onSelect(url);
        onClose();
    };

    const activeTabClass =
        "flex-1 rounded-lg bg-indigo-600 px-2 py-1.5 text-xs font-medium text-white sm:text-sm";
    const idleTabClass =
        "flex-1 rounded-lg px-2 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 cursor-pointer sm:text-sm";

    const renderGrid = () => {
        if (isRecentTab) {
            if (recent.length === 0) {
                return (
                    <div className="flex h-full flex-col items-center justify-center gap-1.5 text-sm text-gray-400">
                        <Clock4 size={22} />
                        <span>Chưa có GIF nào đã dùng</span>
                    </div>
                );
            }
            return (
                <div className="grid grid-cols-2 gap-2">
                    {recent.map((item) => (
                        <button
                            key={item.url}
                            type="button"
                            onClick={() => pickGif(item.url, item.preview)}
                            className="group relative aspect-square overflow-hidden rounded-lg bg-gray-100 cursor-pointer"
                        >
                            <img
                                src={item.preview}
                                alt="GIF gần đây"
                                loading="lazy"
                                className="h-full w-full object-cover transition group-hover:scale-105"
                            />
                        </button>
                    ))}
                </div>
            );
        }

        if (!canFetch) {
            return (
                <div className="flex h-full flex-col items-center justify-center gap-1.5 text-sm text-gray-400">
                    <Search size={22} />
                    <span>Nhập từ khoá để tìm GIF</span>
                </div>
            );
        }

        if (error) {
            return (
                <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-sm text-red-500">
                    <TriangleAlert size={22} />
                    <span>{error}</span>
                    <button
                        type="button"
                        onClick={() => void loadPage(0, true)}
                        className="cursor-pointer rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                        Thử lại
                    </button>
                </div>
            );
        }

        if (gifs.length === 0 && loading) {
            return (
                <div className="grid h-full grid-cols-2 content-start gap-2">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <div key={index} className="h-24 animate-pulse rounded-lg bg-gray-100" />
                    ))}
                </div>
            );
        }

        if (gifs.length === 0) {
            return (
                <div className="flex h-full items-center justify-center text-sm text-gray-400">
                    Không tìm thấy GIF nào
                </div>
            );
        }

        return (
            <div className="grid grid-cols-2 gap-2">
                {gifs.map((gif) => (
                    <button
                        key={gif.id}
                        type="button"
                        title={gif.title}
                        onClick={() => pickGif(gif.url, gif.preview)}
                        className="group relative aspect-square overflow-hidden rounded-lg bg-gray-100 cursor-pointer"
                    >
                        <img
                            src={gif.preview}
                            alt={gif.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition group-hover:scale-105"
                        />
                    </button>
                ))}
            </div>
        );
    };

    return (
        <div className="absolute bottom-full right-0 z-50 mb-3 flex w-90 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white text-gray-800 shadow-xl">
            <div className="relative flex items-center justify-center border-b border-gray-200 px-3 py-2">
                <p className="flex items-center gap-1.5 text-base font-semibold">
                    <Film size={18} className="text-indigo-600" />
                    GIF
                </p>
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute right-2 cursor-pointer rounded-md p-1 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
                    aria-label="Đóng"
                >
                    <X size={18} />
                </button>
            </div>

            <div className="flex gap-2 border-b border-gray-100 px-3 py-2">
                <button
                    type="button"
                    className={tab === "trending" ? activeTabClass : idleTabClass}
                    onClick={() => {
                        if (tab === "trending") return;
                        resetList();
                        setTab("trending");
                    }}
                >
                    Phổ biến
                </button>
                <button
                    type="button"
                    className={tab === "search" ? activeTabClass : idleTabClass}
                    onClick={() => {
                        if (tab === "search") return;
                        resetList();
                        setTab("search");
                    }}
                >
                    Tìm kiếm
                </button>
                <button
                    type="button"
                    className={tab === "recent" ? activeTabClass : idleTabClass}
                    onClick={() => setTab("recent")}
                >
                    Gần đây
                </button>
            </div>

            {isSearchTab && (
                <div className="flex items-center gap-2 border-b border-gray-100 px-3 py-2">
                    <div className="flex w-full items-center gap-1.5 rounded-lg border border-gray-300 px-2.5 py-1.5 focus-within:border-indigo-500">
                        <Search size={15} className="shrink-0 text-gray-400" />
                        <input
                            type="search"
                            autoFocus
                            maxLength={60}
                            placeholder="Tìm GIF..."
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            className="w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
                        />
                    </div>
                </div>
            )}

            <div className="h-72 overflow-y-auto p-2" onScroll={handleScroll}>
                {renderGrid()}

                {canFetch && !error && gifs.length > 0 && (
                    <div className="flex justify-center py-3">
                        {loading ? (
                            <Loader2 size={18} className="animate-spin text-indigo-500" />
                        ) : hasMore ? (
                            <span className="text-xs text-gray-400">Cuộn để tải thêm</span>
                        ) : (
                            <span className="text-xs text-gray-300">Đã hết GIF</span>
                        )}
                    </div>
                )}
            </div>

            <div className="border-t border-gray-100 px-3 py-1.5 text-right text-[10px] text-gray-400">
                Nguồn: GIPHY
            </div>
        </div>
    );
}
