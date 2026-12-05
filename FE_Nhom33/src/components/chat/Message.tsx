import { useState } from "react";
import { CornerUpLeft, Pin, PinOff, Share2, SmilePlus, User } from "lucide-react";
import { AttachmentBubble } from "./AttachmentBubble";
import { LinkPreview } from "./LinkPreview";
import { extractUrls } from "@/services/linkPreviewService";
import { openImageViewer } from "@/utils/imageViewer";
import { REACTION_EMOJIS, getReactions, toggleReaction } from "@/utils/reactions";
import type { MessageContent, MessagePayloadType, ReplyReference } from "@/types/Message";
import { MARKDOWN_PROSE_CLASS, markdownToHtml } from "@/utils/markdownUtil";

const renderMarkdown = (text: string) => (
    <div
        style={{ fontSize: "var(--chat-font-size, 15px)" }}
        className={MARKDOWN_PROSE_CLASS}
        dangerouslySetInnerHTML={{ __html: markdownToHtml(text) }}
    />
);

interface MessageProps {
    messageId?: number;
    rawMessage: string;
    isOwner: boolean;
    username: string;
    avatarUrl?: string;
    time: string;
    isPinned?: boolean;
    isHighlighted?: boolean;
    onTogglePin?: () => void;
    onForward?: () => void;
    onReply?: () => void;
    onJumpToMessage?: (messageId: number) => void;
    imageList?: string[];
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
                    replyTo: parsed.replyTo,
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

export function Message({
    messageId,
    rawMessage,
    isOwner,
    username,
    avatarUrl,
    time,
    isPinned = false,
    isHighlighted = false,
    onTogglePin,
    onForward,
    onReply,
    onJumpToMessage,
    imageList,
}: MessageProps) {
    const [reactions, setReactions] = useState<string[]>(() =>
        messageId ? getReactions(messageId) : []
    );
    const [reactionPickerOpen, setReactionPickerOpen] = useState(false);

    const applyReaction = (emoji: string) => {
        if (!messageId) return;
        setReactions(toggleReaction(messageId, emoji));
        setReactionPickerOpen(false);
    };

    const contentObj = extractMessageContent(rawMessage);
    if (contentObj.type === "profile") return null;
    if (!contentObj.content && contentObj.attachment.length === 0) return null;

    const formattedTime = formatTime(time);
    const replyTo: ReplyReference | undefined = contentObj.replyTo;
    const previewUrls =
        contentObj.type === "sticker" ? [] : extractUrls(contentObj.content, 3);

    const pinButton = (
        <div className="self-center flex items-center shrink-0">
            {messageId ? (
                <button
                    type="button"
                    onClick={() => setReactionPickerOpen((open) => !open)}
                    title="Thả cảm xúc"
                    className="p-1.5 rounded-full opacity-0 group-hover:opacity-100 text-gray-400 hover:text-indigo-600 hover:bg-gray-200/70 transition-opacity cursor-pointer"
                >
                    <SmilePlus size={14} />
                </button>
            ) : null}
            {onReply && (
                <button
                    type="button"
                    onClick={onReply}
                    title="Trả lời tin nhắn"
                    className="p-1.5 rounded-full opacity-0 group-hover:opacity-100 text-gray-400 hover:text-indigo-600 hover:bg-gray-200/70 transition-opacity cursor-pointer"
                >
                    <CornerUpLeft size={14} />
                </button>
            )}
            {onForward && (
                <button
                    type="button"
                    onClick={onForward}
                    title="Chuyển tiếp tin nhắn"
                    className="p-1.5 rounded-full opacity-0 group-hover:opacity-100 text-gray-400 hover:text-indigo-600 hover:bg-gray-200/70 transition-opacity cursor-pointer"
                >
                    <Share2 size={14} />
                </button>
            )}
            {onTogglePin && (
                <button
                    type="button"
                    onClick={onTogglePin}
                    title={isPinned ? "Bỏ ghim tin nhắn" : "Ghim tin nhắn"}
                    className={`p-1.5 rounded-full transition-opacity cursor-pointer ${
                        isPinned
                            ? "opacity-100 text-amber-500 bg-amber-50 hover:bg-amber-100"
                            : "opacity-0 group-hover:opacity-100 text-gray-400 hover:text-indigo-600 hover:bg-gray-200/70"
                    }`}
                >
                    {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
                </button>
            )}
        </div>
    );

    return (
        <div
            id={messageId !== undefined ? `msg-${messageId}` : undefined}
            className={`w-full group rounded-xl transition-colors duration-500 ${
                isHighlighted ? "bg-amber-100/70 p-1" : ""
            }`}
        >
            <div className={`flex items-end gap-1 ${isOwner ? "justify-end" : "justify-start"}`}>
                {isOwner && pinButton}
                {!isOwner && (
                    avatarUrl ? (
                        <img
                            src={avatarUrl}
                            alt={username}
                            onClick={() => openImageViewer([avatarUrl], 0)}
                            className="w-10 h-10 my-1 rounded-full object-cover border border-gray-200 shrink-0 cursor-zoom-in"
                        />
                    ) : (
                        <div className="w-10 h-10 my-1 rounded-full border p-2 border-black bg-gray-150 flex justify-center items-center bg-white shrink-0">
                            <User size={20} />
                        </div>
                    )
                )}
                <div className="max-w-[60%] lg:max-w-[50%]">
                    {replyTo && (
                        <button
                            type="button"
                            onClick={() =>
                                replyTo.id ? onJumpToMessage?.(replyTo.id) : undefined
                            }
                            title={replyTo.id ? "Tới tin nhắn được trả lời" : undefined}
                            className={`mb-1 flex w-full max-w-xs items-start gap-2 overflow-hidden rounded-lg border-l-4 border-indigo-400 bg-gray-100/90 px-2 py-1 text-left transition ${
                                replyTo.id ? "cursor-pointer hover:bg-gray-200/80" : "cursor-default"
                            }`}
                        >
                            <CornerUpLeft size={13} className="mt-0.5 shrink-0 text-indigo-500" />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-[11px] font-semibold text-indigo-600">
                                    {replyTo.name}
                                </span>
                                <span className="block truncate text-[11px] text-gray-500">
                                    {replyTo.preview || "Tin nhắn"}
                                </span>
                            </span>
                        </button>
                    )}
                    {reactionPickerOpen && (
                        <div
                            className={`mb-1 flex items-center gap-0.5 rounded-full border border-gray-200 bg-white px-1.5 py-1 shadow-sm ${
                                isOwner ? "self-end" : "self-start"
                            }`}
                        >
                            {REACTION_EMOJIS.map((emoji) => (
                                <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => applyReaction(emoji)}
                                    className="rounded-full px-1 text-base leading-none transition hover:scale-125 cursor-pointer"
                                    title={`Thả ${emoji}`}
                                >
                                    {emoji}
                                </button>
                            ))}
                        </div>
                    )}

                    {reactions.length > 0 && (
                        <div
                            className={`mb-1 flex flex-wrap items-center gap-1 ${
                                isOwner ? "justify-end" : "justify-start"
                            }`}
                        >
                            {reactions.map((emoji) => (
                                <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => applyReaction(emoji)}
                                    title="Bỏ cảm xúc"
                                    className="rounded-full border border-gray-200 bg-white px-1.5 py-0.5 text-xs shadow-sm transition hover:bg-gray-100 cursor-pointer"
                                >
                                    {emoji}
                                </button>
                            ))}
                        </div>
                    )}

                    {previewUrls.length > 0 && (
                        <div
                            className={`mb-1 flex flex-col gap-1 ${isOwner ? "items-end" : "items-start"}`}
                        >
                            {previewUrls.map((url) => (
                                <LinkPreview key={url} url={url} isOwner={isOwner} />
                            ))}
                        </div>
                    )}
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
                                        imageList={imageList}
                                    />
                                ))}
                                {contentObj.type === "attachment" && contentObj.content ? (
                                    <div className={`w-fit mt-1 p-2 px-3 rounded-2xl shadow-sm ${isOwner ? "bg-indigo-600 text-white" : "bg-white"}`}>
                                        {renderMarkdown(contentObj.content)}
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
                {!isOwner && pinButton}
            </div>
        </div>
    );
}
