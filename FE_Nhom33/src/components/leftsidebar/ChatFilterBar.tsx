import {useState} from "react";
import {BsChevronDown, BsThreeDots, BsChatSquareDots} from "react-icons/bs";
import { useLanguage } from "@/i18n/LanguageContext";

export type ChatFilterTab = "priority" | "pinned" | "archived" | "unread";

export interface ChatFilterBarProps {
    onTabChange?: (tab: ChatFilterTab) => void;
    onFilterClick?: () => void;
    onMoreClick?: () => void;
    unreadCount?: number;
    showMarkAllRead?: boolean;
    onMarkAllRead?: () => void;
}

export default function ChatFilterBar({
    onTabChange,
    onFilterClick,
    onMoreClick,
    unreadCount = 0,
    showMarkAllRead = false,
    onMarkAllRead,
}: ChatFilterBarProps) {
    const { t } = useLanguage();
    const [activeTab, setActiveTab] = useState("priority");

    const handleTabClick = (tab: ChatFilterTab) => {
        setActiveTab(tab);
        if (onTabChange) onTabChange(tab);
    };

    return (
        <div
            className="w-full px-3 border-b border-gray-200 flex items-center justify-between gap-2 text-sm select-none bg-white">
            <div
                onWheel={(e) => {
                    if (e.deltaY !== 0) {
                        e.currentTarget.scrollLeft += e.deltaY;
                    }
                }}
                className="flex min-w-0 flex-1 items-center gap-3 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
                <button type="button" onClick={() => handleTabClick("priority")}
                        className={`relative shrink-0 whitespace-nowrap py-2.5 text-[13px] font-medium transition cursor-pointer border-b-2 ${
                            activeTab === "priority"
                                ? "text-blue-600 font-semibold border-blue-600"
                                : "text-gray-500 border-transparent hover:text-gray-800"
                        }`}
                >
                    {t("priority")}
                </button>

                <button type="button" onClick={() => handleTabClick("pinned")}
                        className={`relative shrink-0 whitespace-nowrap py-2.5 text-[13px] font-medium transition cursor-pointer border-b-2 ${
                            activeTab === "pinned"
                                ? "text-blue-600 font-semibold border-blue-600"
                                : "text-gray-500 border-transparent hover:text-gray-800"
                        }`}
                >
                    {t("pinned")}
                </button>

                <button type="button" onClick={() => handleTabClick("unread")}
                        className={`relative shrink-0 whitespace-nowrap py-2.5 text-[13px] font-medium transition cursor-pointer border-b-2 flex items-center gap-1 ${
                            activeTab === "unread"
                                ? "text-blue-600 font-semibold border-blue-600"
                                : "text-gray-500 border-transparent hover:text-gray-800"
                        }`}
                >
                    Chưa đọc {/* ponytail: hardcode until i18n keys land */}
                    {unreadCount > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    )}
                </button>

                <button type="button" onClick={() => handleTabClick("archived")}
                        className={`relative shrink-0 whitespace-nowrap py-2.5 text-[13px] font-medium transition cursor-pointer border-b-2 ${
                            activeTab === "archived"
                                ? "text-blue-600 font-semibold border-blue-600"
                                : "text-gray-500 border-transparent hover:text-gray-800"
                        }`}
                >
                    Lưu trữ
                </button>
            </div>

            <div className="flex shrink-0 items-center gap-1 text-gray-500">
                {showMarkAllRead && (
                    <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="flex items-center gap-1 px-1.5 py-1 rounded-md text-xs font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50 transition cursor-pointer"
                        title="Đánh dấu tất cả đã đọc"
                    >
                        <BsChatSquareDots size={14}/>
                        <span>Đọc tất cả</span>
                    </button>
                )}
                <button type="button" onClick={onFilterClick}
                    className="flex items-center gap-1 px-1.5 py-1 rounded-md text-xs font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition cursor-pointer"
                >
                    <span>{t("filter")}</span>
                    <BsChevronDown size={11} className="text-gray-500 mt-0.5"/>
                </button>

                <button type="button" onClick={onMoreClick}
                    className="p-1.5 rounded-full text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition cursor-pointer"
                    title={t("moreOptions")}>
                    <BsThreeDots size={16}/>
                </button>
            </div>
        </div>
    );
}
