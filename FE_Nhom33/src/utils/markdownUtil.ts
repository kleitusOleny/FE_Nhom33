import { convertMarkdownToHTML } from "simple-customize-markdown-converter";

export const MARKDOWN_PROSE_CLASS =
  "text-sm leading-relaxed break-words [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-bold [&_h3]:text-base [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:underline [&_blockquote]:border-l-2! [&_blockquote]:border-current! [&_blockquote]:pl-2! [&_blockquote]:text-inherit! [&_blockquote]:opacity-90 [&_pre]:relative [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:p-3 [&_pre]:bg-gray-100 [&_pre]:text-gray-800 dark:[&_pre]:bg-gray-800 dark:[&_pre]:text-gray-100 [&_pre]:text-sm [&_pre]:leading-relaxed [&_code]:font-mono [&_code]:text-inherit [&_pre_code]:text-gray-800 dark:[&_pre_code]:text-gray-100";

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

const HL_TOKEN_PATTERNS: Record<string, Array<[RegExp, string]>> = {
  js: [
    [/\b(const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|class|extends|import|export|from|as|await|async|try|catch|finally|throw|new|this|super|typeof|instanceof|delete|void|yield|default|debugger)\b/g, "hljs-keyword"],
    [/\b(null|undefined|true|false|NaN|Infinity)\b/g, "hljs-literal"],
    [/\b(console|document|window|Promise|Object|Array|String|Number|Boolean|Map|Set|JSON|Math|Date|RegExp|Error|fetch|localStorage|sessionStorage)\b/g, "hljs-builtin"],
    [/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)/g, "hljs-string"],
    [/(\/\/.*|\/\*[\s\S]*?\*\/)/g, "hljs-comment"],
    [/\b\d+(\.\d+)?(e[+-]?\d+)?\b/gi, "hljs-number"],
    [/([{}()[\]\],;.])/g, "hljs-punctuation"],
    [/([+\-*/%=<>!&|^~?:])/g, "hljs-operator"],
  ],
  ts: [
    [/\b(const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|class|extends|implements|interface|type|import|export|from|as|await|async|try|catch|finally|throw|new|this|super|typeof|instanceof|delete|void|yield|default|debugger|public|private|protected|readonly|abstract|static|declare|namespace|module|enum|keyof|typeof|infer|never|unknown|any|void)\b/g, "hljs-keyword"],
    [/\b(null|undefined|true|false|NaN|Infinity)\b/g, "hljs-literal"],
    [/\b(console|document|window|Promise|Object|Array|String|Number|Boolean|Map|Set|JSON|Math|Date|RegExp|Error|fetch|localStorage|sessionStorage)\b/g, "hljs-builtin"],
    [/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)/g, "hljs-string"],
    [/(\/\/.*|\/\*[\s\S]*?\*\/)/g, "hljs-comment"],
    [/\b\d+(\.\d+)?(e[+-]?\d+)?\b/gi, "hljs-number"],
    [/([{}()[\]\],;.])/g, "hljs-punctuation"],
    [/([+\-*/%=<>!&|^~?:])/g, "hljs-operator"],
  ],
  json: [
    [/("(?:[^"\\]|\\.)*")\s*:/g, "hljs-attr"],
    [/("(?:[^"\\]|\\.)*")/g, "hljs-string"],
    [/\b(true|false|null)\b/g, "hljs-literal"],
    [/\b\d+(\.\d+)?(e[+-]?\d+)?\b/gi, "hljs-number"],
    [/([{}[\],:])/g, "hljs-punctuation"],
  ],
  python: [
    [/\b(def|class|import|from|as|if|elif|else|for|while|try|except|finally|raise|with|return|yield|lambda|pass|break|continue|global|nonlocal|assert|del|and|or|not|in|is|async|await|match|case)\b/g, "hljs-keyword"],
    [/\b(None|True|False|Ellipsis|NotImplemented)\b/g, "hljs-literal"],
    [/\b(print|len|range|enumerate|zip|map|filter|sum|max|min|abs|round|open|input|int|str|float|list|dict|set|tuple|type|isinstance|hasattr|getattr|setattr|delattr)\b/g, "hljs-builtin"],
    [/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|"""(?:[^"\\]|\\.)*"""|'''(?:[^'\\]|\\.)*''')/g, "hljs-string"],
    [/(#.*)/g, "hljs-comment"],
    [/\b\d+(\.\d+)?(e[+-]?\d+)?\b/gi, "hljs-number"],
    [/([{}()[\]\],;.])/g, "hljs-punctuation"],
    [/([+\-*/%=<>!&|^~?:])/g, "hljs-operator"],
    [/(@\w+)/g, "hljs-decorator"],
  ],
  sql: [
    [/\b(SELECT|FROM|WHERE|JOIN|INNER|LEFT|RIGHT|FULL|OUTER|ON|GROUP|BY|ORDER|HAVING|LIMIT|OFFSET|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|INDEX|VIEW|DROP|ALTER|ADD|COLUMN|PRIMARY|KEY|FOREIGN|REFERENCES|UNIQUE|NOT|NULL|DEFAULT|AUTO_INCREMENT|CONSTRAINT|CHECK|DISTINCT|AS|AND|OR|IN|NOT|BETWEEN|LIKE|IS|EXISTS|CASE|WHEN|THEN|ELSE|END|UNION|ALL|INTERSECT|EXCEPT)\b/gi, "hljs-keyword"],
    [/\b(TRUE|FALSE|NULL)\b/gi, "hljs-literal"],
    [/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g, "hljs-string"],
    [/(--.*|#.*|\/\*[\s\S]*?\*\/)/g, "hljs-comment"],
    [/\b\d+(\.\d+)?\b/g, "hljs-number"],
    [/([(),;.])/g, "hljs-punctuation"],
    [/([+\-*/=<>!])/g, "hljs-operator"],
  ],
};

const HL_CLASS_TO_TAILWIND: Record<string, string> = {
  "hljs-keyword": "text-purple-700 font-medium",
  "hljs-literal": "text-blue-700",
  "hljs-builtin": "text-teal-700",
  "hljs-string": "text-green-700",
  "hljs-comment": "text-gray-500 italic",
  "hljs-number": "text-orange-700",
  "hljs-punctuation": "text-gray-600",
  "hljs-operator": "text-purple-600",
  "hljs-attr": "text-red-700",
  "hljs-decorator": "text-pink-700",
  "hljs-tag": "text-purple-700",
  "hljs-attr-name": "text-red-700",
  "hljs-attr-value": "text-green-700",
};

const LANG_ALIASES: Record<string, string> = {
  javascript: "js",
  typescript: "ts",
  jsx: "js",
  tsx: "ts",
  py: "python",
  sql: "sql",
  json: "json",
};

function highlightCode(code: string, lang: string): string {
  const normalizedLang = LANG_ALIASES[lang.toLowerCase()] || lang.toLowerCase();
  const patterns = HL_TOKEN_PATTERNS[normalizedLang] || HL_TOKEN_PATTERNS.js;

  const matches: Array<{ start: number; end: number; className: string }> = [];

  for (const [regex, className] of patterns) {
    let match;
    const localRegex = new RegExp(regex.source, regex.flags.includes("g") ? regex.flags : regex.flags + "g");
    while ((match = localRegex.exec(code)) !== null) {
      matches.push({ start: match.index, end: match.index + match[0].length, className });
    }
  }

  matches.sort((a, b) => a.start - b.start || b.end - a.end);

  const filtered: typeof matches = [];
  for (const m of matches) {
    const overlap = filtered.some((f) => m.start < f.end && m.end > f.start);
    if (!overlap) filtered.push(m);
  }
  filtered.sort((a, b) => a.start - b.start);

  let result = "";
  let lastIdx = 0;
  for (const m of filtered) {
    if (m.start > lastIdx) result += escapeHtml(code.slice(lastIdx, m.start));
    const twClass = HL_CLASS_TO_TAILWIND[m.className] || "";
    result += `<span class="${twClass}">${escapeHtml(code.slice(m.start, m.end))}</span>`;
    lastIdx = m.end;
  }
  if (lastIdx < code.length) result += escapeHtml(code.slice(lastIdx));
  return result || escapeHtml(code);
}

const FENCE_RE = /^```(\w*)\r?\n([\s\S]*?)\r?\n```/gm;

function normalizeSingleLineCodeBlocks(text: string): string {
  return text.replace(/```([^\n`]+)```/g, (_match, inner: string) => `\`\`\`\n${inner.trim()}\n\`\`\``);
}

function processCodeBlocks(html: string, rawText: string): string {
  const codeBlocks: Array<{ lang: string; code: string }> = [];
  let match: RegExpExecArray | null;
  FENCE_RE.lastIndex = 0;
  while ((match = FENCE_RE.exec(rawText)) !== null) {
    codeBlocks.push({ lang: match[1] || "", code: match[2] });
  }

  let blockIdx = 0;
  return html.replace(/<pre><code class="lang-(\w*)">([\s\S]*?)<\/code><\/pre>/g, (_match, _lang, _code) => {
    const block = codeBlocks[blockIdx++];
    if (!block) return _match;
    const { lang, code } = block;
    const highlighted = highlightCode(code, lang);
    const copyId = `copy-${Math.random().toString(36).slice(2, 10)}`;
    const escapedForCopy = code
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return `<div class="relative group" data-code-block>
      <button
        type="button"
        class="copy-code-btn absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded text-xs text-gray-500 hover:text-gray-700 hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        data-copy-id="${copyId}"
        data-code="${escapedForCopy}"
        title="Sao chép mã"
        aria-label="Sao chép mã"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
      </button>
      <pre><code class="lang-${lang}">${highlighted}</code></pre>
    </div>`;
  });
}

function extractAndProtectColorTags(text: string): {
  protected: string;
  matches: Array<{ token: string; color: ColorName; content: string }>;
} {
  const matches: Array<{ token: string; color: ColorName; content: string }> = [];
  let protectedText = text;
  let counter = 0;
  for (const color of COLOR_NAMES) {
    const pattern = new RegExp(`\\[\\[${color}\\]\\]([\\s\\S]*?)\\[\\[\\/${color}\\]\\]`, "g");
    protectedText = protectedText.replace(pattern, (_match, content: string) => {
      const token = `\uE000${counter++}\uE001`;
      matches.push({ token, color, content });
      return token;
    });
  }
  return { protected: protectedText, matches };
}

export const markdownToHtml = (text: string): string => {
  const withNormalizedFences = normalizeSingleLineCodeBlocks(text);
  const normalized = normalizeAdjacentLists(withNormalizedFences);
  const { protected: protectedNormalized, matches } = extractAndProtectColorTags(normalized);
  let html = convertMarkdownToHTML(protectedNormalized).replace(/\+\+(.+?)\+\+/g, "<u>$1</u>");
  for (const m of matches) {
    const span = `<span style="color:${COLOR_VALUES[m.color]}">${escapeHtml(m.content)}</span>`;
    html = html.replace(m.token, span);
  }
  return processCodeBlocks(html, withNormalizedFences);
};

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
    case "code": {
      if (el.parentElement?.tagName.toLowerCase() === "pre") {
        const langClass = el.className.match(/lang-(\w+)/);
        const lang = langClass ? langClass[1] : "";
        return `\`\`\`${lang}\n${inner}\n\`\`\`\n`;
      }
      return `\`${inner}\``;
    }
    default:
      return inner;
  }
};

export const htmlToMarkdown = (html: string): string => {
  if (!html) return "";
  const doc = new DOMParser().parseFromString(html, "text/html");
  const copyBtns = doc.querySelectorAll(".copy-code-btn");
  copyBtns.forEach((btn) => btn.remove());
  const codeWrappers = doc.querySelectorAll("[data-code-block]");
  codeWrappers.forEach((wrapper) => {
    const pre = wrapper.querySelector("pre");
    if (pre) wrapper.replaceWith(pre);
  });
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