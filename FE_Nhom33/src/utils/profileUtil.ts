import type { ChatMessage } from "@/store/slice/chatSlice";
import type { UserProfile } from "@/types/Message";

const PROFILES_STORAGE_KEY = "chat_profiles_v1";

export const loadCachedProfiles = (): Record<string, UserProfile> => {
    try {
        const raw = localStorage.getItem(PROFILES_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
        return {};
    }
};

export const saveCachedProfiles = (profiles: Record<string, UserProfile>) => {
    try {
        localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(profiles));
    } catch {
        // Ignore storage quota errors
    }
};

export const isProfileMessage = (rawMessage: string): boolean => {
    if (!rawMessage) return false;
    try {
        const parsed = JSON.parse(rawMessage) as { type?: string } | null;
        return parsed?.type === "profile";
    } catch {
        return false;
    }
};

/**
 * Tin nhắn hệ thống không nên hiển thị/xuất: envelope profile, trạng thái
 * avatar/presence, hoặc chuỗi rỗng. Message.tsx và exportChat.ts dùng chung.
 */
export const shouldHideMessage = (rawMessage: string): boolean => {
    if (!rawMessage || !rawMessage.trim()) return true;
    const trimmed = rawMessage.trim();
    if (isProfileMessage(trimmed)) return true;
    if (trimmed.startsWith("[avatar]") || trimmed.startsWith("[presence]")) {
        return true;
    }
    return false;
};

export const extractProfilesFromMessages = (
    messages: ChatMessage[]
): Record<string, UserProfile> => {
    const result: Record<string, UserProfile> = {};

    for (const msg of messages) {
        if (!msg.name || !msg.mes) continue;
        try {
            const parsed = JSON.parse(msg.mes) as {
                type?: string;
                profile?: UserProfile;
                senderProfile?: UserProfile;
            } | null;
            if (!parsed || typeof parsed !== "object") continue;

            if (parsed.type === "profile" && parsed.profile) {
                result[msg.name] = { ...result[msg.name], ...parsed.profile };
            } else if (parsed.senderProfile) {
                result[msg.name] = { ...result[msg.name], ...parsed.senderProfile };
            }
        } catch {
            // Plain text message
        }
    }

    return result;
};
