// Chuyển mọi codepoint >= U+10000 (ký tự 4 byte UTF-8, vd emoji) thành cặp
// surrogate viết dạng escape `\uHHHH\uHHHH` (ký tự ASCII, sống sót qua JSON
// round-trip). Backend hiện close socket 1002 khi frame chứa astral UTF-8 thô.
export const escapeAstral = (input: string): string =>
  input.replace(/[\u{10000}-\u{10FFFF}]/gu, (ch) => {
    const cp = ch.codePointAt(0)!;
    const hi = 0xd800 + ((cp - 0x10000) >> 10);
    const lo = 0xdc00 + ((cp - 0x10000) & 0x3ff);
    const hex = (n: number) => n.toString(16).toUpperCase().padStart(4, "0");
    return `\\u${hex(hi)}\\u${hex(lo)}`;
  });
