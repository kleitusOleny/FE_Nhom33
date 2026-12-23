const synthesis =
  typeof window !== "undefined" && "speechSynthesis" in window
    ? window.speechSynthesis
    : null;

let activeUtterance: SpeechSynthesisUtterance | null = null;
let finishActive: (() => void) | null = null;
let selectedVoice: SpeechSynthesisVoice | null = null;

function loadVoices(): void {
  const voices = synthesis?.getVoices() ?? [];
  selectedVoice =
    voices.find((voice) => voice.lang === "vi-VN") ??
    voices.find((voice) => voice.lang.startsWith("vi")) ??
    null;
}

synthesis?.addEventListener("voiceschanged", loadVoices);
loadVoices();

export function stripMarkupForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\+\+([^+]+)\+\+/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export function speak(text: string, onEnd?: () => void): boolean {
  if (!synthesis) return false;

  stop();
  const cleanText = stripMarkupForSpeech(text);
  if (!cleanText) return false;

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = "vi-VN";
  if (selectedVoice) utterance.voice = selectedVoice;

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    if (activeUtterance === utterance) {
      activeUtterance = null;
      finishActive = null;
    }
    onEnd?.();
  };

  activeUtterance = utterance;
  finishActive = finish;
  utterance.onend = finish;
  utterance.onerror = finish;
  synthesis.speak(utterance);
  return true;
}

export function stop(): void {
  if (!synthesis) return;
  const finish = finishActive;
  activeUtterance = null;
  finishActive = null;
  synthesis.cancel();
  finish?.();
}

export function isSpeaking(): boolean {
  return Boolean(synthesis && activeUtterance && (synthesis.speaking || synthesis.pending));
}

// ponytail: hardcode until i18n keys land
export const SPEECH_LABELS = {
  speak: "Đọc tin nhắn",
  stop: "Dừng đọc",
  unavailable: "Trình duyệt không hỗ trợ đọc tin nhắn",
} as const;
