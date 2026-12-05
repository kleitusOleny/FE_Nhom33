import { User } from "lucide-react";
import { AttachmentBubble } from "./AttachmentBubble";
import { LinkPreview } from "./LinkPreview";
import { extractFirstUrl } from "@/services/linkPreviewService";
import type { MessageContent, MessagePayloadType } from "@/types/Message";
import { MARKDOWN_PROSE_CLASS, markdownToHtml } from "@/utils/markdownUtil";

const renderMarkdown = (text: string) => (
    <div
        style={{ fontSize: "var(--chat-font-size, 15px)" }}
        className={MARKDOWN_PROSE_CLASS}
        dangerouslySetInnerHTML={{ __html: markdownToHtml(text) }}
    />
);

interface MessageProps {
    rawMessage: string;
    isOwner: boolean;
    username: string;
    avatarUrl?: string;
    time: string;
}

const extractMessageContent = (rawMessage: string): MessageContent => {
    if (!rawMessage) {
        return { type: "chat", content: "", attachment: [] };
    }

    try {
        const parsed = JSON.parse(rawMessage) as Partial<MessageContent> | null;
        if (parsed && typeof parsed === "object") {
            const type: MessagePayloadType =
                parsed.type === "sticker" ||
                parsed.type === "attachment" ||
                parsed.type === "profile"
                    ? parsed.type
                    : "chat";
            const attachment = Array.isArray(parsed.attachment) ? parsed.attachment : [];

            if (parsed.type || parsed.content || attachment.length > 0) {
                return {
                    type,
                    content: typeof parsed.content === "string" ? parsed.content : "",
                    attachment,
                };
            }
        }
    } catch {
        /* Nội dung không phải JSON, hiển thị dạng text */
    }

    return { type: "chat", content: String(rawMessage), attachment: [] };
};

const formatTime = (time: string) => {
    if (!time) return "";

    const date = new Date(time);
    const options: Intl.DateTimeFormatOptions = {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    };

    if (date.toDateString() !== new Date().toDateString()) {
        options.day = "2-digit";
        options.month = "2-digit";
        options.year = "numeric";
    }

    return date.toLocaleTimeString("vi-VN", options);
};

export function Message({ rawMessage, isOwner, username, avatarUrl, time }: MessageProps) {
    const contentObj = extractMessageContent(rawMessage);
    if (contentObj.type === "profile") return null;
    if (!contentObj.content && contentObj.attachment.length === 0) return null;

    const formattedTime = formatTime(time);
    const previewUrl = contentObj.type !== "sticker" ? extractFirstUrl(contentObj.content) : null;

    return (
        <div className="w-full">
            <div className={`flex gap-1 ${isOwner ? "justify-end" : "justify-start"}`}>
                {!isOwner && (
                    avatarUrl ? (
                        <img
                            src={avatarUrl}
                            alt={username}
                            className="w-10 h-10 my-1 rounded-full object-cover border border-gray-200 shrink-0"
                        />
                    ) : (
                        <div className="w-10 h-10 my-1 rounded-full border p-2 border-black bg-gray-150 flex justify-center items-center bg-white shrink-0">
                            <User size={20} />
                        </div>
                    )
                )}
                <div className="max-w-[60%] lg:max-w-[50%]">
                    <div className="overflow-x-auto">
                        {contentObj.type === "sticker" && (
                            <div className="p-2">
                                {!isOwner && (
                                    <p className="text-gray-500 text-xs font-semibold mb-1">
                                        <span className="bg-gray-300 p-1 px-2 rounded-lg">
                                            {username}
                                        </span>
                                    </p>
                                )}
                                <img
                                    src={contentObj.content}
                                    alt="Sticker"
                                    className="w-32 h-32 object-contain"
                                />
                                {formattedTime && (
                                    <div className={`w-full flex ${isOwner ? "justify-end" : "justify-start"} mt-1`}>
                                        <span className="inline-block px-2 py-0.5 rounded-full bg-gray-400/80 text-white text-[10px] font-medium">
                                            {formattedTime}
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}

                        {contentObj.attachment.length > 0 && (
                            <div className={`flex flex-col ${isOwner ? "items-end" : "items-start"} gap-1 my-1`}>
                                {contentObj.attachment.map((attachment, index) => (
                                    <AttachmentBubble
                                        key={`${typeof attachment === "string" ? attachment : attachment.url}-${index}`}
                                        value={attachment}
                                    />
                                ))}
                                {contentObj.type === "attachment" && contentObj.content ? (
                                    <div className={`w-fit mt-1 p-2 px-3 rounded-2xl shadow-sm ${isOwner ? "bg-indigo-600 text-white" : "bg-white"}`}>
                                        {renderMarkdown(contentObj.content)}
                                        {previewUrl && <LinkPreview url={previewUrl} isOwner={isOwner} />}
                                        {formattedTime && (
                                            <div className="w-full flex justify-end mt-1">
                                                <span className="inline-block px-2 py-0.5 rounded-full bg-gray-400/80 text-white text-[10px] font-medium">
                                                    {formattedTime}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    contentObj.type === "attachment" && formattedTime && (
                                        <div className={`w-full flex ${isOwner ? "justify-end" : "justify-start"} mt-1`}>
                                            <span className="inline-block px-2 py-0.5 rounded-full bg-gray-400/80 text-white text-[10px] font-medium">
                                                {formattedTime}
                                            </span>
                                        </div>
                                    )
                                )}
                            </div>
                        )}

                        {(contentObj.type === "chat" || !contentObj.type) && (
                            <div className={`mt-1 p-2 px-3 break-words rounded-2xl shadow-sm ${isOwner ? "bg-indigo-600 text-white" : "bg-white"}`}>
                                {!isOwner && (
                                    <p className="text-gray-500 text-xs font-semibold mb-1">
                                        {username}
                                    </p>
                                )}
                                {renderMarkdown(contentObj.content)}
                                {previewUrl && <LinkPreview url={previewUrl} isOwner={isOwner} />}
                                {formattedTime && (
                                    <div className="w-full flex justify-end">
                                        <p className={`${isOwner ? "text-indigo-200" : "text-gray-500"} text-end rounded text-[10px] mt-2`}>
                                            <span className="w-fit p-1 rounded-lg">
                                                {formattedTime}
                                            </span>
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
