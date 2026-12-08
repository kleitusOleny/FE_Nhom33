import { useState } from "react";
import { useLanguage } from "@/i18n/LanguageContext";

type ChatFontSize = "sm" | "base" | "lg";

const FONT_SIZE_OPTIONS: { value: ChatFontSize; labelKey: "fontSmall" | "fontMedium" | "fontLarge"; px: string }[] = [
  { value: "sm", labelKey: "fontSmall", px: "13px" },
  { value: "base", labelKey: "fontMedium", px: "15px" },
  { value: "lg", labelKey: "fontLarge", px: "17px" },
];

export default function FontSizeSettings() {
  const { t } = useLanguage();
  const [fontSize, setFontSize] = useState<ChatFontSize>(() => {
    const saved = localStorage.getItem("chat_font_size");
    if (saved === "sm" || saved === "lg") return saved;
    return "base";
  });

  const handleSelectFontSize = (nextSize: ChatFontSize) => {
    setFontSize(nextSize);
    localStorage.setItem("chat_font_size", nextSize);
    const option = FONT_SIZE_OPTIONS.find((item) => item.value === nextSize);
    document.documentElement.style.setProperty(
      "--chat-font-size",
      option?.px ?? "15px"
    );
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{t("messageFontSize")}</h3>
        <div className="grid grid-cols-3 gap-2.5">
          {FONT_SIZE_OPTIONS.map((option) => (
            <button key={option.value}
              type="button"
              onClick={() => handleSelectFontSize(option.value)}
              className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-all cursor-pointer ${
                fontSize === option.value
                  ? "border-indigo-500 bg-indigo-50/70 text-indigo-700 ring-1 ring-indigo-500 dark:bg-indigo-950/40 dark:text-indigo-300"
                  : "border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              }`}>
              {t(option.labelKey)} ({option.px})
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{t("preview")}</p>
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800/60">
          <div style={{ fontSize: "var(--chat-font-size, 15px)" }}
            className="inline-block rounded-2xl bg-indigo-600 px-3.5 py-2 text-white">
            {t("sampleMessage")}
          </div>
        </div>
      </div>
    </div>
  );
}
