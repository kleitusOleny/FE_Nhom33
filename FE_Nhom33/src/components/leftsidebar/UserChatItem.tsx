import { Pin, PinOff, Mail } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import type { ChatTarget } from "@/store/slice/chatSlice";
import { DateUtil } from "@/utils/DateUtil";

interface UserChatItemProps {
  chat: ChatTarget;
  isSelected: boolean;
  isOnline?: boolean;
  isPinned?: boolean;
  avatarUrl?: string;
  displayName?: string;
  lastMessageText?: string;
  unreadCount?: number;
  onSelect: (chat: ChatTarget) => void;
  onTogglePin?: () => void;
  onMarkUnread?: (chat: ChatTarget) => void;
}

export default function UserChatItem({
  chat,
  isSelected,
  isOnline = false,
  isPinned = false,
  avatarUrl,
  displayName,
  lastMessageText,
  unreadCount = 0,
  onSelect,
  onTogglePin,
  onMarkUnread,
}: UserChatItemProps) {
  const { t } = useLanguage();
  const label = displayName || chat.name;

  return (
    <div
      onClick={() => onSelect(chat)}
      className={`group p-3.5 flex items-center gap-3 cursor-pointer transition ${
        isSelected
          ? "bg-blue-50/80 border-l-4 border-blue-600"
          : "hover:bg-gray-50"
      }`}
    >
      <div className="relative shrink-0">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={label}
            className="w-11 h-11 rounded-full object-cover border border-gray-200 shadow-xs"
          />
        ) : (
          <div className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm text-white shadow-xs bg-gradient-to-tr from-blue-600 to-cyan-500">
            {label.charAt(0).toUpperCase()}
          </div>
        )}
        <span
          className={`absolute bottom-0 right-0 w-3 h-3 border-2 border-white rounded-full ${
            isOnline ? "bg-emerald-500" : "bg-gray-400"
          }`}
        ></span>
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          <h4
            className={`text-sm truncate ${
              isSelected
                ? "font-bold text-blue-900"
                : "font-medium text-gray-800"
            }`}
          >
            {label}
          </h4>
          <span className="text-[11px] text-gray-400">
            {DateUtil.formatChatTime(chat.actionTime)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p
            className={`text-xs truncate ${
              unreadCount > 0 ? "font-semibold text-gray-800" : "text-gray-500"
            }`}
          >
            {lastMessageText || t("clickToChat")}
          </p>
          <div className="flex items-center gap-0.5 shrink-0">
            {onMarkUnread && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onMarkUnread(chat);
                }}
                title="Đánh dấu chưa đọc"
                className="shrink-0 p-1 rounded-full transition-opacity cursor-pointer opacity-0 group-hover:opacity-100 text-gray-400 hover:text-amber-600 hover:bg-amber-50"
              >
                <Mail size={13} />
              </button>
            )}
            {unreadCount > 0 && (
              <span
                aria-label={`${unreadCount} ${t("unreadMessages")}`}
                className="shrink-0 min-w-5 h-5 px-1.5 rounded-full bg-indigo-600 text-white text-[11px] font-semibold flex items-center justify-center"
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
            {onTogglePin && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePin();
                }}
                title={isPinned ? t("unpinConversation") : t("pinConversation")}
                className={`shrink-0 p-1 rounded-full transition-opacity cursor-pointer ${
                  isPinned
                    ? "opacity-100 text-amber-500 hover:bg-amber-50"
                    : "opacity-0 group-hover:opacity-100 text-gray-400 hover:text-blue-600 hover:bg-gray-200/60"
                }`}
              >
                {isPinned ? <PinOff size={13} /> : <Pin size={13} />}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}