export interface LinkPreviewData {
    url: string;
    title: string;
    description: string;
    image?: string;
    siteName?: string;
    favicon?: string;
}

const previewCache = new Map<string, LinkPreviewData | null>();
const pendingRequests = new Map<string, Promise<LinkPreviewData | null>>();

/** Số lượng preview tối đa hiển thị cho mỗi tin nhắn. */
export const MAX_PREVIEWS_PER_MESSAGE = 3;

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
    if (previewCache.has(url)) {
        return previewCache.get(url) ?? null;
    }

    const existing = pendingRequests.get(url);
    if (existing) return existing;

    const request = (async (): Promise<LinkPreviewData | null> => {
        try {
            const microlinkKey = (import.meta.env.VITE_MICROLINK_KEY ?? "").trim();
            const endpoint = new URL("https://api.microlink.io/");
            endpoint.searchParams.set("url", url);
            if (microlinkKey) endpoint.searchParams.set("key", microlinkKey);

            const res = await fetch(endpoint.toString());
            if (!res.ok) {
                previewCache.set(url, null);
                return null;
            }

            const json = await res.json();
            const d = json?.data;
            if (json?.status !== "success" || !d) {
                previewCache.set(url, null);
                return null;
            }

            const title = typeof d.title === "string" ? d.title.trim() : "";
            const description = typeof d.description === "string" ? d.description.trim() : "";
            const image = typeof d.image?.url === "string" ? d.image.url : undefined;

            if (!title && !description && !image) {
                previewCache.set(url, null);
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
            previewCache.set(url, result);
            return result;
        } catch {
            return null;
        } finally {
            pendingRequests.delete(url);
        }
    })();

    pendingRequests.set(url, request);
    return request;
};
