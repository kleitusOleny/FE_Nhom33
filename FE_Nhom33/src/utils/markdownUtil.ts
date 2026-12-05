import { convertMarkdownToHTML } from "simple-customize-markdown-converter";

export const MARKDOWN_PROSE_CLASS =
  "text-sm leading-relaxed break-words [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-bold [&_h3]:text-base [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-current [&_blockquote]:pl-2 [&_blockquote]:opacity-85";

export const hasMarkdownSyntax = (text: string): boolean =>
  /(?:\*\*.+?\*\*|\*.+?\*|\+\+.+?\+\+|^#{1,6}\s|^>\s|^-\s|^\d+\.\s|\[.+?\]\(.+?\)|\[\[(?:red|green|blue|yellow|purple|orange)\]\])/m.test(
    text
  );

const isUnorderedListLine = (line: string) => /^\s*[-*+]\s+/.test(line);
const isOrderedListLine = (line: string) => /^\s*\d+\.\s+/.test(line);

const normalizeAdjacentLists = (text: string): string => {
  const lines = text.split("\n");
  const result: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    result.push(lines[i]);
    if (i + 1 < lines.length) {
      const curU = isUnorderedListLine(lines[i]);
      const curO = isOrderedListLine(lines[i]);
      const nextU = isUnorderedListLine(lines[i + 1]);
      const nextO = isOrderedListLine(lines[i + 1]);
      if ((curU && nextO) || (curO && nextU)) {
        result.push("");
      }
    }
  }

  return result.join("\n");
};

const COLOR_NAMES = ["red", "green", "blue", "yellow", "purple", "orange"] as const;
type ColorName = (typeof COLOR_NAMES)[number];

const COLOR_VALUES: Record<ColorName, string> = {
  red: "#dc2626",
  green: "#16a34a",
  blue: "#2563eb",
  yellow: "#ca8a04",
  purple: "#9333ea",
  orange: "#ea580c",
};

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const applyColorSyntax = (text: string): string => {
  let result = text;
  COLOR_NAMES.forEach((color) => {
    const pattern = new RegExp(`\\[\\[${color}\\]\\]([\\s\\S]*?)\\[\\[\\/${color}\\]\\]`, "g");
    result = result.replace(
      pattern,
      (_match, content: string) =>
        `<span style="color:${COLOR_VALUES[color]}">${escapeHtml(content)}</span>`
    );
  });
  return result;
};

export const markdownToHtml = (text: string): string =>
  applyColorSyntax(
    convertMarkdownToHTML(normalizeAdjacentLists(text)).replace(
      /\+\+(.+?)\+\+/g,
      "<u>$1</u>"
    )
  );

const serializeChildren = (node: Node): string =>
  Array.from(node.childNodes).map(serializeNode).join("");

const wrapInline = (marker: string, content: string): string => {
  if (!content.trim()) return content;
  const leading = content.match(/^\s*/)?.[0] ?? "";
  const trailing = content.match(/\s*$/)?.[0] ?? "";
  return `${leading}${marker}${content.trim()}${marker}${trailing}`;
};

const serializeNode = (node: Node): string => {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.textContent ?? "").replace(/\u00A0/g, " ");
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return "";

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === "br") return "\n";

  const inner = serializeChildren(el);

  switch (tag) {
    case "b":
    case "strong":
      return wrapInline("**", inner);
    case "i":
    case "em":
      return wrapInline("*", inner);
    case "u":
      return wrapInline("++", inner);
    case "a": {
      const href = el.getAttribute("href")?.trim();
      return href ? `[${inner}](${href})` : inner;
    }
    case "h1":
    case "h2":
    case "h3":
    case "h4":
    case "h5":
    case "h6": {
      const level = Number(tag[1]);
      return inner.trim() ? `${"#".repeat(level)} ${inner.trim()}\n` : "";
    }
    case "blockquote": {
      const lines = inner
        .replace(/\n+$/, "")
        .split("\n")
        .map((line) => `> ${line}`);
      return `${lines.join("\n")}\n`;
    }
    case "ul": {
      const items = Array.from(el.children)
        .filter((child) => child.tagName.toLowerCase() === "li")
        .map((li) => `- ${serializeChildren(li).replace(/\n+$/, "")}`);
      return items.length ? `${items.join("\n")}\n` : "";
    }
    case "ol": {
      const items = Array.from(el.children)
        .filter((child) => child.tagName.toLowerCase() === "li")
        .map((li, idx) => `${idx + 1}. ${serializeChildren(li).replace(/\n+$/, "")}`);
      return items.length ? `${items.join("\n")}\n` : "";
    }
    case "div":
    case "p": {
      const cleaned = inner.replace(/\n$/, "");
      return `${cleaned}\n`;
    }
    default:
      return inner;
  }
};

export const htmlToMarkdown = (html: string): string => {
  if (!html) return "";
  const doc = new DOMParser().parseFromString(html, "text/html");
  return serializeChildren(doc.body)
    .replace(/\u200B/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

export const formatMessagePreview = (rawMes: string): string => {
  if (!rawMes) return "";
  let preview = rawMes;
  try {
    const parsed = JSON.parse(rawMes) as {
      type?: string;
      content?: string;
      attachment?: unknown[];
    } | null;
    if (parsed && typeof parsed === "object") {
      if (parsed.type === "sticker") return "[Sticker]";
      if (typeof parsed.content === "string" && parsed.content.trim()) {
        preview = parsed.content;
      } else if (Array.isArray(parsed.attachment) && parsed.attachment.length > 0) {
        return "[Tệp đính kèm]";
      }
    }
  } catch {

  }

  return preview
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/(\*\*|\*|\+\+)/g, "")
    .replace(/^#{1,6}\s+|^>\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
};
