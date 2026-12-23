import { useState } from "react";
import { EyeOff, MoonStar, ShieldCheck, WifiOff } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import {
  getQuietHours,
  setQuietHours,
  shouldShowContent,
  setHideNotificationContent,
} from "@/utils/desktopNotification";
import { isDataSaver, setDataSaver } from "@/utils/chatAppearance";

export default function PrivacySettings() {
  const { t } = useLanguage();
  const [quiet, setQuiet] = useState(() => getQuietHours());
  const [hideContent, setHideContent] = useState(() => !shouldShowContent());
  const [dataSaver, setDataSaverState] = useState(() => isDataSaver());

  const quietEnabled = Boolean(quiet.from && quiet.to);

  const toggleQuiet = (enabled: boolean) => {
    if (enabled) {
      const next = { from: quiet.from || "22:00", to: quiet.to || "07:00" };
      setQuiet(next);
      setQuietHours(next.from, next.to);
    } else {
      setQuiet({ from: "", to: "" });
      setQuietHours("", "");
    }
  };

  const changeQuietTime = (field: "from" | "to", value: string) => {
    const next = { ...quiet, [field]: value };
    setQuiet(next);
    if (next.from && next.to) setQuietHours(next.from, next.to);
  };

  const changeHideContent = (hide: boolean) => {
    setHideContent(hide);
    setHideNotificationContent(hide);
  };

  const changeDataSaver = (enabled: boolean) => {
    setDataSaverState(enabled);
    setDataSaver(enabled);
  };

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
          <ShieldCheck size={16} /> {t("privacy")}
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400">{t("privacyDesc")}</p>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h4 className="flex items-center gap-2 text-sm font-medium text-gray-800 dark:text-gray-200">
              <MoonStar size={15} className="text-gray-400" /> {t("quietHours")}
            </h4>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{t("quietHoursDesc")}</p>
          </div>
          <input
            type="checkbox"
            checked={quietEnabled}
            onChange={(event) => toggleQuiet(event.target.checked)}
            aria-label={t("quietHours")}
            className="h-4 w-4 accent-indigo-600"
          />
        </div>
        <div className="flex items-center gap-3">
          <label className="flex flex-1 flex-col gap-1 text-xs text-gray-600 dark:text-gray-300">
            {t("quietFrom")}
            <input
              type="time"
              value={quiet.from}
              disabled={!quietEnabled}
              onChange={(event) => changeQuietTime("from", event.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-indigo-400 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 text-xs text-gray-600 dark:text-gray-300">
            {t("quietTo")}
            <input
              type="time"
              value={quiet.to}
              disabled={!quietEnabled}
              onChange={(event) => changeQuietTime("to", event.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-indigo-400 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800"
            />
          </label>
        </div>
      </section>

      <section className="space-y-2">
        <label className="flex cursor-pointer items-start justify-between gap-4">
          <span>
            <span className="flex items-center gap-2 text-sm font-medium text-gray-800 dark:text-gray-200">
              <EyeOff size={15} className="text-gray-400" /> {t("hideNotificationContent")}
            </span>
            <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">
              {t("hideNotificationContentDesc")}
            </span>
          </span>
          <input
            type="checkbox"
            checked={hideContent}
            onChange={(event) => changeHideContent(event.target.checked)}
            className="mt-0.5 h-4 w-4 accent-indigo-600"
          />
        </label>
      </section>

      <section className="space-y-2">
        <label className="flex cursor-pointer items-start justify-between gap-4">
          <span>
            <span className="flex items-center gap-2 text-sm font-medium text-gray-800 dark:text-gray-200">
              <WifiOff size={15} className="text-gray-400" /> {t("dataSaver")}
            </span>
            <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">
              {t("dataSaverDesc")}
            </span>
          </span>
          <input
            type="checkbox"
            checked={dataSaver}
            onChange={(event) => changeDataSaver(event.target.checked)}
            className="mt-0.5 h-4 w-4 accent-indigo-600"
          />
        </label>
      </section>
    </div>
  );
}
