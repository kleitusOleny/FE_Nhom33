const KEY = "chat_reactions_v1";
export const REACTION_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🎉"] as const;

type ReactionMap = Record<string, string[]>;

const load = (): ReactionMap => {
    try {
        const parsed = JSON.parse(localStorage.getItem(KEY) ?? "{}");
        if (!parsed || typeof parsed !== "object") return {};
        return parsed as ReactionMap;
    } catch {
        return {};
    }
};

const save = (value: ReactionMap) => {
    try {
        localStorage.setItem(KEY, JSON.stringify(value));
    } catch {
    }
};

export const getReactions = (messageId: number): string[] => {
    if (!Number.isFinite(messageId) || messageId <= 0) return [];
    const all = load();
    const list = all[String(messageId)];
    return Array.isArray(list) ? list.filter((item) => typeof item === "string") : [];
};

export const toggleReaction = (messageId: number, emoji: string): string[] => {
    if (!Number.isFinite(messageId) || messageId <= 0) return [];
    const all = load();
    const key = String(messageId);
    const current = Array.isArray(all[key]) ? all[key] : [];
    const next = current.includes(emoji)
        ? current.filter((item) => item !== emoji)
        : [...current, emoji];

    if (next.length > 0) {
        all[key] = next;
    } else {
        delete all[key];
    }

    save(all);
    return next;
};
