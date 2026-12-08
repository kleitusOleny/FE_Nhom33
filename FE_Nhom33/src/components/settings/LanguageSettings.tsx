import { Check } from "lucide-react";
import { useLanguage, type Language } from "@/i18n/LanguageContext";
import { toast } from "@/utils/toast";

export default function LanguageSettings() {
  const { language, setLanguage, t } = useLanguage();

  const options: { value: Language; badge: string; label: string; desc: string }[] = [
    {
      value: "vi",
      badge: "VI",
      label: t("vietnamese"),
      desc: t("vietnameseDesc"),
    },
    {
      value: "en",
      badge: "EN",
      label: t("english"),
      desc: t("englishDesc"),
    },
  ];

  const handleSelect = (next: Language) => {
    if (next === language) return;
    setLanguage(next);
    toast.success(
      next === "vi" ? "Đã chuyển sang Tiếng Việt" : "Switched to English"
    );
  };

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          {t("languageTitle")}
        </h3>
        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
          {t("languageDesc")}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {options.map((opt) => {
          const isActive = language === opt.value;
          return (
            <button type="button"
              key={opt.value}
              onClick={() => handleSelect(opt.value)}
              className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-all cursor-pointer ${isActive
                  ? "border-indigo-500 bg-indigo-50/70 text-indigo-700 ring-1 ring-indigo-500 dark:bg-indigo-950/40 dark:text-indigo-300"
                  : "border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
              }`}>
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold ${isActive
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                      }`}>
                  {opt.badge}
                </span>
                <div>
                  <p className="text-sm font-medium">{opt.label}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{opt.desc}</p>
                </div>
              </div>
              {isActive && <Check size={16} className="shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
