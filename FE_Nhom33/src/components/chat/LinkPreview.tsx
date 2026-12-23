import { useEffect, useState } from "react";
import { ExternalLink, X } from "lucide-react";
import { fetchLinkPreview, type LinkPreviewData } from "@/services/linkPreviewService";
import { isDataSaver } from "@/utils/chatAppearance";

interface LinkPreviewProps {
    url: string;
    isOwner?: boolean;
}

export function LinkPreview({ url, isOwner = false }: LinkPreviewProps) {
    const dataSaver = isDataSaver();
    const [result, setResult] = useState<{ url: string; data: LinkPreviewData | null } | null>(null);
    const [imgErrorUrl, setImgErrorUrl] = useState<string | null>(null);
    const [dismissedUrl, setDismissedUrl] = useState<string | null>(null);

    useEffect(() => {
        if (dataSaver) return;
        let cancelled = false;

        fetchLinkPreview(url).then((res) => {
            if (!cancelled) {
                setResult({ url, data: res });
            }
        });

        return () => {
            cancelled = true;
        };
    }, [url, dataSaver]);

    const data = result?.url === url ? result.data : null;
    if (dataSaver || !data || dismissedUrl === url) {
        // Data saver mode: render plain link only
        return (
            <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 p-2 text-gray-800 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            >
                <ExternalLink size={16} className="shrink-0 text-indigo-500" />
                <span className="truncate text-sm">{url}</span>
            </a>
        );
    }

    const imgError = imgErrorUrl === data.url;

    const hostname = (() => {
        try {
            return new URL(data.url).hostname.replace(/^www\./, "");
        } catch {
            return data.siteName ?? "";
        }
    })();

    return (
        <div
            className={`group/preview relative w-full overflow-hidden rounded-xl border transition-opacity hover:opacity-95 ${
                isOwner
                    ? "border-indigo-400/40 bg-indigo-700/60 text-white"
                    : "border-gray-200 bg-gray-50 text-gray-800"
            }`}
        >
            <a
                href={data.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
            >
                {data.image && !imgError && (
                    <img
                        src={data.image}
                        alt={data.title}
                        onError={() => setImgErrorUrl(data.url)}
                        className="max-h-44 w-full object-cover"
                    />
                )}
                <div className="p-2.5 flex flex-col gap-1">
                    <div className="flex items-center gap-1.5 text-[11px] opacity-75">
                        {data.favicon ? (
                            <img src={data.favicon} alt="" className="w-3.5 h-3.5 rounded-sm shrink-0" />
                        ) : (
                            <ExternalLink size={12} className="shrink-0" />
                        )}
                        <span className="truncate">{data.siteName || hostname}</span>
                    </div>
                    <p className="text-sm font-semibold leading-snug line-clamp-2">{data.title}</p>
                    {data.description && (
                        <p className="text-xs opacity-80 leading-snug line-clamp-2">{data.description}</p>
                    )}
                </div>
            </a>

            <button
                type="button"
                title="Ẩn xem trước"
                aria-label="Ẩn xem trước liên kết"
                onClick={() => setDismissedUrl(url)}
                className="absolute right-1.5 top-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white opacity-0 transition-opacity hover:bg-black/70 focus-visible:opacity-100 group-hover/preview:opacity-100"
            >
                <X size={13} />
            </button>
        </div>
    );
}
