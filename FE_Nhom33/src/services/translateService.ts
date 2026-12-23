// v2: source lang now part of key; old keys poisoned by hardcoded vi->en are ignored.
const CACHE_KEY_PREFIX = "msg_translate_v2_";
const MEMORY_CACHE = new Map<string, string>();

// MyMemory has no `auto` source pair, so detection happens client-side.
const VI_DIACRITICS =
  /[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i;

function detectLang(text: string): "vi" | "en" {
  return VI_DIACRITICS.test(text) ? "vi" : "en";
}

function buildCacheKey(messageId: number, sourceLang: string, targetLang: string): string {
  return `${CACHE_KEY_PREFIX}${messageId}_${sourceLang}-${targetLang}`;
}

function isUselessTranslation(translated: string, input: string, targetLang: string): boolean {
  const out = translated.trim();
  if (!out || out === input.trim() || out.length > 2000) return true;
  if (/MYMEMORY WARNING/i.test(out)) return true;
  // Short ASCII input answered with unrelated pure-ASCII = garbage memory match
  // (e.g. "test" -> "Add Property" when the pair direction is wrong).
  if (targetLang === "vi" && !VI_DIACRITICS.test(out) && !/[^\x20-\x7e]/.test(out)) {
    return true;
  }
  return false;
}

function getFromMemory(key: string): string | null {
  return MEMORY_CACHE.get(key) ?? null;
}

function setInMemory(key: string, value: string): void {
  MEMORY_CACHE.set(key, value);
}

function getFromStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function setInStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
  }
}

export interface TranslateOptions {
  sourceLang?: string;
  targetLang?: string;
}

export async function translateText(
  text: string,
  messageId: number,
  options: TranslateOptions = {}
): Promise<string | null> {
  const sourceLang = options.sourceLang ?? detectLang(text);
  const targetLang = options.targetLang ?? (sourceLang === "vi" ? "en" : "vi");
  const cacheKey = buildCacheKey(messageId, sourceLang, targetLang);

  const cached = getFromMemory(cacheKey) ?? getFromStorage(cacheKey);
  if (cached) return cached;

  const langPair = `${sourceLang}|${targetLang}`;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langPair}`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const translated = data?.responseData?.translatedText ?? "";
    if (translated && !isUselessTranslation(translated, text, targetLang)) {
      setInMemory(cacheKey, translated);
      setInStorage(cacheKey, translated);
      return translated;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearTranslateCache(messageId?: number): void {
  if (messageId !== undefined) {
    const keysToDelete: string[] = [];
    MEMORY_CACHE.forEach((_, key) => {
      if (key.includes(`_${messageId}_`)) keysToDelete.push(key);
    });
    keysToDelete.forEach((k) => MEMORY_CACHE.delete(k));
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith(CACHE_KEY_PREFIX) && k.includes(`_${messageId}_`)) {
          localStorage.removeItem(k);
        }
      });
    } catch {
    }
  } else {
    MEMORY_CACHE.clear();
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith(CACHE_KEY_PREFIX)) localStorage.removeItem(k);
      });
    } catch {
    }
  }
}

// ponytail: hardcode until i18n keys land
export const TRANSLATE_LABELS = {
  translate: "Dịch",
  hide: "Ẩn bản dịch",
  translating: "Đang dịch...",
  failed: "Dịch thất bại",
} as const;