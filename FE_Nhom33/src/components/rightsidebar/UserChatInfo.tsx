import { useState } from "react";
import type { ChatMessage, PinnedMessage } from "@/store/slice/chatSlice";
import { openImageViewer } from "@/utils/imageViewer";
import { useLanguage } from "@/i18n/LanguageContext";
import { QuickActions, MediaSection, FilesSection, LinksSection, PinnedSection, PrivacySection, SavedMessagesSection, ConversationToolsSection, type SharedFile, type SharedLink } from "./SharedSections.tsx";

interface UserChatInfoProps {
    name?: string;
    displayName?: string;
    avatarUrl?: string;
    bio?: string;
    media?: string[];
    files?: SharedFile[];
    links?: SharedLink[];
    pinned?: PinnedMessage[];
    isPinnedChat?: boolean;
    onTogglePinChat?: () => void;
    onUnpin?: (messageId: number) => void;
    isActive?: boolean;
    conversationKey?: string;
    messages?: ChatMessage[];
    currentUsername?: string;
    isArchived?: boolean;
    onToggleArchive?: () => void;
}

export default function UserChatInfo({
    name = "",
    displayName,
    avatarUrl,
    bio,
    media = [],
    files = [],
    links = [],
    pinned = [],
    isPinnedChat = false,
    onTogglePinChat,
    onUnpin,
    isActive = true,
    conversationKey = "",
    messages = [],
    currentUsername = "",
    isArchived = false,
    onToggleArchive,
}: UserChatInfoProps) {
    const { t } = useLanguage();
    const [openPinned, setOpenPinned] = useState(false);
    const label = displayName || name;
    return (<div className="flex-1 overflow-y-auto">
            <div className="p-6 flex flex-col items-center text-center border-b border-gray-100">
                <div className="relative mb-3">
                    {avatarUrl ? (
                        <img
                            src={avatarUrl}
                            alt={label}
                            onClick={() => openImageViewer([avatarUrl], 0)}
                            className="w-20 h-20 rounded-full object-cover border border-gray-200 shadow-md cursor-zoom-in"
                        />
                    ) : (
                        <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-white flex items-center justify-center font-bold text-2xl shadow-md">
                            {label ? label.charAt(0).toUpperCase() : "U"}
                        </div>
                    )}
                    <span className={`absolute bottom-1 right-1 w-4 h-4 border-2 border-white rounded-full ${isActive ? "bg-emerald-500" : "bg-gray-400"}`}
                    ></span>
                </div>

                <h4 className="font-semibold text-gray-900 text-lg">{label}</h4>
                {displayName && name && displayName !== name && (
                    <p className="text-xs text-gray-400">@{name}</p>
                )}
                {bio && (
                    <p className="mt-1.5 text-xs text-gray-500 max-w-[220px] break-words">{bio}</p>
                )}
                <div className="flex items-center justify-center gap-1.5 mt-1">
                <span className={`w-2 h-2 rounded-full ${isActive ? "bg-emerald-500" : "bg-gray-400"}`}></span>
                <span className={`text-xs font-medium ${isActive ? "text-emerald-600" : "text-gray-500"}`}>
                    {isActive ? t("online") : t("offline")}
                </span>
                </div>
                <QuickActions
                    isGroup={false}
                    isPinnedChat={isPinnedChat}
                    onTogglePinChat={onTogglePinChat}
                />
            </div>
            <PinnedSection
                pinned={pinned}
                isOpen={openPinned}
                onToggle={() => setOpenPinned((v) => !v)}
                onUnpin={onUnpin}
            />
            <MediaSection media={media}/>
            <SavedMessagesSection conversationKey={conversationKey} />
            <ConversationToolsSection
                conversationName={name}
                messages={messages}
                currentUsername={currentUsername}
                isArchived={isArchived}
                onToggleArchive={onToggleArchive}
            />
            <FilesSection files={files} />
            <LinksSection links={links} />
            <PrivacySection isGroup={false} />
        </div>
    );
}