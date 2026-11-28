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
