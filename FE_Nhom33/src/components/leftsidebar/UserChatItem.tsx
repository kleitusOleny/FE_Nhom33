import type { ChatTarget } from "@/store/slice/chatSlice";
import { DateUtil } from "@/utils/DateUtil";

interface UserChatItemProps {
  chat: ChatTarget;
  isSelected: boolean;
  isOnline?: boolean;
  tag?: string;
  onSetTag?: (chat: ChatTarget, tag: string) => void;
  onSelect: (chat: ChatTarget) => void;
}

export default function UserChatItem({
  chat,
  isSelected,
  isOnline = false,
  tag,
  onSetTag,
  onSelect,
}: UserChatItemProps) {
  return (
    <div
      onClick={() => onSelect(chat)}
      className={`p-3.5 flex items-center gap-3 cursor-pointer transition ${
        isSelected
          ? "bg-blue-50/80 border-l-4 border-blue-600"
          : "hover:bg-gray-50"
      }`}
    >
      <div className="relative shrink-0">
        <div className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm text-white shadow-xs bg-gradient-to-tr from-blue-600 to-cyan-500">
          {chat.name.charAt(0).toUpperCase()}
        </div>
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
            {chat.name}
          </h4>
          <span className="mr-1 text-[11px] text-gray-400">
            {DateUtil.formatChatTime(chat.actionTime)}
          </span>
          <select
            aria-label="Gắn nhãn cuộc trò chuyện"
            value={tag ?? ""}
            onClick={(event) => event.stopPropagation()}
            onChange={(event) => onSetTag?.(chat, event.target.value)}
            className="max-w-[86px] rounded border border-gray-200 bg-white px-1 py-0.5 text-[10px] text-gray-600 outline-none"
          >
            <option value="">—</option>
            <option value="Công việc">Công việc</option>
            <option value="Bạn bè">Bạn bè</option>
            <option value="Gia đình">Gia đình</option>
            <option value="Quan trọng">Quan trọng</option>
          </select>
        </div>
        <p className="text-xs text-gray-500 truncate">
          {tag ? `Nhãn: ${tag}` : "Nhấn để trò chuyện..."}
        </p>
      </div>
    </div>
  );
}
