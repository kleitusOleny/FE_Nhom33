export type MessagePayloadType = "chat" | "sticker" | "attachment" | "profile";

export interface UserProfile {
    avatar?: string;
    displayName?: string;
    bio?: string;
}

export type AttachmentKind = "image" | "video" | "file";

export interface MessageAttachment {
    url: string;
    name?: string;
    kind?: AttachmentKind;
}
export type AttachmentValue = string | MessageAttachment;

export interface ReplyReference {
    id: number;
    name: string;
    preview: string;
}

export interface MessageContent {
    type: MessagePayloadType;
    content: string;
    attachment: AttachmentValue[];
    profile?: UserProfile;
    senderProfile?: UserProfile;
    replyTo?: ReplyReference;
}
