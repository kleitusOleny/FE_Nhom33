export interface LinkPreviewData {
    url: string;
    title: string;
    description: string;
    image?: string;
    siteName?: string;
    favicon?: string;
}

type CacheEntry = { status: "success" | "failed"; data: LinkPreviewData | null; doNotRetry: boolean };
const previewCache = new Map<string, CacheEntry>();
const pendingRequests = new Map<string, Promise<LinkPreviewData | null>>();

/** Số lượng preview tối đa hiển thị cho mỗi tin nhắn. */
export const MAX_PREVIEWS_PER_MESSAGE = 3;

/** Các đuôi file media không cần preview (đã render dưới dạng media bubble). */
const MEDIA_EXTENSIONS = new Set([
    // Images
    "jpg", "jpeg", "png", "gif", "webp", "avif", "svg", "bmp", "ico",
    // Videos
    "mp4", "webm", "mov", "m4v",
    // Audio
    "mp3", "wav", "ogg", "m4a",
    // Documents
    "pdf", "zip", "rar", "7z", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "csv", "txt",
]);

/** Các host CDN tệp đính kèm đã biết của ứng dụng — preview không cần thiết. */
const ATTACHMENT_CDN_HOSTS = new Set([
    "res.cloudinary.com",
    "cloudinary.com",
]);

/** Host không thể preview (trả về 429/403/không hỗ trợ OG tags). */
const NON_PREVIEWABLE_HOSTS = new Set([
    "api.microlink.io", // self-reference
]);

/** Kiểm tra URL có nên preview hay không.
 *  Trả về false cho: media extensions, attachment CDN hosts, known non-previewable hosts.
 */
export const isPreviewableUrl = (url: string): boolean => {
    try {
        const parsed = new URL(url);
        const pathname = parsed.pathname.toLowerCase();
        const hostname = parsed.hostname.toLowerCase();

        // Skip attachment CDN hosts
        if (ATTACHMENT_CDN_HOSTS.has(hostname)) return false;

        // Skip known non-previewable hosts
        if (NON_PREVIEWABLE_HOSTS.has(hostname)) return false;

        // Skip by file extension in pathname
        const ext = pathname.split(".").pop()?.split("?")[0]?.split("#")[0] ?? "";
        if (ext && MEDIA_EXTENSIONS.has(ext)) return false;

        return true;
    } catch {
        return false;
    }
};

/** Giới hạn đồng thời toàn cục (tránh flood network). */
const MAX_CONCURRENT_PREVIEWS = 5;
let activePreviewCount = 0;
const previewQueue: Array<() => void> = [];

const runWithConcurrencyLimit = async <T,>(fn: () => Promise<T>): Promise<T> => {
    if (activePreviewCount >= MAX_CONCURRENT_PREVIEWS) {
        await new Promise<void>((resolve) => previewQueue.push(resolve));
    }
    activePreviewCount++;
    try {
        return await fn();
    } finally {
        activePreviewCount--;
        const next = previewQueue.shift();
        if (next) next();
    }
};

const normalizeUrl = (candidate: string): string | null => {
    const cleaned = candidate.replace(/[.,;!?]+$/, "");
    try {
        const parsed = new URL(cleaned);
        return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : null;
    } catch {
        return null;
    }
};

export const extractFirstUrl = (text: string): string | null => {
    if (!text) return null;

    const mdMatch = text.match(/\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/i);
    const rawMatch = text.match(/https?:\/\/[^\s<>"'`)\]]+/i);
    const candidate = mdMatch?.[1] ?? rawMatch?.[0];
    if (!candidate) return null;

    return normalizeUrl(candidate);
};

/** Lấy tối đa `limit` URL duy nhất trong nội dung tin nhắn (hỗ trợ cả link markdown). */
export const extractUrls = (
    text: string,
    limit = MAX_PREVIEWS_PER_MESSAGE
): string[] => {
    if (!text || limit <= 0) return [];

    const candidates: string[] = [];
    const markdownPattern = /\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/gi;
    let match: RegExpExecArray | null;
    while ((match = markdownPattern.exec(text)) !== null) {
        candidates.push(match[1]);
    }

    const withoutMarkdown = text.replace(markdownPattern, " ");
    const rawPattern = /https?:\/\/[^\s<>"'`)\]]+/gi;
    while ((match = rawPattern.exec(withoutMarkdown)) !== null) {
        candidates.push(match[0]);
    }

    const urls: string[] = [];
    for (const candidate of candidates) {
        const url = normalizeUrl(candidate);
        if (!url) continue;
        if (urls.includes(url)) continue;
        urls.push(url);
        if (urls.length >= limit) break;
    }

    return urls;
};

export const fetchLinkPreview = async (
    url: string
): Promise<LinkPreviewData | null> => {
    // Skip non-previewable URLs early (media files, attachment CDNs, known bad hosts)
    if (!isPreviewableUrl(url)) {
        return null;
    }

    // Check cache (includes both success and failure entries)
    const cached = previewCache.get(url);
    if (cached) {
        if (cached.doNotRetry) return null; // permanently failed (429/5xx)
        return cached.data;
    }

    const existing = pendingRequests.get(url);
    if (existing) return existing;

    const request = (async (): Promise<LinkPreviewData | null> => {
        return runWithConcurrencyLimit(async () => {
            try {
                const microlinkKey = (import.meta.env.VITE_MICROLINK_KEY ?? "").trim();
                const endpoint = new URL("https://api.microlink.io/");
                endpoint.searchParams.set("url", url);
                if (microlinkKey) endpoint.searchParams.set("key", microlinkKey);

                const res = await fetch(endpoint.toString());

                // Handle rate limiting and server errors — mark as doNotRetry
                if (!res.ok) {
                    const doNotRetry = res.status === 429 || res.status >= 500;
                    previewCache.set(url, { status: "failed", data: null, doNotRetry });
                    return null;
                }

                const json = await res.json();
                const d = json?.data;
                if (json?.status !== "success" || !d) {
                    previewCache.set(url, { status: "failed", data: null, doNotRetry: false });
                    return null;
                }

                const title = typeof d.title === "string" ? d.title.trim() : "";
                const description = typeof d.description === "string" ? d.description.trim() : "";
                const image = typeof d.image?.url === "string" ? d.image.url : undefined;

                if (!title && !description && !image) {
                    previewCache.set(url, { status: "failed", data: null, doNotRetry: false });
                    return null;
                }

                const result: LinkPreviewData = {
                    url: typeof d.url === "string" ? d.url : url,
                    title: title || new URL(url).hostname,
                    description,
                    image,
                    siteName: typeof d.publisher === "string" ? d.publisher : new URL(url).hostname,
                    favicon: typeof d.logo?.url === "string" ? d.logo.url : undefined,
                };
                previewCache.set(url, { status: "success", data: result, doNotRetry: false });
                return result;
            } catch {
                previewCache.set(url, { status: "failed", data: null, doNotRetry: false });
                return null;
            } finally {
                pendingRequests.delete(url);
            }
        });
    })();

    pendingRequests.set(url, request);
    return request;
};
