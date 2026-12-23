import {useEffect, useMemo, useRef, useState} from "react";
import {useDispatch, useSelector} from "react-redux";
import UserChatInfo from "./rightsidebar/UserChatInfo.tsx";
import GroupChatInfo from "./rightsidebar/GroupChatInfo.tsx";
import type {SharedFile, SharedLink} from "./rightsidebar/SharedSections.tsx";
import {WebsocketInstance} from "@/socket/WebsocketInstance";
import {WebSocketEvent} from "@/socket/types/WebSoketMessage";
import {chatSocketService} from "@/services/chatSocketService";
import {extractFirstUrl} from "@/services/linkPreviewService";
import {getAttachmentKind, getFileNameFromUrl} from "@/services/storageService";
import {removeChatTarget, togglePinChat, unpinMessage, type ChatMessage} from "@/store/slice/chatSlice";
import { toggleArchived } from "@/store/slice/archiveSlice";
import type {AppDispatch, RootState} from "@/store/store";
import {DateUtil} from "@/utils/DateUtil";
import {isProfileMessage} from "@/utils/profileUtil";
import {useLanguage} from "@/i18n/LanguageContext";

interface ParsedAttachment {
    url: string;
    name?: string;
    kind?: "image" | "video" | "file";
}

function extractSharedFromMessages(messages: ChatMessage[]) {
    const media: string[] = [];
    const files: SharedFile[] = [];
    const links: SharedLink[] = [];

    messages.forEach((msg) => {
        if (!msg.mes || isProfileMessage(msg.mes)) return;
        const dateLabel = DateUtil.formatChatTime(msg.createAt);
        let textContent = msg.mes;
        let isSticker = false;

        try {
            const parsed = JSON.parse(msg.mes) as {
                type?: string;
                content?: string;
                attachment?: Array<string | ParsedAttachment>;
            };
            isSticker = parsed?.type === "sticker";
            textContent = typeof parsed?.content === "string" ? parsed.content : "";

            if (parsed?.type === "attachment" && Array.isArray(parsed.attachment)) {
                parsed.attachment.forEach((item) => {
                    const url = typeof item === "string" ? item : item?.url;
                    if (!url) return;

                    const kind = typeof item === "object" && item?.kind ? item.kind : getAttachmentKind(url);

                    if (kind === "image" || kind === "video") {
                        media.push(url);
                    } else {
                        const name = (typeof item === "object" && item?.name) || getFileNameFromUrl(url);
                        files.push({name, url, date: dateLabel});
                    }
                });
            }
        } catch {
            // Plain text message
        }

        if (!isSticker && textContent) {
            const url = extractFirstUrl(textContent);
            if (url) {
                links.push({url, date: dateLabel});
            }
        }
    });

    return {media: media.reverse(), files: files.reverse(), links: links.reverse()};
}

export default function RightSideBar() {
    const {t} = useLanguage();
    const dispatch = useDispatch<AppDispatch>();
    const {currentTarget, roomHistory, peopleHistory, onlineUsers, profiles, pinnedMessages, pinnedChats} = useSelector((state: RootState) => state.chat);
    const archivedKeys = useSelector((state: RootState) => state.archive.archived);
    const currentUsername = (localStorage.getItem("username") || "").trim();

    const [leaveError, setLeaveError] = useState<string | null>(null);
    const pendingLeaveRoomRef = useRef("");

    useEffect(() => {
        const ws = WebsocketInstance.getInstance();

        const unsubOutRoom = ws.subscribe(WebSocketEvent.OUT_ROOM, (res) => {
            const roomName = pendingLeaveRoomRef.current;
            pendingLeaveRoomRef.current = "";
            if (res.status === "success") {
                if (roomName) {
                    setLeaveError(null);
                    dispatch(removeChatTarget({name: roomName, type: 1}));
                }
            } else {
                setLeaveError(res.mes || "Không thể rời khỏi nhóm");
            }
        });

        return () => {
            unsubOutRoom();
        };
    }, [dispatch]);

    const isGroup = currentTarget?.type === 1;
    const roomInfo = currentTarget && isGroup ? roomHistory[currentTarget.name] : undefined;

    const conversationMessages = useMemo(() => {
        if (!currentTarget) return [];
        return isGroup ? roomHistory[currentTarget.name]?.messages ?? [] : peopleHistory[currentTarget.name] ?? [];
    }, [currentTarget, isGroup, peopleHistory, roomHistory]);

    const {media, files, links} = useMemo(() => extractSharedFromMessages(conversationMessages), [conversationMessages]);

    if (!currentTarget) {
        return (<aside
                className="w-80 h-full flex flex-col bg-white text-gray-800 select-none overflow-hidden border-l border-gray-200 items-center justify-center p-6 text-center text-xs text-gray-400">
                {t("selectConversation")}
            </aside>);
    }

    const groupMembers = roomInfo?.members.map((m) => ({
        name: m.name,
        displayName: profiles[m.name]?.displayName,
        avatarUrl: profiles[m.name]?.avatar,
        role: roomInfo.own === m.name ? t("leader") : t("member"),
        isLeader: roomInfo.own === m.name,
    })) ?? [];

    const targetProfile = !isGroup ? profiles[currentTarget.name] : undefined;
    const convKey = `${currentTarget.type}-${currentTarget.name}`;
    const pinned = pinnedMessages[convKey] ?? [];
    const isPinnedChat = pinnedChats.includes(convKey);
    const handleTogglePinChat = () => {
        dispatch(togglePinChat({name: currentTarget.name, type: currentTarget.type}));
    };
    const handleUnpin = (messageId: number) => {
        dispatch(unpinMessage({key: convKey, messageId}));
    };

    const isActive = isGroup ? true : (onlineUsers[currentTarget.name] ?? false);

    const isArchived = archivedKeys.includes(convKey);
    const handleToggleArchive = () => {
        dispatch(toggleArchived(convKey));
    };

    const handleLeaveGroup = () => {
        setLeaveError(null);
        pendingLeaveRoomRef.current = currentTarget.name;
        chatSocketService.leaveRoom(currentTarget.name);
    };

    return (<aside
            className="w-80 h-full flex flex-col bg-white text-gray-800 select-none overflow-hidden border-l border-gray-200">
            <div className="h-16 px-4 border-b border-gray-200 flex items-center justify-between shrink-0 bg-white">
                <h3 className="font-bold text-gray-800 text-base">{t("conversationInfo")}</h3>
            </div>

            {isGroup ? (<GroupChatInfo
                    groupName={currentTarget.name}
                    members={groupMembers}
                    media={media}
                    files={files}
                    links={links}
                    pinned={pinned}
                    isPinnedChat={isPinnedChat}
                    onTogglePinChat={handleTogglePinChat}
                    onUnpin={handleUnpin}
                    isActive={isActive}
                    onLeaveGroup={handleLeaveGroup}
                    leaveError={leaveError}
                    conversationKey={convKey}
                    messages={conversationMessages}
                    currentUsername={currentUsername}
                    isArchived={isArchived}
                    onToggleArchive={handleToggleArchive}
                />) : (<UserChatInfo
                    name={currentTarget.name}
                    displayName={targetProfile?.displayName}
                    avatarUrl={targetProfile?.avatar}
                    bio={targetProfile?.bio}
                    media={media}
                    files={files}
                    links={links}
                    pinned={pinned}
                    isPinnedChat={isPinnedChat}
                    onTogglePinChat={handleTogglePinChat}
                    onUnpin={handleUnpin}
                    isActive={isActive}
                    conversationKey={convKey}
                    messages={conversationMessages}
                    currentUsername={currentUsername}
                    isArchived={isArchived}
                    onToggleArchive={handleToggleArchive}
                />)}
        </aside>);
}