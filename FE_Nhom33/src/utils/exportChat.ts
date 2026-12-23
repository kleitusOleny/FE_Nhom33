import type { ChatMessage } from "@/store/slice/chatSlice";
import { shouldHideMessage } from "@/utils/profileUtil";
import { toast } from "@/utils/toast";

export type ExportFormat = "md" | "json" | "txt" | "pdf";

const STICKER_LABEL = "[Nhãn dán]";
const ATTACHMENT_LABEL = "[Tệp đính kèm]";

const escapeHtml = (text: string): string => {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

interface ParsedContent {
  text: string;
  attachments: string[];
  isSticker: boolean;
}

const parseMessage = (raw: string): ParsedContent => {
  if (!raw) return { text: "", attachments: [], isSticker: false };

  try {
    const parsed = JSON.parse(raw) as {
      type?: string;
      content?: string;
      attachment?: Array<string | { url?: string; name?: string }>;
    };

    if (parsed && typeof parsed === "object") {
      const attachments = Array.isArray(parsed.attachment)
        ? parsed.attachment
            .map((item) => (typeof item === "string" ? item : item?.url))
            .filter((url): url is string => Boolean(url))
        : [];

      return {
        text: typeof parsed.content === "string" ? parsed.content : "",
        attachments,
        isSticker: parsed.type === "sticker",
      };
    }
  } catch {
    // Tin nhắn văn bản thường
  }

  return { text: raw, attachments: [], isSticker: false };
};

const toTimeLabel = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatMessageLine = (message: ChatMessage, currentUsername: string) => {
  const { text, attachments, isSticker } = parseMessage(message.mes);
  const author = message.name === currentUsername ? "Bạn" : message.name;
  const body = isSticker ? STICKER_LABEL : text || ATTACHMENT_LABEL;
  const files = attachments.map((url) => `  - ${url}`).join("\n");
  return { author, body, files, time: toTimeLabel(message.createAt) };
};

export const buildExportContent = (
  conversationName: string,
  messages: ChatMessage[],
  format: ExportFormat,
  currentUsername: string
): string => {
  const visible = messages.filter((message) => !shouldHideMessage(message.mes));

  if (format === "json") {
    return JSON.stringify(
      {
        conversation: conversationName,
        exportedAt: new Date().toISOString(),
        totalMessages: visible.length,
        messages: visible.map((message) => {
          const { text, attachments, isSticker } = parseMessage(message.mes);
          return {
            id: message.id,
            from: message.name,
            at: message.createAt,
            type: isSticker ? "sticker" : attachments.length > 0 ? "attachment" : "chat",
            text,
            attachments,
          };
        }),
      },
      null,
      2
    );
  }

  if (format === "txt") {
    return [
      `Hội thoại: ${conversationName}`,
      `Xuất lúc: ${toTimeLabel(new Date().toISOString())}`,
      `Tổng tin nhắn: ${visible.length}`,
      "",
      ...visible.map((message) => {
        const line = formatMessageLine(message, currentUsername);
        return `[${line.time}] ${line.author}: ${line.body}${line.files ? `\n${line.files}` : ""}`;
      }),
    ].join("\n");
  }

  return [
    `# ${conversationName}`,
    "",
    `- Xuất lúc: ${toTimeLabel(new Date().toISOString())}`,
    `- Tổng tin nhắn: ${visible.length}`,
    "",
    ...visible.map((message) => {
      const line = formatMessageLine(message, currentUsername);
      return `**${line.author}** · ${line.time}\n\n${line.body}${line.files ? `\n\n${line.files}` : ""}\n`;
    }),
  ].join("\n");
};

const sanitizeFileName = (name: string) =>
  name.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, "_").slice(0, 60) || "hoi-thoai";

const toAbsoluteAttachmentUrl = (url: string): string => {
  try {
    const absolute = new URL(url, window.location.origin);
    if (absolute.protocol === "http:" || absolute.protocol === "https:") {
      return absolute.href;
    }
  } catch {
    // Keep raw if not parseable
  }
  return "";
};

const buildPdfHtml = (
  conversationName: string,
  messages: ChatMessage[],
  currentUsername: string
): string => {
  const visible = messages.filter((message) => !shouldHideMessage(message.mes));
  const participants = [...new Set(visible.map((message) => message.name))];

  const messagesHtml = visible
    .map((message, index) => {
      const line = formatMessageLine(message, currentUsername);
      const date = new Date(message.createAt);
      const dateStr = date.toLocaleDateString("vi-VN");
      const prevDate = index > 0 ? new Date(visible[index - 1].createAt).toLocaleDateString("vi-VN") : null;
      const showDate = !prevDate || dateStr !== prevDate;

      const fileLinks = line.files
        ?.split("\n")
        .map((file) => {
          const url = file.replace(/^\s*-\s*/, "").trim();
          const absUrl = toAbsoluteAttachmentUrl(url);
          return absUrl
            ? `<a href="${escapeHtml(absUrl)}" class="attachment-link" target="_blank" rel="noopener noreferrer">${escapeHtml(absUrl)}</a>`
            : `<span class="attachment-link">${escapeHtml(url)}</span>`;
        })
        .filter(Boolean)
        .join("");

      return (
        (showDate ? `<div class="date-separator">${escapeHtml(dateStr)}</div>` : "") +
        `<div class="container">
          <div class="meta-header">
            <span class="author">${escapeHtml(line.author)}</span>
            <span class="time">${escapeHtml(line.time)}</span>
          </div>
          <div class="body${line.body === STICKER_LABEL ? " sticker" : ""}">${escapeHtml(line.body)}</div>
          ${fileLinks ? `<div class="attachments">${fileLinks}</div>` : ""}
        </div>`
      );
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(conversationName)}</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; color: #111; max-width: 900px; margin: 0 auto; padding: 20px; }
h1 { font-size: 24px; margin-bottom: 8px; border-bottom: 2px solid #333; padding-bottom: 12px; }
.meta { color: #666; font-size: 14px; margin-bottom: 20px; }
.date-separator { text-align: center; color: #999; font-size: 12px; margin: 20px 0 10px; padding: 8px; background: #f5f5f5; border-radius: 4px; }
.container { margin-bottom: 16px; padding: 12px; border: 1px solid #e0e0e0; border-radius: 6px; page-break-inside: avoid; }
.meta-header { display: flex; justify-content: space-between; margin-bottom: 6px; }
.author { font-weight: 600; color: #2563eb; }
.time { color: #999; font-size: 12px; }
.body { white-space: pre-wrap; word-break: break-word; margin-bottom: 8px; }
.sticker { color: #999; font-style: italic; }
.attachments { margin-top: 8px; padding-top: 8px; border-top: 1px solid #f0f0f0; }
.attachment-link { display: block; color: #2563eb; text-decoration: none; font-size: 12px; margin: 4px 0; word-break: break-all; }
.attachment-link:hover { text-decoration: underline; }
@media print { body { padding: 0; } .container { border: none; border-bottom: 1px solid #e0e0e0; } }
</style>
</head>
<body>
<h1>${escapeHtml(conversationName)}</h1>
<div class="meta">
Xuất lúc: ${escapeHtml(toTimeLabel(new Date().toISOString()))}<br>
Tổng tin nhắn: ${visible.length}<br>
Người tham gia: ${escapeHtml(participants.join(", "))}
</div>
${messagesHtml}
</body>
</html>`;
};

/** Tạo file và kích hoạt tải xuống. */
export const exportConversation = (
  conversationName: string,
  messages: ChatMessage[],
  format: ExportFormat,
  currentUsername: string
) => {
  if (format === "pdf") {
    const html = buildPdfHtml(conversationName, messages, currentUsername);
    const printWindow = window.open("", "_blank", "width=800,height=600");
    if (!printWindow) {
      toast.error("Trình duyệt đã chặn cửa sổ in. Vui lòng cho phép popup.");
      return;
    }
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
    return;
  }

  const content = buildExportContent(conversationName, messages, format, currentUsername);
  const mimeType =
    format === "json" ? "application/json" : format === "md" ? "text/markdown" : "text/plain";
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${sanitizeFileName(conversationName)}-${new Date()
    .toISOString()
    .slice(0, 10)}.${format === "md" ? "md" : format}`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};