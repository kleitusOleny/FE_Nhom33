import { useState, useLayoutEffect, useRef, useMemo, useEffect } from "react";
import {
  Bookmark,
  BookmarkCheck,
  CornerUpLeft,
  Pin,
  PinOff,
  Share2,
  SmilePlus,
  User,
  Zap,
  ChevronDown,
  ChevronUp,
  Volume2,
  VolumeX,
  Languages,
  Clock,
  ClockAlert,
} from "lucide-react";
import { AttachmentBubble } from "./AttachmentBubble";
import { LinkPreview } from "./LinkPreview";
import { extractUrls } from "@/services/linkPreviewService";
import { openImageViewer } from "@/utils/imageViewer";
import { REACTION_EMOJIS, getReactions, toggleReaction } from "@/utils/reactions";
import { isMessageSaved, toggleSavedMessage } from "@/utils/bookmarks";
import { formatMessagePreview } from "@/utils/markdownUtil";
import { shouldHideMessage } from "@/utils/profileUtil";
import type { MessageContent, MessagePayloadType, ReplyReference } from "@/types/Message";
import { MARKDOWN_PROSE_CLASS, markdownToHtml } from "@/utils/markdownUtil";
import { toast } from "@/utils/toast";
import { speak, stop, SPEECH_LABELS } from "@/utils/speech";
import { translateText, TRANSLATE_LABELS } from "@/services/translateService";
import { scheduleReminder, cancelReminder, hasReminder, REMINDER_LABELS } from "@/utils/reminders";

const COLLAPSED_LINES = 12;

function CollapsibleMarkdown({ text, isOwner }: { text: string; isOwner?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const [collapsible, setCollapsible] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const prevTextRef = useRef(text);

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;

    const measure = () => {
      const style = getComputedStyle(el);
      const fontSize = parseFloat(style.fontSize) || 15;
      const lineHeight = parseFloat(style.lineHeight) || fontSize * 1.625;
      const threshold = lineHeight * COLLAPSED_LINES + 1;
      setCollapsible(el.scrollHeight > threshold || text.length > 600);
    };

    if (prevTextRef.current !== text) {
      setExpanded(false);
      prevTextRef.current = text;
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text]);

  const html = useMemo(() => markdownToHtml(text), [text]);

  const handleCopyCode = async (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const btn = target.closest<HTMLButtonElement>(".copy-code-btn");
    if (!btn || !event.currentTarget.contains(btn)) return;

    const code = btn.dataset.code ?? "";
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Đã sao chép mã");
    } catch {
      toast.error("Sao chép thất bại");
    }
  };

  const collapseHeight = `calc(var(--chat-font-size, 15px) * 1.625 * ${COLLAPSED_LINES})`;

  return (
    <div onClick={handleCopyCode}>
      <div
        ref={contentRef}
        style={{
          fontSize: "var(--chat-font-size, 15px)",
          maxHeight: !expanded && collapsible ? collapseHeight : undefined,
          overflow: !expanded && collapsible ? "hidden" : undefined,
          maskImage: !expanded && collapsible ? "linear-gradient(to bottom, black 80%, transparent 100%)" : undefined,
          WebkitMaskImage: !expanded && collapsible ? "linear-gradient(to bottom, black 80%, transparent 100%)" : undefined,
        }}
        className={MARKDOWN_PROSE_CLASS}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {collapsible && (
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className={`mt-1.5 text-xs font-medium flex items-center gap-1 cursor-pointer ${
            isOwner ? "text-indigo-100 hover:text-white" : "text-indigo-600 hover:text-indigo-700"
          }`}
        >
          {expanded ? (
            <>
              <ChevronUp size={12} />
              Thu gọn
            </>
          ) : (
            <>
              <ChevronDown size={12} />
              Xem thêm
            </>
          )}
        </button>
      )}
    </div>
  );
}

const renderMarkdown = (text: string, isOwner?: boolean) => (
  <CollapsibleMarkdown text={text} isOwner={isOwner} />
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
  isGrouped?: boolean;
  onTogglePin?: () => void;
  onForward?: () => void;
  onReply?: () => void;
  onJumpToMessage?: (messageId: number) => void;
  onQuickReply?: (text: string) => void;
  conversationKey?: string;
  conversationName?: string;
  imageList?: string[];
}

const extractMessageContent = (rawMessage: string): MessageContent => {
  if (!rawMessage) {
    return { type: "chat", content: "", attachment: [] };
  }

  // Envelope do server chèn (vd. LTFE_CHAT_V1:{kind,messageId,format,text}) không
  // phải nội dung để hiển thị thô; bóc `text` ra, envelope khác trả về profile để ẩn.
  const LTFE_PREFIX = "LTFE_CHAT_V1:";
  const trimmed = rawMessage.trim();
  if (trimmed.startsWith(LTFE_PREFIX)) {
    try {
      const envelope = JSON.parse(trimmed.slice(LTFE_PREFIX.length)) as {
        kind?: string;
        text?: string;
      } | null;
      if (envelope && typeof envelope === "object") {
        if (envelope.kind === "message") {
          return {
            type: "chat",
            content: typeof envelope.text === "string" ? envelope.text : "",
            attachment: [],
          };
        }
        return { type: "profile", content: "", attachment: [] };
      }
    } catch {
      /* Envelope hỏng: rơi xuống xử lý như text thường */
    }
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
  isGrouped = false,
  onTogglePin,
  onForward,
  onReply,
  onJumpToMessage,
  onQuickReply,
  conversationKey,
  conversationName,
  imageList,
}: MessageProps) {
  const [reactions, setReactions] = useState<string[]>(() =>
    messageId ? getReactions(messageId) : []
  );
  const [reactionPickerOpen, setReactionPickerOpen] = useState(false);
  const [quickReplyOpen, setQuickReplyOpen] = useState(false);
  const [saved, setSaved] = useState<boolean>(() =>
    messageId && conversationKey ? isMessageSaved(conversationKey, messageId) : false
  );
  const [speaking, setSpeaking] = useState(false);
  const speakingRef = useRef(false);
  const [translation, setTranslation] = useState<string | null>(null);
  const [translationOpen, setTranslationOpen] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [reminderMenuOpen, setReminderMenuOpen] = useState(false);
  const [reminded, setReminded] = useState(() =>
    messageId ? hasReminder(messageId) : false
  );

  useEffect(() => () => {
    if (speakingRef.current) stop();
  }, []);

  const applyReaction = (emoji: string) => {
    if (!messageId) return;
    setReactions(toggleReaction(messageId, emoji));
    setReactionPickerOpen(false);
  };

  const handleToggleSaved = () => {
    if (!messageId || !conversationKey) return;
    const preview = formatMessagePreview(
      JSON.stringify({ type: contentObj.type, content: contentObj.content, attachment: [] })
    );
    setSaved(
      toggleSavedMessage({
        key: conversationKey,
        messageId,
        name: username,
        preview: preview || "Tin nhắn",
        createAt: time,
        conversationName: conversationName || conversationKey,
      })
    );
  };

  const contentObj = extractMessageContent(rawMessage);
  if (shouldHideMessage(rawMessage)) return null;
  if (contentObj.type === "profile") return null;
  if (!contentObj.content && contentObj.attachment.length === 0) return null;

  const formattedTime = formatTime(time);
  const replyTo: ReplyReference | undefined = contentObj.replyTo;
  const previewUrls =
    contentObj.type === "sticker" ? [] : extractUrls(contentObj.content, 3);
  const plainContent = formatMessagePreview(
    JSON.stringify({ type: contentObj.type, content: contentObj.content, attachment: [] })
  );
  const hasReadableContent = contentObj.type !== "sticker" && Boolean(contentObj.content.trim());

  const handleSpeak = () => {
    if (speakingRef.current) {
      stop();
      return;
    }
    const started = speak(contentObj.content, () => {
      speakingRef.current = false;
      setSpeaking(false);
    });
    if (!started) {
      toast.error(SPEECH_LABELS.unavailable);
      return;
    }
    speakingRef.current = true;
    setSpeaking(true);
  };

  const handleTranslate = async () => {
    if (!messageId || translating) return;
    if (translationOpen) {
      setTranslationOpen(false);
      return;
    }
    if (translation) {
      setTranslationOpen(true);
      return;
    }

    setTranslating(true);
    const result = await translateText(plainContent, messageId);
    setTranslating(false);
    if (!result) {
      toast.error(TRANSLATE_LABELS.failed);
      return;
    }
    setTranslation(result);
    setTranslationOpen(true);
  };

  const handleReminder = (minutes: number) => {
    if (!messageId || !conversationKey) return;
    scheduleReminder(messageId, conversationKey, username, plainContent || "Tin nhắn", minutes);
    setReminded(true);
    setReminderMenuOpen(false);
    toast.success(REMINDER_LABELS.scheduled);
  };

  const handleCancelReminder = () => {
    if (!messageId) return;
    cancelReminder(messageId);
    setReminded(false);
    setReminderMenuOpen(false);
  };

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
      {messageId && conversationKey ? (
        <button
          type="button"
          onClick={handleToggleSaved}
          title={saved ? "Bỏ lưu tin nhắn" : "Lưu tin nhắn"}
          className={`p-1.5 rounded-full transition-opacity cursor-pointer ${
            saved
              ? "opacity-100 text-indigo-600"
              : "opacity-0 group-hover:opacity-100 text-gray-400 hover:text-indigo-600 hover:bg-gray-200/70"
          }`}
        >
          {saved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
        </button>
      ) : null}
      {onQuickReply && (
        <button
          type="button"
          onClick={() => setQuickReplyOpen((open) => !open)}
          title="Trả lời nhanh"
          className="p-1.5 rounded-full opacity-0 group-hover:opacity-100 text-gray-400 hover:text-indigo-600 hover:bg-gray-200/70 transition-opacity cursor-pointer"
        >
          <Zap size={14} />
        </button>
      )}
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
      {hasReadableContent && (
        <button
          type="button"
          onClick={handleSpeak}
          title={speaking ? SPEECH_LABELS.stop : SPEECH_LABELS.speak}
          aria-label={speaking ? SPEECH_LABELS.stop : SPEECH_LABELS.speak}
          className={`p-1.5 rounded-full transition-opacity cursor-pointer ${
            speaking
              ? "opacity-100 text-indigo-600"
              : "opacity-0 group-hover:opacity-100 text-gray-400 hover:text-indigo-600 hover:bg-gray-200/70"
          }`}
        >
          {speaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
        </button>
      )}
      {messageId && hasReadableContent && (
        <button
          type="button"
          onClick={handleTranslate}
          disabled={translating}
          title={translating ? TRANSLATE_LABELS.translating : TRANSLATE_LABELS.translate}
          aria-label={TRANSLATE_LABELS.translate}
          className={`p-1.5 rounded-full transition-opacity cursor-pointer disabled:cursor-wait ${
            translationOpen || translating
              ? "opacity-100 text-indigo-600"
              : "opacity-0 group-hover:opacity-100 text-gray-400 hover:text-indigo-600 hover:bg-gray-200/70"
          }`}
        >
          <Languages size={14} />
        </button>
      )}
      {messageId && conversationKey && (
        <div className="relative self-center">
          <button
            type="button"
            onClick={() => setReminderMenuOpen((open) => !open)}
            title={reminded ? REMINDER_LABELS.reminded : REMINDER_LABELS.remind}
            aria-label={REMINDER_LABELS.remind}
            aria-expanded={reminderMenuOpen}
            className={`p-1.5 rounded-full transition-opacity cursor-pointer ${
              reminded
                ? "opacity-100 text-amber-500"
                : "opacity-0 group-hover:opacity-100 text-gray-400 hover:text-indigo-600 hover:bg-gray-200/70"
            }`}
          >
            {reminded ? <ClockAlert size={14} /> : <Clock size={14} />}
          </button>
          {reminderMenuOpen && (
            <div
              className={`absolute bottom-full z-20 mb-1 flex w-max flex-col rounded-lg border border-gray-200 bg-white p-1 text-xs text-gray-700 shadow-lg ${
                isOwner ? "right-0" : "left-0"
              }`}
            >
              <button
                type="button"
                onClick={() => handleReminder(15)}
                className="whitespace-nowrap rounded-md px-3 py-1.5 text-left hover:bg-gray-100 cursor-pointer"
              >
                {REMINDER_LABELS.remind15}
              </button>
              <button
                type="button"
                onClick={() => handleReminder(60)}
                className="whitespace-nowrap rounded-md px-3 py-1.5 text-left hover:bg-gray-100 cursor-pointer"
              >
                {REMINDER_LABELS.remind60}
              </button>
              {reminded && (
                <button
                  type="button"
                  onClick={handleCancelReminder}
                  className="whitespace-nowrap rounded-md px-3 py-1.5 text-left text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  {REMINDER_LABELS.cancel}
                </button>
              )}
            </div>
          )}
        </div>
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
        {(!isOwner && !isGrouped) && (
          avatarUrl ? (
            <img
              src={avatarUrl}
              alt={username}
              onClick={() => openImageViewer([avatarUrl], 0)}
              className="w-10 h-10 my-1 rounded-full object-cover border border-gray-200 shrink-0 cursor-zoom-in"
            />
          ) : (
            <div className="w-10 h-10 my-1 rounded-full border p-2 border-black bg-gray-150 flex justify-center items-center bg-white shrink-0">
              <User size={20} aria-hidden="true" />
            </div>
          )
        )}
        <div className={`max-w-[60%] lg:max-w-[50%] ${!isOwner && isGrouped ? "ml-11" : ""}`}>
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
              <CornerUpLeft size={13} className="mt-0.5 shrink-0 text-indigo-500" aria-hidden="true" />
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
          {quickReplyOpen && onQuickReply && (
            <div
              className={`mb-1 flex flex-wrap items-center gap-1 ${
                isOwner ? "justify-end" : "justify-start"
              }`}
            >
              {["Ok", "Đã hiểu", "Để mình xem", "Cảm ơn nhé"].map((text) => (
                <button
                  key={text}
                  type="button"
                  onClick={() => {
                    onQuickReply(text);
                    setQuickReplyOpen(false);
                  }}
                  className="cursor-pointer rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100"
                >
                  {text}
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
                {!isOwner && !isGrouped && (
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
                  <div
                    className={`w-fit mt-1 p-2 px-3 rounded-2xl shadow-sm ${isOwner ? "text-white" : "bg-white"}`}
                    style={isOwner ? { backgroundColor: "var(--bubble-owner, #4f46e5)" } : undefined}
                  >
                    {renderMarkdown(contentObj.content, isOwner)}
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
              <div
                className={`mt-1 p-2 px-3 break-words rounded-2xl shadow-sm ${isOwner ? "text-white" : "bg-white"}`}
                style={isOwner ? { backgroundColor: "var(--bubble-owner, #4f46e5)" } : undefined}
              >
                {!isOwner && !isGrouped && (
                  <p className="text-gray-500 text-xs font-semibold mb-1">
                    {username}
                  </p>
                )}
                {renderMarkdown(contentObj.content, isOwner)}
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
          {translationOpen && translation && (
            <div
              className={`mt-2 flex w-fit max-w-full items-center gap-2 rounded-lg border border-gray-200 bg-gray-50/80 px-3 py-2 text-xs text-gray-500 ${
                isOwner ? "ml-auto" : "mr-auto"
              }`}
            >
              <p className="whitespace-pre-wrap break-words flex-1">{translation}</p>
              <button
                type="button"
                onClick={() => setTranslationOpen(false)}
                className="flex-shrink-0 text-indigo-600 hover:text-indigo-700 font-medium"
              >
                {TRANSLATE_LABELS.hide}
              </button>
            </div>
          )}
          {reactionPickerOpen && (
            <div
              className={`mt-1 flex items-center gap-0.5 rounded-full border border-gray-200 bg-white px-1.5 py-1 shadow-sm ${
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
              className={`mt-1 flex flex-wrap items-center gap-1 ${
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
        </div>
        {!isOwner && pinButton}
      </div>
    </div>
  );
}