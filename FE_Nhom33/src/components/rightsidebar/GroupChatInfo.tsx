import { useState } from "react";
import { BsPeople, BsChevronDown, BsChevronUp } from "react-icons/bs";
import { useLanguage } from "@/i18n/LanguageContext";
import type { ChatMessage, PinnedMessage } from "@/store/slice/chatSlice";
import {
  QuickActions,
  MediaSection,
  FilesSection,
  LinksSection,
  PinnedSection,
  PrivacySection,
  InviteLinkSection,
  SavedMessagesSection,
  ConversationToolsSection,
  type SharedFile,
  type SharedLink,
} from "./SharedSections.tsx";

export interface GroupMember {
  name: string;
  displayName?: string;
  avatarUrl?: string;
  role?: string;
  isLeader?: boolean;
}

interface GroupChatInfoProps {
  groupName?: string;
  members?: GroupMember[];
  media?: string[];
  files?: SharedFile[];
  links?: SharedLink[];
  pinned?: PinnedMessage[];
  isPinnedChat?: boolean;
  onTogglePinChat?: () => void;
  onUnpin?: (messageId: number) => void;
  isActive?: boolean;
  onLeaveGroup?: () => void;
  leaveError?: string | null;
  conversationKey?: string;
  messages?: ChatMessage[];
  currentUsername?: string;
  isArchived?: boolean;
  onToggleArchive?: () => void;
}

export default function GroupChatInfo({
  groupName = "",
  members = [],
  media = [],
  files = [],
  links = [],
  pinned = [],
  isPinnedChat = false,
  onTogglePinChat,
  onUnpin,
  isActive = true,
  onLeaveGroup,
  leaveError,
  conversationKey = "",
  messages = [],
  currentUsername = "",
  isArchived = false,
  onToggleArchive,
}: GroupChatInfoProps) {
  const { t } = useLanguage();
  const [openMembers, setOpenMembers] = useState(true);
  const [openPinned, setOpenPinned] = useState(false);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 flex flex-col items-center text-center border-b border-gray-100">
        <div className="relative mb-3">
          <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-500 text-white flex items-center justify-center font-bold text-2xl shadow-md">
            {groupName ? groupName.charAt(0).toUpperCase() : "G"}
          </div>
          <span
            className={`absolute bottom-1 right-1 w-4 h-4 border-2 border-white rounded-full ${
              isActive ? "bg-emerald-500" : "bg-gray-400"
            }`}
          ></span>
        </div>

        <h4 className="font-semibold text-gray-900 text-lg">{groupName}</h4>
        <div className="flex items-center justify-center gap-1.5 mt-1">
          <span
            className={`w-2 h-2 rounded-full ${
              isActive ? "bg-emerald-500" : "bg-gray-400"
            }`}
          ></span>
          <span
            className={`text-xs font-medium ${
              isActive ? "text-emerald-600" : "text-gray-500"
            }`}
          >
            {isActive ? t("online") : t("offline")}
          </span>
        </div>
        <QuickActions
          isGroup={true}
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

      <div className="p-4 border-b border-gray-100">
        <button
          type="button"
          onClick={() => setOpenMembers(!openMembers)}
          className="w-full flex items-center justify-between text-sm font-semibold text-gray-700 hover:text-gray-900 cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <BsPeople size={17} className="text-gray-500" />
            <span>{t("groupMembers")} ({members.length})</span>
          </div>
          {openMembers ? <BsChevronUp size={14} /> : <BsChevronDown size={14} />}
        </button>

        {openMembers &&
          (members.length === 0 ? (
            <p className="mt-3 text-xs text-gray-400 text-center">
              {t("noMembers")}
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {members.map((member, i) => (
                <div
                  key={`${member.name}-${i}`}
                  className="flex items-center justify-between text-xs py-1"
                >
                  <div className="flex items-center gap-2.5">
                    {member.avatarUrl ? (
                      <img
                        src={member.avatarUrl}
                        alt={member.displayName || member.name}
                        className="w-7 h-7 rounded-full object-cover border border-gray-200"
                      />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-[11px]">
                        {(member.displayName || member.name).charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span className="text-gray-800 font-medium truncate max-w-[130px]">
                      {member.displayName || member.name}
                    </span>
                  </div>
                  {member.role && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full ${
                        member.isLeader
                          ? "bg-amber-100 text-amber-700 font-semibold"
                          : "text-gray-400"
                      }`}
                    >
                      {member.role}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ))}
      </div>

      <MediaSection media={media} />
      <InviteLinkSection roomName={groupName} />
      <SavedMessagesSection conversationKey={conversationKey} />
      <ConversationToolsSection
        conversationName={groupName}
        messages={messages}
        currentUsername={currentUsername}
        isArchived={isArchived}
        onToggleArchive={onToggleArchive}
      />
      <FilesSection files={files} />
      <LinksSection links={links} />
      <PrivacySection
        isGroup={true}
        onLeaveGroup={onLeaveGroup}
        leaveError={leaveError}
      />
    </div>
  );
}
