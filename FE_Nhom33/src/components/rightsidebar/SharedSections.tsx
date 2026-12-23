import { useState } from "react";
import type { ChatMessage, PinnedMessage } from "@/store/slice/chatSlice";
import { exportConversation, type ExportFormat } from "@/utils/exportChat";
import {
  getSavedMessagesSnapshot,
  parseSavedMessagesSnapshot,
  subscribeSavedMessages,
  toggleSavedMessage,
} from "@/utils/bookmarks";
import { DateUtil } from "@/utils/DateUtil";
import { formatMessagePreview } from "@/utils/markdownUtil";
import { openImageViewer } from "@/utils/imageViewer";
import { useLanguage } from "@/i18n/LanguageContext";
import {
  BsBell,
  BsSearch,
  BsPinAngle,
  BsPersonPlus,
  BsImage,
  BsFileEarmarkText,
  BsFiletypePdf,
  BsLink45Deg,
  BsChevronDown,
  BsChevronUp,
  BsTrash,
  BsBoxArrowRight,
  BsShieldX,
  BsClipboard,
  BsShare,
  BsBookmarkStar,
  BsArchive,
  BsDownload,
} from "react-icons/bs";
import { useMemo, useSyncExternalStore } from "react";

export function QuickActions({
  isGroup = false,
  isPinnedChat = false,
  onAddMember,
  onTogglePinChat,
}: {
  isGroup?: boolean;
  isPinnedChat?: boolean;
  onAddMember?: () => void;
  onTogglePinChat?: () => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="flex items-center justify-center gap-4 mt-5">
      <button
        type="button"
        className="flex flex-col items-center gap-1 text-gray-600 hover:text-blue-600 transition cursor-pointer"
      >
        <div className="w-10 h-10 rounded-full bg-gray-100 hover:bg-blue-50 flex items-center justify-center transition">
          <BsBell size={18} />
        </div>
        <span className="text-[11px] font-medium">{t("notifications")}</span>
      </button>

      <button
        type="button"
        className="flex flex-col items-center gap-1 text-gray-600 hover:text-blue-600 transition cursor-pointer"
      >
        <div className="w-10 h-10 rounded-full bg-gray-100 hover:bg-blue-50 flex items-center justify-center transition">
          <BsSearch size={18} />
        </div>
        <span className="text-[11px] font-medium">{t("search")}</span>
      </button>

      {isGroup && (
        <button
          type="button"
          onClick={onAddMember}
          className="flex flex-col items-center gap-1 text-gray-600 hover:text-blue-600 transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-full bg-gray-100 hover:bg-blue-50 flex items-center justify-center transition">
            <BsPersonPlus size={18} />
          </div>
          <span className="text-[11px] font-medium">{t("addMember")}</span>
        </button>
      )}

      <button
        type="button"
        onClick={onTogglePinChat}
        className={`flex flex-col items-center gap-1 transition cursor-pointer ${
          isPinnedChat ? "text-blue-600" : "text-gray-600 hover:text-blue-600"
        }`}
      >
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
            isPinnedChat ? "bg-blue-50 text-blue-600" : "bg-gray-100 hover:bg-blue-50"
          }`}
        >
          <BsPinAngle size={18} />
        </div>
        <span className="text-[11px] font-medium">
          {isPinnedChat ? t("pinnedChat") : t("pinChat")}
        </span>
      </button>
    </div>
  );
}

export interface SharedFile {
  name: string;
  url?: string;
  size?: string;
  date?: string;
}

export interface SharedLink {
  url: string;
  date?: string;
}

// 2. Khối Ảnh & Video đã gửi dùng chung
export function MediaSection({ media = [] }: { media?: string[] }) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="p-4 border-b border-gray-100">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-sm font-semibold text-gray-700 hover:text-gray-900 cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <BsImage size={17} className="text-gray-500" />
          <span>{t("sharedMedia")} ({media.length})</span>
        </div>
        {isOpen ? <BsChevronUp size={14} /> : <BsChevronDown size={14} />}
      </button>

      {isOpen && (
        media.length === 0 ? (
          <p className="mt-3 text-xs text-gray-400 text-center">
            {t("noMedia")}
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {media.map((url, idx) => (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => openImageViewer(media, idx)}
                title="Xem ảnh/video"
                className="block aspect-square overflow-hidden rounded-md border border-gray-200 hover:opacity-90 transition cursor-zoom-in"
              >
                <img
                  src={url}
                  alt={`media-${idx}`}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )
      )}
    </div>
  );
}


// Khối link mời tham gia nhóm dùng chung
export function InviteLinkSection({ roomName = "" }: { roomName?: string }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!roomName) return null;

  const inviteLink = `${window.location.origin}/g/${encodeURIComponent(roomName)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Sao chép link mời nhóm:", inviteLink);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: roomName, url: inviteLink });
        return;
      } catch {
        // Người dùng huỷ chia sẻ
      }
    }
    await handleCopy();
  };

  return (
    <div className="p-4 border-b border-gray-100">
      <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
        <BsLink45Deg size={17} className="text-gray-500" />
        <span>{t("inviteLink")}</span>
      </div>
      <p className="mt-2 truncate rounded-lg bg-gray-50 px-2.5 py-2 text-xs text-gray-500" title={inviteLink}>
        {inviteLink}
      </p>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-gray-200 px-2 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer"
        >
          <BsClipboard size={13} />
          {copied ? t("copied") : t("copy")}
        </button>
        <button
          type="button"
          onClick={() => void handleShare()}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-2 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500 cursor-pointer"
        >
          <BsShare size={13} />
          {t("share")}
        </button>
      </div>
    </div>
  );
}

// Khối công cụ hội thoại: lưu trữ + xuất dữ liệu
export function ConversationToolsSection({
  conversationName = "",
  messages = [],
  currentUsername = "",
  isArchived = false,
  onToggleArchive,
}: {
  conversationName?: string;
  messages?: ChatMessage[];
  currentUsername?: string;
  isArchived?: boolean;
  onToggleArchive?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);

  const handleExport = (format: ExportFormat) => {
    if (!conversationName) return;
    exportConversation(conversationName, messages, format, currentUsername);
  };

  return (
    <div className="p-4 border-b border-gray-100">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-sm font-semibold text-gray-700 hover:text-gray-900 cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <BsDownload size={16} className="text-gray-500" />
          <span>Công cụ hội thoại</span>
        </div>
        {isOpen ? <BsChevronUp size={14} /> : <BsChevronDown size={14} />}
      </button>

      {isOpen && (
        <div className="mt-3 space-y-2 text-xs">
          <button
            type="button"
            onClick={onToggleArchive}
            className="flex w-full items-center gap-2 rounded-lg p-2 text-left text-gray-700 transition hover:bg-gray-100 cursor-pointer"
          >
            <BsArchive size={14} className="text-gray-500" />
            {isArchived ? "Bỏ lưu trữ hội thoại" : "Lưu trữ hội thoại"}
          </button>

          <div>
            <p className="mb-1 px-2 text-[11px] font-medium uppercase tracking-wide text-gray-400">
              Xuất hội thoại
            </p>
            <div className="flex gap-1.5 px-1">
              {(["md", "json", "txt"] as ExportFormat[]).map((format) => (
                <button
                  key={format}
                  type="button"
                  onClick={() => handleExport(format)}
                  className="flex-1 rounded-lg border border-gray-200 px-2 py-1.5 font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer"
                >
                  .{format}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleExport("pdf")}
                className="flex-1 rounded-lg border border-gray-200 px-2 py-1.5 font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer flex items-center justify-center gap-1"
              >
                <BsFiletypePdf size={14} />
                PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Khối "Tin nhắn đã lưu"
export function SavedMessagesSection({
  conversationKey = "",
  conversationName = "",
}: {
  conversationKey?: string;
  conversationName?: string;
}) {
  const [isOpen, setIsOpen] = useState(true);
  const savedSnapshot = useSyncExternalStore(
    subscribeSavedMessages,
    getSavedMessagesSnapshot,
    getSavedMessagesSnapshot
  );
  const items = useMemo(() => parseSavedMessagesSnapshot(savedSnapshot), [savedSnapshot]);
  const visible = items.filter((item) =>
    conversationKey ? item.key === conversationKey : true
  );

  return (
    <div className="p-4 border-b border-gray-100">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-sm font-semibold text-gray-700 hover:text-gray-900 cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <BsBookmarkStar size={16} className="text-gray-500" />
          <span>Tin nhắn đã lưu ({visible.length})</span>
        </div>
        {isOpen ? <BsChevronUp size={14} /> : <BsChevronDown size={14} />}
      </button>

      {isOpen &&
        (visible.length === 0 ? (
          <p className="mt-3 text-center text-xs text-gray-400">
            Chưa có tin nhắn nào được lưu
          </p>
        ) : (
          <div className="mt-3 space-y-1.5">
            {visible.map((item) => (
              <div
                key={`${item.key}-${item.messageId}`}
                className="group flex items-start gap-2 rounded-lg border border-gray-200 bg-gray-50 px-2 py-1.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(
                      new CustomEvent("chat:jump-to-message", { detail: item.messageId })
                    );
                  }}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <p className="truncate text-[11px] font-semibold text-indigo-600">
                    {item.name}
                    {conversationName === "" && item.conversationName
                      ? ` · ${item.conversationName}`
                      : ""}
                  </p>
                  <p className="truncate text-[11px] text-gray-500">{item.preview}</p>
                </button>
                <button
                  type="button"
                  aria-label="Bỏ lưu"
                  onClick={() => {
                    toggleSavedMessage(item);
                  }}
                  className="shrink-0 rounded p-0.5 text-gray-400 opacity-0 transition hover:text-red-500 group-hover:opacity-100 cursor-pointer"
                >
                  <BsTrash size={12} />
                </button>
              </div>
            ))}
          </div>
        ))}
    </div>
  );
}

export function FilesSection({ files = [] }: { files?: SharedFile[] }) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="p-4 border-b border-gray-100">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-sm font-semibold text-gray-700 hover:text-gray-900 cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <BsFileEarmarkText size={17} className="text-gray-500" />
          <span>{t("sharedFiles")} ({files.length})</span>
        </div>
        {isOpen ? <BsChevronUp size={14} /> : <BsChevronDown size={14} />}
      </button>

      {isOpen && (
        files.length === 0 ? (
          <p className="mt-3 text-xs text-gray-400 text-center">
            {t("noFiles")}
          </p>
        ) : (
          <div className="mt-3 space-y-2 text-xs">
            {files.map((file, i) => (
              <a
                key={`${file.name}-${i}`}
                href={file.url || "#"}
                target={file.url ? "_blank" : undefined}
                rel={file.url ? "noopener noreferrer" : undefined}
                className="flex items-center justify-between p-2 rounded-lg bg-gray-50 hover:bg-gray-100 transition cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <BsFileEarmarkText size={16} className="text-blue-600 shrink-0" />
                  <div className="truncate">
                    <p className="font-medium text-gray-800 truncate">{file.name}</p>
                    {file.size && <span className="text-[10px] text-gray-400">{file.size}</span>}
                  </div>
                </div>
                {file.date && <span className="text-[10px] text-gray-400 shrink-0">{file.date}</span>}
              </a>
            ))}
          </div>
        )
      )}
    </div>
  );
}

// 4. Khối Link đã chia sẻ
export function LinksSection({ links = [] }: { links?: SharedLink[] }) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="p-4 border-b border-gray-100">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-sm font-semibold text-gray-700 hover:text-gray-900 cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <BsLink45Deg size={18} className="text-gray-500" />
          <span>{t("sharedLinks")} ({links.length})</span>
        </div>
        {isOpen ? <BsChevronUp size={14} /> : <BsChevronDown size={14} />}
      </button>

      {isOpen && (
        links.length === 0 ? (
          <p className="mt-3 text-xs text-gray-400 text-center">
            {t("noLinks")}
          </p>
        ) : (
          <div className="mt-3 space-y-2 text-xs">
            {links.map((item, i) => {
              let hostname = item.url;
              try {
                hostname = new URL(item.url).hostname.replace(/^www\./, "");
              } catch {
                // Keep raw url
              }
              return (
                <a
                  key={`${item.url}-${i}`}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 p-2 rounded-lg bg-gray-50 hover:bg-gray-100 transition cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <BsLink45Deg size={16} className="text-indigo-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-medium text-gray-800 truncate">{hostname}</p>
                      <p className="text-[10px] text-gray-400 truncate">{item.url}</p>
                    </div>
                  </div>
                  {item.date && <span className="text-[10px] text-gray-400 shrink-0">{item.date}</span>}
                </a>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}

// 5. Khối Tin nhắn đã ghim
export function PinnedSection({
  pinned = [],
  isOpen,
  onToggle,
  onUnpin,
}: {
  pinned?: PinnedMessage[];
  isOpen: boolean;
  onToggle: () => void;
  onUnpin?: (messageId: number) => void;
}) {
  const { t } = useLanguage();
  return (
    <div className="p-4 border-b border-gray-100">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between text-sm font-semibold text-gray-700 hover:text-gray-900 cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <BsPinAngle size={17} className="text-amber-500" />
          <span>{t("pinnedMessages")} ({pinned.length})</span>
        </div>
        {isOpen ? <BsChevronUp size={14} /> : <BsChevronDown size={14} />}
      </button>

      {isOpen && (
        pinned.length === 0 ? (
          <p className="mt-3 text-xs text-gray-400 text-center">
            {t("noPinnedMessages")}
          </p>
        ) : (
          <div className="mt-3 space-y-2 text-xs">
            {pinned.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2 p-2 rounded-lg bg-amber-50/70 border border-amber-100"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="font-semibold text-amber-800 truncate">{item.name}</span>
                    <span className="text-[10px] text-gray-400 shrink-0">
                      {DateUtil.formatChatTime(item.createAt)}
                    </span>
                  </div>
                  <p className="text-gray-700 break-words line-clamp-2">
                    {formatMessagePreview(item.mes) || t("pinnedMessageFallback")}
                  </p>
                </div>
                {onUnpin && (
                  <button
                    type="button"
                    onClick={() => onUnpin(item.id)}
                    title={t("unpinTitle")}
                    className="text-[11px] text-gray-400 hover:text-red-500 shrink-0 cursor-pointer"
                  >
                    {t("unpin")}
                  </button>
                )}
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}

// 6. Khối Tùy chọn & Bảo mật dùng chung
export function PrivacySection({
  isGroup = false,
  onLeaveGroup,
  leaveError,
}: {
  isGroup?: boolean;
  onLeaveGroup?: () => void;
  leaveError?: string | null;
}) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="p-4">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between text-sm font-semibold text-gray-700 hover:text-gray-900 cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <BsLink45Deg size={18} className="text-gray-500" />
          <span>{t("privacyAndOptions")}</span>
        </div>
        {isOpen ? <BsChevronUp size={14} /> : <BsChevronDown size={14} />}
      </button>

      {isOpen && (
        <div className="mt-3 space-y-1.5 text-xs">
          <button
            type="button"
            className="w-full flex items-center gap-2.5 p-2 rounded-lg text-gray-700 hover:bg-gray-100 transition text-left cursor-pointer"
          >
            <BsTrash size={15} className="text-gray-500" />
            <span>{t("deleteHistory")}</span>
          </button>

          {isGroup ? (
            <button
              type="button"
              onClick={onLeaveGroup}
              className="w-full flex items-center gap-2.5 p-2 rounded-lg text-red-600 hover:bg-red-50 transition text-left cursor-pointer"
            >
              <BsBoxArrowRight size={15} />
              <span>{t("leaveGroup")}</span>
            </button>
          ) : (
            <button
              type="button"
              className="w-full flex items-center gap-2.5 p-2 rounded-lg text-red-600 hover:bg-red-50 transition text-left cursor-pointer"
            >
              <BsShieldX size={15} />
              <span>{t("blockUser")}</span>
            </button>
          )}

          {leaveError && (
            <p className="px-2 pt-1 text-[11px] text-red-500">{leaveError}</p>
          )}
        </div>
      )}
    </div>
  );
}
