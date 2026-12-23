import { config } from "@/config";
import { isDemoMode } from "@/services/demo/demoMode";

// ponytail: key beta công khai chỉ dùng cho demo offline; production phải cấp VITE_GIPHY_KEY.
const DEMO_KEY = "dc6zaTOxFJmzC";
const getApiKey = () => config.giphyKey || (isDemoMode() ? DEMO_KEY : "");
const BASE_URL = "https://api.giphy.com/v1/gifs";

export const GIPHY_PAGE_SIZE = 24;

export interface GiphyGif {
    id: string;
    title: string;
    /** URL dùng để gửi tin nhắn */
    url: string;
    /** URL nhẹ hơn dùng để hiển thị trong lưới */
    preview: string;
    width: number;
    height: number;
}

interface GiphyImage {
    url?: string;
    width?: string;
    height?: string;
}

interface GiphyItem {
    id?: string;
    title?: string;
    images?: {
        fixed_width?: GiphyImage;
        fixed_width_downsampled?: GiphyImage;
        original?: GiphyImage;
    };
}

const toDimension = (value?: string) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
};

const mapGif = (item: GiphyItem, index: number): GiphyGif | null => {
    const original = item.images?.original?.url;
    const preview =
        item.images?.fixed_width_downsampled?.url ||
        item.images?.fixed_width?.url ||
        original;
    if (!original || !preview) return null;

    return {
        id: item.id || `${preview}-${index}`,
        title: item.title || "GIF",
        url: original,
        preview,
        width: toDimension(
            item.images?.fixed_width_downsampled?.width || item.images?.fixed_width?.width
        ),
        height: toDimension(
            item.images?.fixed_width_downsampled?.height || item.images?.fixed_width?.height
        ),
    };
};

const requestGifs = async (
    endpoint: "trending" | "search",
    offset: number,
    query?: string
): Promise<GiphyGif[]> => {
    const apiKey = getApiKey();
    if (!apiKey) return [];

    const params = new URLSearchParams({
        api_key: apiKey,
        limit: String(GIPHY_PAGE_SIZE),
        offset: String(offset),
        rating: "pg-13",
        lang: "vi",
    });
    if (endpoint === "search" && query) params.set("q", query);

    const response = await fetch(`${BASE_URL}/${endpoint}?${params.toString()}`);
    if (!response.ok) {
        throw new Error(
            response.status === 401 || response.status === 403
                ? "Giphy API key không hợp lệ hoặc đã hết hạn."
                : `Không tải được GIF (lỗi ${response.status}).`
        );
    }

    const json = (await response.json()) as {
        data?: GiphyItem[];
        meta?: { msg?: string; status?: number };
    };

    if (json?.meta?.status && json.meta.status >= 400) {
        throw new Error(json.meta.msg || "Giphy trả về lỗi.");
    }

    return (json.data ?? [])
        .map((item, index) => mapGif(item, index))
        .filter((item): item is GiphyGif => item !== null);
};

export const fetchTrendingGifs = (offset = 0) => requestGifs("trending", offset);

export const fetchGifsByKeyword = (query: string, offset = 0) =>
    requestGifs("search", offset, query);

/** Lấy GIF đầu tiên khớp từ khoá, dùng cho lệnh /gif trong khung soạn tin. */
export const fetchFirstGif = async (query: string): Promise<GiphyGif | null> => {
    const keyword = query.trim();
    if (!keyword) return null;
    const gifs = await fetchGifsByKeyword(keyword, 0);
    return gifs[0] ?? null;
};
