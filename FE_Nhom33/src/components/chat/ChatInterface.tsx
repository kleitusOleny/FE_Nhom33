import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import React from "react";
import type { ChangeEvent, ClipboardEvent, KeyboardEvent, UIEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import { togglePinMessage, unpinMessage } from "@/store/slice/chatSlice";
import {
    conversationKey,
    markRead,
    toggleMuteConversation,
} from "@/store/slice/unreadSlice";
import { toast } from "@/utils/toast";
import { clearDraft, getDraft, saveDraft } from "@/utils/drafts";
import { useLanguage } from "@/i18n/LanguageContext";
import type { AppDispatch, RootState } from "@/store/store";
import {
    ArrowDown,
    Bell,
    BellOff,
    ChevronDown,
    ChevronUp,
    CornerUpLeft,
    FileText,
    Film,
    Image,
    Loader2,
    Menu,
    PanelRight,
    Pin,
    Search,
    SendHorizonal,
    Smile,
    Sticker,
    User,
    X,
} from "lucide-react";
import { Message } from "./Message";
import { ChatToolBar } from "./ChatToolBar";
import { DateUtil } from "@/utils/DateUtil";
import StickerPicker from "./StickerPicker";
import GifPicker from "./GifPicker";
import EmojiCustomPicker from "./EmojiCustomPicker";
import { useUpload } from "@/hooks/useUpload";
import { validateAttachment, getAttachmentKind } from "@/services/storageService";
import { fetchFirstGif } from "@/services/giphyService";
import { useChatSocket } from "@/hooks/useChatSocket";
import type { AttachmentValue, ReplyReference, UserProfile } from "@/types/Message";
import {
    formatMessagePreview,
    htmlToMarkdown,
    MARKDOWN_PROSE_CLASS,
} from "@/utils/markdownUtil";

interface ChatTarget {
    name: string;
    type: 0 | 1;
    memberCount?: number;
}

interface ChatMessage {
    id: number;
    name: string;
    mes: string;
    createAt: string;
}

interface PendingFile {
    file: File;
    url: string;
}

interface ChatInterfaceProps {
    currentTarget: ChatTarget | null;
    messages: ChatMessage[];
    currentUsername: string;
    onSend: (rawMessage: string) => void;
    onForward?: (rawMessage: string) => void;
    closeTabState: boolean;
    onCloseTab: () => void;
    onOpenMenu: () => void;
}

/** Gom toàn bộ ảnh trong hội thoại để trình xem ảnh chuyển qua lại được. */
const collectImageUrls = (messages: ChatMessage[]): string[] => {
    const urls: string[] = [];
    messages.forEach((message) => {
        if (!message.mes) return;
        try {
            const parsed = JSON.parse(message.mes) as {
                type?: string;
                attachment?: Array<string | { url?: string; kind?: string }>;
            };
            if (parsed?.type !== "attachment" || !Array.isArray(parsed.attachment)) return;
            parsed.attachment.forEach((item) => {
                const url = typeof item === "string" ? item : item?.url;
                if (!url) return;
                const kind = typeof item === "object" && item?.kind ? item.kind : getAttachmentKind(url);
                if (kind === "image" && !urls.includes(url)) urls.push(url);
            });
        } catch {
            // Tin nhắn văn bản thường
        }
    });
    return urls;
};

/** Khung xương tin nhắn hiển thị trong lúc tải lịch sử hội thoại. */
const SKELETON_ROWS = [
    { owner: false, width: "w-40" },
    { owner: true, width: "w-56" },
    { owner: false, width: "w-32" },
    { owner: true, width: "w-48" },
];

const makePayload = (
    type: "chat" | "sticker" | "attachment",
    content: string,
    attachment: AttachmentValue[] = [],
    senderProfile?: UserProfile,
    replyTo?: ReplyReference | null
) =>
    JSON.stringify({
        type,
        content,
        attachment,
        ...(senderProfile && (senderProfile.avatar || senderProfile.displayName)
            ? { senderProfile }
            : {}),
        ...(replyTo ? { replyTo } : {}),
    });

/** Lấy phần văn bản của tin nhắn để tìm kiếm và trích dẫn. */
const getSearchableText = (rawMessage: string): string => {
    if (!rawMessage) return "";
    try {
        const parsed = JSON.parse(rawMessage) as { type?: string; content?: string };
        if (parsed?.type === "sticker") return "";
        return typeof parsed.content === "string" ? parsed.content : "";
    } catch {
        return rawMessage;
    }
};

// Nhớ vị trí cuộn theo hội thoại trong localStorage
const SCROLL_POS_PREFIX = "chat_scroll_pos_v1:";
const SCROLL_POS_MAX = 100;

interface ScrollPosEntry {
    top: number;
    atBottom: boolean;
    ts: number;
}

const readScrollPos = (key: string): ScrollPosEntry | null => {
    try {
        const raw = localStorage.getItem(SCROLL_POS_PREFIX + key);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<ScrollPosEntry>;
        if (typeof parsed.top !== "number" || typeof parsed.atBottom !== "boolean") return null;
        return {
            top: parsed.top,
            atBottom: parsed.atBottom,
            ts: typeof parsed.ts === "number" ? parsed.ts : 0,
        };
    } catch {
        return null;
    }
};

const writeScrollPos = (key: string, entry: ScrollPosEntry) => {
    try {
        localStorage.setItem(SCROLL_POS_PREFIX + key, JSON.stringify(entry));
    } catch {
        // Bỏ qua lỗi ghi (quota, chế độ riêng tư)
    }
};

/** Xoá bớt bản ghi cũ, giữ tối đa SCROLL_POS_MAX hội thoại (mới nhất theo ts). */
const pruneScrollPos = () => {
    try {
        const entries: Array<{ key: string; ts: number }> = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (!key?.startsWith(SCROLL_POS_PREFIX)) continue;
            entries.push({ key, ts: readScrollPos(key.slice(SCROLL_POS_PREFIX.length))?.ts ?? 0 });
        }
        if (entries.length <= SCROLL_POS_MAX) return;
        entries.sort((a, b) => a.ts - b.ts);
        entries
            .slice(0, entries.length - SCROLL_POS_MAX)
            .forEach(({ key }) => localStorage.removeItem(key));
    } catch {
        // Bỏ qua lỗi đọc/xoá localStorage
    }
};

export function ChatInterface({
    currentTarget,
    messages,
    currentUsername,
    onSend,
    onForward,
    closeTabState,
    onCloseTab,
    onOpenMenu,
}: ChatInterfaceProps) {
    const editorRef = useRef<HTMLDivElement>(null);
    const { t, language } = useLanguage();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const sendingRef = useRef(false);
    const draftTimerRef = useRef<number | undefined>(undefined);
    const draftStateRef = useRef({ html: "", dirty: false });
    const convKey = currentTarget ? `${currentTarget.type}-${currentTarget.name}` : "";

    const [hasContent, setHasContent] = useState(() =>
        Boolean(htmlToMarkdown(getDraft(convKey)).trim())
    );
    const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([]);
    const [openStickerPicker, setOpenStickerPicker] = useState(false);
    const [openGifPicker, setOpenGifPicker] = useState(false);
    const [isDraggingFile, setIsDraggingFile] = useState(false);
    const [replyTarget, setReplyTarget] = useState<ReplyReference | null>(null);
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [searchIndex, setSearchIndex] = useState(0);
    const [openEmojiPicker, setOpenEmojiPicker] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [showAllPinned, setShowAllPinned] = useState(false);
    const [highlightedMsgId, setHighlightedMsgId] = useState<number | null>(null);
    const { progress, isUploading, startMultipleUpload } = useUpload();
    const dispatch = useDispatch<AppDispatch>();
    const profiles = useSelector((state: RootState) => state.chat.profiles);
    const pinnedMap = useSelector((state: RootState) => state.chat.pinnedMessages);
    const myProfile = currentUsername ? profiles[currentUsername] : undefined;
    const pinnedList = convKey ? (pinnedMap[convKey] ?? []) : [];
    const messageImageUrls = useMemo(() => collectImageUrls(messages), [messages]);
    const isMuted = useSelector((state: RootState) =>
        state.unread.muted.includes(conversationKey(currentTarget?.type ?? 0, currentTarget?.name ?? ""))
    );
    const lastReadAt = useSelector((state: RootState) => state.unread.lastRead[convKey]);
    const baselineLastReadRef = useRef<string | undefined>(undefined);

    // Pagination & scroll-to-bottom state
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const scrollAnchorRef = useRef<{ scrollHeight: number; scrollTop: number } | null>(null);
    const isPrependingRef = useRef(false);
    const skipAutoScrollRef = useRef(false);
    const autoScrollMessagesRef = useRef<ChatMessage[] | null>(null);
    const programmaticScrollRef = useRef(false);
    const atBottomRef = useRef(true);
    // Mốc thời gian thao tác người dùng gần nhất trên khung tin nhắn
    const userInputAtRef = useRef(0);
    const restoredConvKeyRef = useRef("");
    const scrollSaveTimerRef = useRef<number | undefined>(undefined);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const isLoadingMessages = useSelector((state: RootState) => state.chat.loadingMessages);
    const [showScrollBottom, setShowScrollBottom] = useState(false);
    const [newMessageCount, setNewMessageCount] = useState(0);
    const [activeDayState, setActiveDayState] = useState<{ key: string; day: string }>({ key: "", day: "" });
    const pageTracker = useSelector((state: RootState) => state.chat.pageTracker);
    const currentPageInfo = convKey ? pageTracker[convKey] : undefined;
    const { fetchOlderMessages } = useChatSocket(false); // enabled=false since parent handles socket

    // Ngày đang sticky chỉ có giá trị khi đúng hội thoại hiện tại (đổi chat tự reset).
    const activeDay = activeDayState.key === convKey ? activeDayState.day : "";

    // Scroll to bottom function
    const scrollToBottom = (smooth = true) => {
        if (!messagesEndRef.current) return;
        atBottomRef.current = true;
        messagesEndRef.current.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
        setNewMessageCount(0);
        setShowScrollBottom(false);
    };

    // Handle scroll events for pagination and scroll button
    const handleScroll = (event: UIEvent<HTMLDivElement>) => {
        const container = event.currentTarget;
        const { scrollTop, scrollHeight, clientHeight } = container;
        const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
        // Trang tin cũ đã xong (kể cả rỗng/lỗi) mà cờ còn bật: hạ cờ neo cuộn.
        if (loadingOlder && !isLoadingMessages) {
            setLoadingOlder(false);
            isPrependingRef.current = false;
            scrollAnchorRef.current = null;
        }
        // Chỉ đổi trạng thái bám đáy khi vừa có thao tác người dùng: sự kiện scroll
        // do cuộn lập trình (khôi phục vị trí, smooth scroll) không được phép xoá nó.
        if (performance.now() - userInputAtRef.current < 250) {
            atBottomRef.current = distanceFromBottom <= 8;
        }

        // Show scroll-to-bottom button when scrolled up more than 1 viewport
        setShowScrollBottom(distanceFromBottom > clientHeight);

        // Chỉ một separator ngày được dính trên cùng: xác định ngày đang ở mép trên.
        const seps = container.querySelectorAll<HTMLElement>("[data-day-sep]");
        let currentDay = "";
        for (const el of seps) {
            if (el.offsetTop <= scrollTop + 4) currentDay = el.dataset.daySep ?? "";
            else break;
        }
        setActiveDayState((prev) =>
            prev.key === convKey && prev.day === currentDay ? prev : { key: convKey, day: currentDay }
        );

        // Trigger pagination when near top and not already loading
        if (scrollTop < 100 && !loadingOlder && currentPageInfo?.hasMore && messages.length > 0) {
            const nextPage = (currentPageInfo?.page ?? 1) + 1;
            setLoadingOlder(true);
            isPrependingRef.current = true;
            // Capture scroll position before prepend
            scrollAnchorRef.current = { scrollHeight, scrollTop };
            fetchOlderMessages(nextPage);
        }

        // Lưu vị trí cuộn theo hội thoại (throttle 200ms) — bỏ qua cuộn lập trình
        const wasProgrammatic = programmaticScrollRef.current;
        window.clearTimeout(scrollSaveTimerRef.current);
        scrollSaveTimerRef.current = window.setTimeout(() => {
            if (wasProgrammatic) return;
            if (!convKey || !messagesContainerRef.current) return;
            const c = messagesContainerRef.current;
            const atBottom = c.scrollHeight - c.scrollTop - c.clientHeight <= 4;
            writeScrollPos(convKey, { top: c.scrollTop, atBottom, ts: Date.now() });
        }, 200);
    };

    // Preserve scroll position after prepending older messages
    useLayoutEffect(() => {
        if (!isPrependingRef.current || !scrollAnchorRef.current || !messagesContainerRef.current) return;

        const container = messagesContainerRef.current;
        const prev = scrollAnchorRef.current;
        const heightDiff = container.scrollHeight - prev.scrollHeight;

        // Restore scroll position adjusted for new content height
        programmaticScrollRef.current = true;
        container.scrollTop = prev.scrollTop + heightDiff;
        programmaticScrollRef.current = false;

        isPrependingRef.current = false;
        scrollAnchorRef.current = null;
        setLoadingOlder(false);
        skipAutoScrollRef.current = true; // không để auto-scroll cuộn xuống cuối khi prepend
    }, [messages]);

    // Khôi phục vị trí cuộn đã lưu khi mở hội thoại - set flag synchronously
    useLayoutEffect(() => {
        const container = messagesContainerRef.current;
        if (!container || !convKey) return;
        if (restoredConvKeyRef.current === convKey) return; // chỉ khôi phục 1 lần mỗi lần mở
        if (isPrependingRef.current || scrollAnchorRef.current) return; // prepend đang xử lý
        if (messages.length === 0) return;
        restoredConvKeyRef.current = convKey;
        pruneScrollPos();
        const saved = readScrollPos(convKey);
        if (!saved || saved.atBottom) return; // auto-scroll mặc định sẽ cuộn xuống cuối
        skipAutoScrollRef.current = true; // Prevent auto-scroll from overriding our restore
    }, [convKey, messages]);

    // Actual restore after paint + images loaded
    useEffect(() => {
        const container = messagesContainerRef.current;
        if (!container || !convKey) return;
        if (restoredConvKeyRef.current !== convKey) return; // only restore if layout effect set it
        if (isPrependingRef.current || scrollAnchorRef.current) return;
        if (messages.length === 0) return;

        const saved = readScrollPos(convKey);
        if (!saved || saved.atBottom) {
            skipAutoScrollRef.current = false;
            return;
        }

        const tryRestore = (attempt = 0) => {
            if (!messagesContainerRef.current) return;
            const c = messagesContainerRef.current;
            c.getBoundingClientRect(); // force layout
            const maxScroll = c.scrollHeight - c.clientHeight;
            const targetScroll = Math.max(0, Math.min(saved.top, maxScroll));
            programmaticScrollRef.current = true;
            c.scrollTop = targetScroll;
            programmaticScrollRef.current = false;

            const actualScroll = c.scrollTop;
            atBottomRef.current = c.scrollHeight - actualScroll - c.clientHeight <= 8;
            const atMax = actualScroll >= maxScroll - 1;
            const wantedSpecificPos = saved.top < maxScroll;

            // Retry if clamped to max but max is still growing (images loading)
            if (attempt < 10 && atMax && wantedSpecificPos) {
                requestAnimationFrame(() => tryRestore(attempt + 1));
            } else {
                skipAutoScrollRef.current = false;
            }
        };

        // Wait for images to load
        const images = container.querySelectorAll('img');
        if (images.length === 0) {
            requestAnimationFrame(() => requestAnimationFrame(() => tryRestore(0)));
        } else {
            let loaded = 0;
            const onLoad = () => {
                loaded++;
                if (loaded >= images.length) {
                    requestAnimationFrame(() => requestAnimationFrame(() => tryRestore(0)));
                }
            };
            images.forEach((img) => {
                if (img.complete) {
                    loaded++;
                } else {
                    img.addEventListener('load', onLoad, { once: true });
                    img.addEventListener('error', onLoad, { once: true });
                }
            });
            // Fallback
            setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => tryRestore(0))), 500);
        }
    }, [convKey, messages]);

    // Dọn timer lưu vị trí cuộn khi unmount
    useEffect(() => {
        return () => {
            window.clearTimeout(scrollSaveTimerRef.current);
        };
    }, []);

    // Track new messages for badge when user is scrolled up
    const prevMessageCountRef = useRef(messages.length);
    useEffect(() => {
        if (messages.length > prevMessageCountRef.current && showScrollBottom) {
            setNewMessageCount((count) => count + (messages.length - prevMessageCountRef.current));
        }
        prevMessageCountRef.current = messages.length;
    }, [messages.length, showScrollBottom]);

    // Reset pagination state on conversation switch
    useEffect(() => {
        setLoadingOlder(false);
        setShowScrollBottom(false);
        setNewMessageCount(0);
        isPrependingRef.current = false;
        scrollAnchorRef.current = null;
        autoScrollMessagesRef.current = null;
        restoredConvKeyRef.current = "";
        // Hội thoại mở lại: bám đáy trừ khi vị trí đã lưu là "đã cuộn lên"
        const savedPos = readScrollPos(convKey);
        atBottomRef.current = !savedPos || savedPos.atBottom;
    }, [convKey]);

    // Capture lastRead khi mở hội thoại (trước khi markRead cập nhật)
    useEffect(() => {
        if (!convKey) {
            baselineLastReadRef.current = undefined;
            return;
        }
        baselineLastReadRef.current = lastReadAt;
    }, [convKey]); // eslint-disable-line react-hooks/exhaustive-deps

    // Đánh dấu đã đọc mỗi khi mở hội thoại hoặc có tin mới
    useEffect(() => {
        if (!currentTarget) return;
        dispatch(markRead({ key: conversationKey(currentTarget.type, currentTarget.name) }));
    }, [currentTarget, messages.length, dispatch]);

    const scrollToMessage = (messageId: number) => {
        const el = document.getElementById(`msg-${messageId}`);
        if (!el) return;
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        setHighlightedMsgId(messageId);
        setTimeout(() => {
            setHighlightedMsgId((cur) => (cur === messageId ? null : cur));
        }, 1500);
    };

    // Auto-scroll to bottom on new messages (bỏ qua khi prepend/khoi-phục vị trí cuộn)
    useEffect(() => {
        // StrictMode mounts passive effects twice; handle each messages snapshot once.
        if (autoScrollMessagesRef.current === messages) return;
        autoScrollMessagesRef.current = messages;
        if (skipAutoScrollRef.current) {
            skipAutoScrollRef.current = false;
            return;
        }
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Bám đáy khi nội dung cao thêm (ảnh lazy tải xong, nội dung render bất đồng bộ)
    // nhưng không giành quyền cuộn khi người dùng đã chủ động cuộn lên.
    useEffect(() => {
        const container = messagesContainerRef.current;
        if (!container) return;

        const pinToBottom = () => {
            if (!atBottomRef.current) return;
            container.scrollTop = container.scrollHeight;
        };

        // Bất kỳ con nào của khung cao thêm (ảnh tải xong, nội dung render muộn) đều
        // làm sentinel lệch — observe mọi con, cập nhật lại khi danh sách tin đổi.
        const observer = new ResizeObserver(pinToBottom);
        const observeChildren = () => {
            observer.disconnect();
            Array.from(container.children).forEach((child) => observer.observe(child));
        };
        observeChildren();
        const mutations = new MutationObserver(observeChildren);
        mutations.observe(container, { childList: true });

        // Ảnh trong bong bóng không có width/height nên chỉ có chiều cao sau khi tải.
        // "load" không bubble → nghe ở pha capture trên container.
        const handleMediaLoad = (event: Event) => {
            if (event.target instanceof HTMLImageElement) pinToBottom();
        };
        container.addEventListener("load", handleMediaLoad, true);

        // Chỉ thao tác thật của người dùng mới được phép bỏ bám đáy.
        const markUserInput = () => {
            userInputAtRef.current = performance.now();
        };
        const userEvents = ["wheel", "touchstart", "touchmove", "keydown", "pointerdown"] as const;
        userEvents.forEach((name) => container.addEventListener(name, markUserInput, true));

        return () => {
            observer.disconnect();
            mutations.disconnect();
            container.removeEventListener("load", handleMediaLoad, true);
            userEvents.forEach((name) => container.removeEventListener(name, markUserInput, true));
        };
    }, [convKey]);

    // Khôi phục nháp khi mở hội thoại
    useEffect(() => {
        const el = editorRef.current;
        if (!el) return;
        const draft = getDraft(convKey);
        if (draft) el.innerHTML = draft;
    }, [convKey]);

    // Lưu nháp còn sót khi chuyển hội thoại hoặc đóng khung chat
    useEffect(() => {
        return () => {
            const { dirty, html } = draftStateRef.current;
            if (dirty) saveDraft(convKey, html);
            window.clearTimeout(draftTimerRef.current);
        };
    }, [convKey]);

    // Nhảy tới tin nhắn khi bấm từ panel "Tin nhắn đã lưu"
    useEffect(() => {
        const handleJump = (event: Event) => {
            const messageId = (event as CustomEvent<number>).detail;
            if (typeof messageId === "number") scrollToMessage(messageId);
        };
        window.addEventListener("chat:jump-to-message", handleJump);
        return () => window.removeEventListener("chat:jump-to-message", handleJump);
    }, []);

    const searchResults = useMemo(() => {
        const keyword = searchTerm.trim().toLowerCase();
        if (!keyword) return [];
        return messages.filter((message) =>
            getSearchableText(message.mes).toLowerCase().includes(keyword)
        );
    }, [messages, searchTerm]);

    const jumpToSearchResult = (index: number) => {
        if (searchResults.length === 0) return;
        const safeIndex =
            ((index % searchResults.length) + searchResults.length) % searchResults.length;
        setSearchIndex(safeIndex);
        scrollToMessage(searchResults[safeIndex].id);
    };

    // Nhãn phân cách ngày: "Hôm nay" / "Hôm qua" / "DD/MM/YYYY"
    const getDateSeparatorLabel = (timestamp: string): string => {
        const date = DateUtil.parse(timestamp);
        if (!date) return "";
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const targetDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const diffDays = Math.round(
            (today.getTime() - targetDay.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (diffDays === 0) return "Hôm nay"; // ponytail: hardcode until i18n keys land
        if (diffDays === 1) return "Hôm qua"; // ponytail: hardcode until i18n keys land
        return date.toLocaleDateString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        });
    };

    // Id tin nhắn chưa đọc đầu tiên (dựa trên baselineLastRead)
    const firstUnreadMessageId = useMemo(() => {
        if (!baselineLastReadRef.current || messages.length === 0) return null;
        const cutoff = new Date(baselineLastReadRef.current).getTime();
        if (Number.isNaN(cutoff)) return null;
        return messages.find((msg) => {
            if (msg.name === currentUsername) return false;
            const created = new Date(msg.createAt).getTime();
            return !Number.isNaN(created) && created > cutoff;
        })?.id ?? null;
    }, [messages, currentUsername]);

    // Gom tin nhắn theo ngày, chèn separator; đánh dấu tin nhắn được gộp nhóm
    const messagesWithSeparators = useMemo(() => {
        const result: Array<
            | { type: "separator"; label: string; key: string }
            | { type: "message"; message: ChatMessage; key: number; isGrouped: boolean; showUnreadDivider: boolean }
        > = [];
        let lastDate = "";
        let prevMsg: ChatMessage | null = null;
        messages.forEach((msg, idx) => {
            const label = getDateSeparatorLabel(msg.createAt);
            let newDay = false;
            if (label && label !== lastDate) {
                result.push({ type: "separator", label, key: `sep-${label}-${idx}` });
                lastDate = label;
                newDay = true;
            }
            // Gộp khi: cùng người gửi với tin liền trước, cùng ngày, cách nhau ≤ 5 phút.
            // Separator ngày (newDay) phá vỡ tính liền kề.
            let isGrouped = false;
            if (!newDay && prevMsg && prevMsg.name === msg.name) {
                const prevTime = new Date(prevMsg.createAt).getTime();
                const currTime = new Date(msg.createAt).getTime();
                if (!Number.isNaN(prevTime) && !Number.isNaN(currTime)) {
                    isGrouped =
                        new Date(prevTime).toDateString() === new Date(currTime).toDateString() &&
                        Math.abs(currTime - prevTime) <= 5 * 60 * 1000;
                }
            }
            result.push({
                type: "message",
                message: msg,
                key: msg.id,
                isGrouped,
                showUnreadDivider: firstUnreadMessageId !== null && msg.id === firstUnreadMessageId,
            });
            prevMsg = msg;
        });
        return result;
    }, [messages, firstUnreadMessageId]);

    // Chỉ separator của ngày đang ở trên cùng được sticky; các ngày khác để tĩnh.
    // activeDay do cuộn cập nhật; trước lần cuộn đầu lấy ngày cuối (chat mở ở đáy).
    const stickyDayLabel = useMemo(() => {
        if (activeDay) return activeDay;
        for (let i = messagesWithSeparators.length - 1; i >= 0; i--) {
            const item = messagesWithSeparators[i];
            if (item.type === "separator") return item.label;
        }
        return "";
    }, [activeDay, messagesWithSeparators]);

    const closeSearch = () => {
        setSearchOpen(false);
        setSearchTerm("");
        setSearchIndex(0);
    };

    const handleInput = () => {
        const el = editorRef.current;
        if (!el) return;
        const text = el.innerText.replace(/\u200B/g, "").trim();
        if (!text && !el.querySelector("ul, ol, blockquote, h1, h2, h3, h4, h5, h6")) {
            el.innerHTML = "";
        }
        setHasContent(Boolean(text));

        const html = el.innerHTML;
        draftStateRef.current = { html, dirty: true };
        window.clearTimeout(draftTimerRef.current);
        draftTimerRef.current = window.setTimeout(() => {
            saveDraft(convKey, html);
        }, 500);
    };

    const insertText = (text: string) => {
        const editor = editorRef.current;
        if (!editor) return;

        editor.focus();
        const sel = window.getSelection();
        if (sel && (!sel.anchorNode || !editor.contains(sel.anchorNode))) {
            const range = document.createRange();
            range.selectNodeContents(editor);
            range.collapse(false);
            sel.removeAllRanges();
            sel.addRange(range);
        }
        document.execCommand("insertText", false, text);
        handleInput();
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.nativeEvent.isComposing) return;

        if (event.key === "Escape") {
            setOpenStickerPicker(false);
            setOpenGifPicker(false);
            setOpenEmojiPicker(false);
            setReplyTarget(null);
            if (searchOpen) closeSearch();
            return;
        }

        if (event.key !== "Enter") return;

        event.preventDefault();
        // Enter = gửi; Shift+Enter và Alt+Enter = xuống dòng (giống Messenger/Zalo)
        if (event.altKey || event.shiftKey) {
            const sel = window.getSelection();
            const anchor = sel?.anchorNode;
            const inList = anchor
                ? Boolean((anchor.nodeType === Node.ELEMENT_NODE ? anchor as HTMLElement : anchor.parentElement)?.closest("li"))
                : false;
            document.execCommand(inList ? "insertParagraph" : "insertLineBreak");
            handleInput();
        } else {
            void handleSend();
        }
    };

    const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
        // Dán ảnh (chụp màn hình, copy ảnh) thì đưa vào danh sách tệp chờ gửi
        const pastedFiles = Array.from(event.clipboardData.files ?? []).filter((file) =>
            file.type.startsWith("image/")
        );
        if (pastedFiles.length > 0) {
            event.preventDefault();
            addFiles(pastedFiles);
            return;
        }

        event.preventDefault();
        const plainText = event.clipboardData.getData("text/plain");
        if (plainText) {
            document.execCommand("insertText", false, plainText);
            handleInput();
        }
    };

    const addFiles = (files: File[]) => {
        if (files.length === 0) return;

        const accepted: PendingFile[] = [];
        const errors: string[] = [];

        files.forEach((file) => {
            const validation = validateAttachment(file);
            if (validation.ok) {
                accepted.push({ file, url: URL.createObjectURL(file) });
            } else {
                errors.push(`${file.name}: ${validation.message}`);
            }
        });

        if (accepted.length > 0) {
            setPendingFiles((prev) => [...prev, ...accepted]);
        }
        setUploadError(errors.join("\n"));
    };

    const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
        addFiles(Array.from(event.target.files ?? []));
        event.target.value = "";
    };

    const removeFile = (index: number) => {
        setPendingFiles((prev) => {
            const target = prev[index];
            if (target) URL.revokeObjectURL(target.url);
            return prev.filter((_, fileIndex) => fileIndex !== index);
        });
    };

    const handleSend = async () => {
        if (isUploading || sendingRef.current) return;

        const text = htmlToMarkdown(editorRef.current?.innerHTML ?? "");
        if (!text && pendingFiles.length === 0) return;

        sendingRef.current = true;
        try {
            setUploadError("");

            // Lệnh nhanh: /gif <từ khoá> gửi GIF đầu tiên khớp từ khoá
            const gifCommand = text.match(/^\/gif\s+(.+)$/i);
            if (gifCommand) {
                const keyword = gifCommand[1].trim();
                try {
                    const gif = await fetchFirstGif(keyword);
                    if (!gif) {
                        toast.error(`Không tìm thấy GIF cho "${keyword}"`);
                        return;
                    }
                    onSend(makePayload("sticker", gif.url, [], myProfile));
                    if (editorRef.current) editorRef.current.innerHTML = "";
                    setHasContent(false);
                    draftStateRef.current = { html: "", dirty: false };
                    window.clearTimeout(draftTimerRef.current);
                    clearDraft(convKey);
                    toast.success("Đã gửi GIF");
                } catch {
                    toast.error("Không gửi được GIF, vui lòng thử lại.");
                }
                return;
            }

            let attachments: AttachmentValue[] = [];

            if (pendingFiles.length > 0) {
                const result = await startMultipleUpload(
                    "chat",
                    pendingFiles.map((item) => item.file)
                );

                if (!result.result) {
                    setUploadError(result.message);
                    return;
                }

                attachments = result.attachments;
                if (result.errors.length > 0) {
                    setUploadError(result.message);
                }

                pendingFiles.forEach((item) => URL.revokeObjectURL(item.url));
            }

            const type = attachments.length > 0 ? "attachment" : "chat";
            onSend(makePayload(type, text, attachments, myProfile, replyTarget));

            if (editorRef.current) editorRef.current.innerHTML = "";
            setHasContent(false);
            setPendingFiles([]);
            setReplyTarget(null);
            draftStateRef.current = { html: "", dirty: false };
            window.clearTimeout(draftTimerRef.current);
            clearDraft(convKey);
            setOpenStickerPicker(false);
            setOpenGifPicker(false);
            setOpenEmojiPicker(false);
        } catch {
            // Giữ nguyên nội dung nháp + tệp đính kèm để người dùng thử gửi lại
            toast.error("Gửi tin nhắn thất bại, thử lại sau"); // ponytail: hardcode until i18n keys land
        } finally {
            sendingRef.current = false;
        }
    };

    if (!currentTarget) {
        return (
            <div className="overflow-auto flex flex-col h-full items-center justify-center bg-gray-50 relative">
                <Menu
                    size="2.0rem"
                    onClick={onOpenMenu}
                    className="absolute top-4 left-4 lg:hidden p-3 bg-appchat-bluesky rounded-full shadow-md text-white active:bg-gray-100 hover:text-indigo-600 transition-colors"
                />
                <div className="text-center p-4">
                    <p className="text-xl font-semibold text-gray-700">{t("welcomeLongChat")}</p>
                    <p className="text-gray-500 mt-2">{t("selectChatToStart")}</p>
                </div>
            </div>
        );
    }

    const targetProfile = currentTarget.type === 0 ? profiles[currentTarget.name] : undefined;
    const targetLabel =
        currentTarget.name === currentUsername
            ? "My Document"
            : targetProfile?.displayName || currentTarget.name;

    return (
        <div
            className="py-0 flex flex-col h-full relative"
            onDragOver={(event) => {
                if (event.dataTransfer.types.includes("Files")) {
                    event.preventDefault();
                    setIsDraggingFile(true);
                }
            }}
            onDragLeave={(event) => {
                if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
                setIsDraggingFile(false);
            }}
            onDrop={(event) => {
                if (!event.dataTransfer.types.includes("Files")) return;
                event.preventDefault();
                setIsDraggingFile(false);
                addFiles(Array.from(event.dataTransfer.files ?? []));
            }}
        >
            {isDraggingFile && (
                <div className="pointer-events-none absolute inset-0 z-[60] flex flex-col items-center justify-center gap-2 border-2 border-dashed border-indigo-400 bg-indigo-50/80 text-indigo-700">
                    <Image size={36} />
                    <p className="text-sm font-semibold">{t("dropFilesToSend")}</p>
                </div>
            )}
            <div className="flex justify-between items-center p-1 px-3 border border-gray-200 h-16">
                <div className="flex gap-3 items-center">
                    <Menu
                        size="2.5rem"
                        onClick={onOpenMenu}
                        className="lg:hidden mr-1 text-gray-600 hover:text-black p-2 rounded-full active:bg-gray-200"
                    />
                    {targetProfile?.avatar ? (
                        <img
                            src={targetProfile.avatar}
                            alt={targetLabel}
                            className="w-12 h-12 rounded-full object-cover border border-gray-200"
                        />
                    ) : (
                        <div className="w-12 h-12 rounded-full border p-2 border-black bg-gray-150 flex justify-center items-center">
                            <User />
                        </div>
                    )}
                    <div>
                        <p className="font-semibold text-lg">{targetLabel}</p>
                        {currentTarget.type === 1 && (
                            <p>{currentTarget.memberCount ?? 0} {t("membersCount")}</p>
                        )}
                    </div>
                </div>
                <div className="flex gap-1">
                    <button
                        type="button"
                        title={t("searchInConversation")}
                        aria-label={t("searchInConversation")}
                        onClick={() => {
                            if (searchOpen) {
                                closeSearch();
                            } else {
                                setSearchOpen(true);
                            }
                        }}
                        className={`rounded p-2 cursor-pointer hover:text-neutral-500 dark:hover:text-neutral-400 ${searchOpen ? "bg-indigo-200 text-indigo-700" : ""}`}
                    >
                        <Search size="1.5rem" />
                    </button>
                    <button
                        type="button"
                        title={isMuted ? t("unmuteConversation") : t("muteConversation")}
                        aria-label={isMuted ? t("unmuteConversation") : t("muteConversation")}
                        onClick={() => {
                            if (!currentTarget) return;
                            dispatch(
                                toggleMuteConversation(
                                    conversationKey(currentTarget.type, currentTarget.name)
                                )
                            );
                            toast.info(
                                isMuted ? t("unmutedToast") : t("mutedToast")
                            );
                        }}
                        className={`rounded p-2 cursor-pointer hover:text-neutral-500 dark:hover:text-neutral-400 ${
                            isMuted ? "text-red-500" : ""
                        }`}
                    >
                        {isMuted ? <BellOff size="1.5rem" /> : <Bell size="1.5rem" />}
                    </button>
                    <PanelRight
                        size="2.25rem"
                        className={`rounded p-2 cursor-pointer hover:text-neutral-500 dark:hover:text-neutral-400 ${closeTabState ? "bg-indigo-200 text-indigo-700" : ""}`}
                        onClick={onCloseTab}
                    />
                </div>
            </div>

            {searchOpen && (
                <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 bg-gray-50 px-3 py-2">
                    <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 focus-within:border-indigo-500">
                        <Search size={15} className="shrink-0 text-gray-400" />
                        <input
                            type="search"
                            autoFocus
                            value={searchTerm}
                            placeholder={t("searchMessagesPlaceholder")}
                            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-gray-400"
                            onChange={(event) => {
                                setSearchTerm(event.target.value);
                                setSearchIndex(0);
                            }}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    jumpToSearchResult(event.shiftKey ? searchIndex - 1 : searchIndex + 1);
                                }
                                if (event.key === "Escape") closeSearch();
                            }}
                        />
                    </div>
                    <span className="shrink-0 text-xs text-gray-500">
                        {searchTerm.trim()
                            ? searchResults.length === 0
                                ? t("noSearchResults")
                                : `${searchIndex + 1}/${searchResults.length}`
                            : t("enterKeywordToSearch")}
                    </span>
                    <div className="flex shrink-0 items-center gap-1">
                        <button
                            type="button"
                            title={t("prevResult")}
                            disabled={searchResults.length === 0}
                            onClick={() => jumpToSearchResult(searchIndex - 1)}
                            className="rounded p-1 text-gray-600 hover:bg-gray-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                            <ChevronUp size={16} />
                        </button>
                        <button
                            type="button"
                            title={t("nextResult")}
                            disabled={searchResults.length === 0}
                            onClick={() => jumpToSearchResult(searchIndex + 1)}
                            className="rounded p-1 text-gray-600 hover:bg-gray-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                            <ChevronDown size={16} />
                        </button>
                        <button
                            type="button"
                            title={t("closeSearch")}
                            onClick={closeSearch}
                            className="rounded p-1 text-gray-600 hover:bg-gray-200 cursor-pointer"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>
            )}

            {/* Pinned Messages Banner */}
            {pinnedList.length > 0 && (
                <div className="border-b border-amber-200 bg-amber-50/90 px-3 py-2 text-xs text-gray-800">
                    <div className="flex items-center justify-between gap-2">
                        <button
                            type="button"
                            onClick={() => scrollToMessage(pinnedList[0].id)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                        >
                            <Pin size={14} className="shrink-0 text-amber-600" />
                            <div className="min-w-0 flex-1">
                                <span className="font-semibold text-amber-800 mr-1.5">
                                    {pinnedList[0].name === currentUsername
                                        ? t("you")
                                        : profiles[pinnedList[0].name]?.displayName || pinnedList[0].name}:
                                </span>
                                <span className="truncate text-gray-700">
                                    {formatMessagePreview(pinnedList[0].mes) || t("pinnedMessageFallback")}
                                </span>
                            </div>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                            {pinnedList.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() => setShowAllPinned((prev) => !prev)}
                                    className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-medium text-amber-700 hover:bg-amber-100 cursor-pointer"
                                >
                                    <span>+{pinnedList.length - 1}</span>
                                    {showAllPinned ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => dispatch(unpinMessage({ key: convKey, messageId: pinnedList[0].id }))}
                                title={t("unpinTitle")}
                                className="rounded p-1 text-gray-500 hover:bg-amber-100 hover:text-gray-700 cursor-pointer"
                            >
                                <X size={13} />
                            </button>
                        </div>
                    </div>

                    {showAllPinned && pinnedList.length > 1 && (
                        <div className="mt-2 space-y-1 border-t border-amber-200/70 pt-2 max-h-32 overflow-y-auto">
                            {pinnedList.slice(1).map((item) => (
                                <div key={item.id} className="flex items-center justify-between gap-2">
                                    <button
                                        type="button"
                                        onClick={() => scrollToMessage(item.id)}
                                        className="min-w-0 flex-1 truncate text-left hover:underline cursor-pointer"
                                    >
                                        <span className="font-semibold text-amber-800 mr-1">
                                            {item.name === currentUsername
                                                ? t("you")
                                                : profiles[item.name]?.displayName || item.name}:
                                        </span>
                                        <span>{formatMessagePreview(item.mes) || t("pinnedMessageFallback")}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => dispatch(unpinMessage({ key: convKey, messageId: item.id }))}
                                        title={t("unpinTitle")}
                                        className="rounded p-0.5 text-gray-400 hover:text-gray-700 cursor-pointer"
                                    >
                                        <X size={12} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Messages */}
            <div
                ref={messagesContainerRef}
                onScroll={handleScroll}
                className="relative flex-1 overflow-y-auto overflow-x-hidden flex flex-col gap-1 w-full p-2"
                style={{ background: "var(--chat-wallpaper, rgba(209, 213, 219, 0.5))" }}
            >
                <div className="mt-auto" />

                {loadingOlder && isLoadingMessages && (
                    <div className="sticky top-2 z-20 flex justify-center py-2">
                        <span className="rounded-full bg-gray-700/70 px-3 py-1 text-xs text-white">
                            Đang tải tin nhắn cũ…
                        </span>
                    </div>
                )}

                {isLoadingMessages && messages.length === 0 && (
                    <div
                        aria-busy="true"
                        aria-label="Đang tải tin nhắn"
                        data-testid="messages-skeleton"
                        className="flex flex-col gap-3 px-1 py-2"
                    >
                        {SKELETON_ROWS.map((row, index) => (
                            <div
                                key={index}
                                className={`flex ${row.owner ? "justify-end" : "justify-start"}`}
                            >
                                <div
                                    className={`${row.width} h-9 animate-pulse rounded-2xl bg-gray-300/70`}
                                />
                            </div>
                        ))}
                    </div>
                )}

                {!isLoadingMessages && messages.length === 0 && (
                    <p className="text-center text-gray-500 mt-10">{t("startConversation")}</p>
                )}

                {messagesWithSeparators.map((item) => {
                    // Vạch "Tin nhắn chưa đọc" trước tin nhắn chưa đọc đầu tiên (theo id)
                    if (item.type === "message" && item.showUnreadDivider) {
                        return (
                            <React.Fragment key={`unread-divider-${item.key}`}>
                                <div className="my-1 flex items-center gap-2 text-[11px] font-medium text-red-500 uppercase tracking-wider">
                                    <div className="flex-1 border-t border-red-400" />
                                    <span className="px-2 whitespace-nowrap">{t("unreadMessages")}</span>
                                    <div className="flex-1 border-t border-red-400" />
                                </div>
                                <Message
                                    key={item.key}
                                    messageId={item.message.id}
                                    rawMessage={item.message.mes}
                                    isOwner={item.message.name === currentUsername}
                                    username={
                                        item.message.name === currentUsername
                                            ? t("you")
                                            : profiles[item.message.name]?.displayName || item.message.name
                                    }
                                    avatarUrl={profiles[item.message.name]?.avatar}
                                    time={item.message.createAt}
                                    isPinned={pinnedList.some((p) => p.id === item.message.id)}
                                    isHighlighted={highlightedMsgId === item.message.id}
                                    isGrouped={item.isGrouped}
                                    onTogglePin={() =>
                                        dispatch(
                                            togglePinMessage({
                                                key: convKey,
                                                message: {
                                                    id: item.message.id,
                                                    name: item.message.name,
                                                    mes: item.message.mes,
                                                    createAt: item.message.createAt,
                                                },
                                            })
                                        )
                                    }
                                    onForward={
                                        onForward ? () => onForward(item.message.mes) : undefined
                                    }
                                    onReply={() =>
                                        setReplyTarget({
                                            id: item.message.id,
                                            name:
                                                item.message.name === currentUsername
                                                    ? t("you")
                                                    : profiles[item.message.name]?.displayName || item.message.name,
                                            preview: formatMessagePreview(item.message.mes),
                                        })
                                    }
                                    onJumpToMessage={scrollToMessage}
                                    conversationKey={convKey}
                                    conversationName={currentTarget?.name}
                                    onQuickReply={(text) =>
                                        onSend(
                                            makePayload("chat", text, [], myProfile, {
                                                id: item.message.id,
                                                name:
                                                    item.message.name === currentUsername
                                                        ? "Bạn"
                                                        : profiles[item.message.name]?.displayName || item.message.name,
                                                preview: formatMessagePreview(item.message.mes),
                                            })
                                        )
                                    }
                                    imageList={messageImageUrls}
                                />
                            </React.Fragment>
                        );
                    }

                    if (item.type === "separator") {
                        const isSticky = item.label === stickyDayLabel;
                        return (
                            <div
                                key={item.key}
                                data-day-sep={item.label}
                                className={`${isSticky ? "sticky top-0 z-10 " : ""}my-1 flex items-center gap-2 text-[11px] font-medium text-gray-500 uppercase tracking-wider px-2 py-0.5`}
                                style={{ background: "var(--chat-wallpaper, rgba(209, 213, 219, 0.5))" }}
                            >
                                <div className="flex-1 border-t border-gray-300/60" />
                                <span className="px-2 whitespace-nowrap">{item.label}</span>
                                <div className="flex-1 border-t border-gray-300/60" />
                            </div>
                        );
                    }

                    const msg = item.message;
                    const senderProfile = profiles[msg.name];
                    const isPinned = pinnedList.some((p) => p.id === msg.id);
                    return (
                        <Message
                            key={msg.id}
                            messageId={msg.id}
                            rawMessage={msg.mes}
                            isOwner={msg.name === currentUsername}
                            username={
                                msg.name === currentUsername
                                    ? t("you")
                                    : senderProfile?.displayName || msg.name
                            }
                            avatarUrl={senderProfile?.avatar}
                            time={msg.createAt}
                            isPinned={isPinned}
                            isHighlighted={highlightedMsgId === msg.id}
                            isGrouped={item.isGrouped}
                            onTogglePin={() =>
                                dispatch(
                                    togglePinMessage({
                                        key: convKey,
                                        message: {
                                            id: msg.id,
                                            name: msg.name,
                                            mes: msg.mes,
                                            createAt: msg.createAt,
                                        },
                                    })
                                )
                            }
                            onForward={
                                onForward ? () => onForward(msg.mes) : undefined
                            }
                            onReply={() =>
                                setReplyTarget({
                                    id: msg.id,
                                    name:
                                        msg.name === currentUsername
                                            ? t("you")
                                            : senderProfile?.displayName || msg.name,
                                    preview: formatMessagePreview(msg.mes),
                                })
                            }
                            onJumpToMessage={scrollToMessage}
                            conversationKey={convKey}
                            conversationName={currentTarget?.name}
                            onQuickReply={(text) =>
                                onSend(
                                    makePayload("chat", text, [], myProfile, {
                                        id: msg.id,
                                        name:
                                            msg.name === currentUsername
                                                ? "Bạn"
                                                : senderProfile?.displayName || msg.name,
                                                preview: formatMessagePreview(msg.mes),
                                            })
                                )
                            }
                            imageList={messageImageUrls}
                        />
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Scroll to bottom button */}
            {showScrollBottom && (
                <button
                    type="button"
                    onClick={() => scrollToBottom()}
                    className="absolute bottom-20 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg transition-all hover:bg-indigo-700 hover:scale-105"
                    aria-label="Xuống tin mới nhất"
                >
                    <ArrowDown size={20} />
                    {newMessageCount > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                            {newMessageCount > 99 ? "99+" : newMessageCount}
                        </span>
                    )}
                </button>
            )}

            {/* Composer */}
            <div className="mb-16 lg:mb-0">
                <ChatToolBar inputRef={editorRef} onInsert={handleInput} />
                <div className="flex flex-col p-1 pt-0">
                    {replyTarget && (
                        <div className="mx-2 mb-1 flex items-start gap-2 rounded-lg border-l-4 border-indigo-400 bg-gray-100 px-2.5 py-1.5">
                            <CornerUpLeft size={14} className="mt-0.5 shrink-0 text-indigo-500" />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-[11px] font-semibold text-indigo-600">
                                    {t("replyingTo")} {replyTarget.name}
                                </p>
                                <p className="truncate text-[11px] text-gray-500">
                                    {replyTarget.preview || t("messageLabel")}
                                </p>
                            </div>
                            <button
                                type="button"
                                title={t("cancelReply")}
                                onClick={() => setReplyTarget(null)}
                                className="shrink-0 rounded p-0.5 text-gray-500 hover:bg-gray-200 hover:text-gray-700 cursor-pointer"
                            >
                                <X size={13} />
                            </button>
                        </div>
                    )}
                    {(isUploading || uploadError) && (
                        <div className="px-2 pb-1 text-xs">
                            {isUploading ? (
                                <div className="flex items-center gap-2 text-indigo-600">
                                    <Loader2 size={14} className="animate-spin" />
                                    <span className="shrink-0">{t("uploading")} {progress}%</span>
                                    <div className="h-1 flex-1 overflow-hidden rounded bg-gray-200">
                                        <div
                                            className="h-full rounded bg-indigo-500 transition-all"
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>
                                </div>
                            ) : (
                                <p className="whitespace-pre-line text-red-500">{uploadError}</p>
                            )}
                        </div>
                    )}

                    {pendingFiles.length > 0 && (
                        <div className="flex gap-2 mb-2 overflow-x-auto pb-2">
                            {pendingFiles.map((item, index) => (
                                <div
                                    key={`${item.file.name}-${index}`}
                                    className="relative w-16 h-16 shrink-0 border rounded-lg bg-gray-50 overflow-hidden group"
                                >
                                    <button
                                        type="button"
                                        onClick={() => removeFile(index)}
                                        disabled={isUploading}
                                        title={isUploading ? t("cannotRemoveWhileUploading") : t("removeFile")}
                                        className={`absolute top-0 right-0 bg-red-500 text-white p-0.5 rounded-bl z-10 ${isUploading ? "cursor-not-allowed opacity-40" : "opacity-80 hover:opacity-100"}`}
                                    >
                                        <X size={12} aria-hidden="true" />
                                    </button>
                                    {item.file.type.startsWith("image/") ? (
                                        <img
                                            src={item.url}
                                            alt="preview"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : item.file.type.startsWith("video/") ? (
                                        <video
                                            src={item.url}
                                            muted
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex flex-col items-center justify-center h-full gap-1 text-[10px] text-center p-1 bg-white">
                                            <FileText size={18} className="shrink-0 text-indigo-500" aria-hidden="true" />
                                            <span className="w-full truncate" title={item.file.name}>
                                                {item.file.name}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    <input
                        type="file"
                        multiple
                        className="hidden"
                        ref={fileInputRef}
                        onChange={handleFileSelect}
                    />

                    <div className="min-h-4 flex p-2 pt-0">
                        <div
                            ref={editorRef}
                            contentEditable
                            suppressContentEditableWarning
                            role="textbox"
                            aria-multiline="true"
                            data-placeholder={`${t("messagePlaceholderPrefix")} ${targetLabel}...`}
                            title={
                                language === "en"
                                    ? "Enter to send, Shift+Enter for a new line"
                                    : "Enter để gửi, Shift+Enter để xuống dòng"
                            }
                            style={{ fontSize: "var(--chat-font-size, 15px)" }}
                            className={`min-w-0 max-h-[150px] overflow-y-auto bg-neutral-200/75 rounded-3xl py-2 px-4 flex-1 border-none outline-none focus:ring-0 empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400 empty:before:pointer-events-none ${MARKDOWN_PROSE_CLASS}`}
                            onInput={handleInput}
                            onKeyDown={handleKeyDown}
                            onPaste={handlePaste}
                        />

                        <div className="flex items-start px-3 justify-end gap-3">
                            <div className="relative flex items-start justify-end gap-3 pt-2">
                                <Image
                                    size="1.5rem"
                                    className={`text-gray-600 hover:text-blue-600 transition-colors ${isUploading ? "cursor-not-allowed opacity-40" : "cursor-pointer"}`}
                                    aria-hidden="true"
                                    onClick={() => {
                                        if (!isUploading) {
                                            setOpenStickerPicker(false);
                                            setOpenGifPicker(false);
                                            setOpenEmojiPicker(false);
                                            fileInputRef.current?.click();
                                        }
                                    }}
                                />
                                <Sticker
                                    size="1.5rem"
                                    className="cursor-pointer text-gray-600 hover:text-blue-600 transition-colors"
                                    aria-hidden="true"
                                    onClick={() => {
                                        setOpenEmojiPicker(false);
                                        setOpenGifPicker(false);
                                        setOpenStickerPicker((open) => !open);
                                    }}
                                />
                                {openStickerPicker && (
                                    <StickerPicker
                                        onSelect={(src) => {
                                            onSend(makePayload("sticker", src, [], myProfile));
                                            setOpenStickerPicker(false);
                                        }}
                                        onClose={() => setOpenStickerPicker(false)}
                                    />
                                )}
                                <span
                                    title="GIF"
                                    aria-label="Chọn GIF"
                                    className="text-gray-600 hover:text-blue-600 transition-colors cursor-pointer"
                                    onClick={() => {
                                        setOpenStickerPicker(false);
                                        setOpenEmojiPicker(false);
                                        setOpenGifPicker((open) => !open);
                                    }}
                                >
                                    <Film size="1.5rem" aria-hidden="true" />
                                </span>
                                {openGifPicker && (
                                    <GifPicker
                                        onSelect={(gifUrl) => {
                                            onSend(makePayload("sticker", gifUrl, [], myProfile));
                                            setOpenGifPicker(false);
                                        }}
                                        onClose={() => setOpenGifPicker(false)}
                                    />
                                )}
                                <Smile
                                    size="1.5rem"
                                    className="cursor-pointer text-gray-600 hover:text-blue-600 transition-colors"
                                    aria-hidden="true"
                                    onClick={() => {
                                        setOpenStickerPicker(false);
                                        setOpenGifPicker(false);
                                        setOpenEmojiPicker((open) => !open);
                                    }}
                                />
                                {openEmojiPicker && (
                                    <EmojiCustomPicker
                                        onSelect={insertText}
                                        onClose={() => setOpenEmojiPicker(false)}
                                    />
                                )}
                            </div>
                            <div className="pt-0.5">
                                <button
                                    type="button"
                                    aria-label={t("sendMessage")}
                                    onClick={() => { void handleSend(); }}
                                    disabled={isUploading || (!hasContent && pendingFiles.length === 0)}
                                    className={`rounded-full p-2 transition-colors text-white ${isUploading || (!hasContent && pendingFiles.length === 0)
                                        ? "bg-blue-300 cursor-not-allowed"
                                        : "bg-blue-600 hover:bg-blue-700 cursor-pointer"
                                        }`}
                                >
                                    {isUploading ? (
                                        <Loader2 size="1.25rem" className="animate-spin" aria-hidden="true" />
                                    ) : (
                                        <SendHorizonal size="1.25rem" aria-hidden="true" />
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
