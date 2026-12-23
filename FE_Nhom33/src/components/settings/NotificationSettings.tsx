import { useState } from "react";
import { BellRing } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import {
  getDesktopNotifyPermission,
  getDesktopNotifyPreference,
  isDesktopNotifyEnabled,
  setDesktopNotifyEnabled,
} from "@/utils/desktopNotification";
import { toast } from "@/utils/toast";

export default function NotificationSettings() {
  const { t } = useLanguage();
  const [enabled, setEnabled] = useState(
    () => getDesktopNotifyPreference() && isDesktopNotifyEnabled()
  );
  const [permission, setPermission] = useState(() => getDesktopNotifyPermission());

  const permissionLabel =
    permission === "granted"
      ? t("notificationPermissionGranted")
      : permission === "denied"
        ? t("notificationPermissionDenied")
        : permission === "default"
          ? t("notificationPermissionDefault")
          : t("notificationPermissionUnsupported");

  const changeDesktopNotify = async (next: boolean) => {
    const granted = await setDesktopNotifyEnabled(next);
    setEnabled(granted);
    setPermission(getDesktopNotifyPermission());
    if (next && !granted) {
      toast.warning(t("notificationPermissionWarning"));
    } else if (granted) {
      toast.success(t("desktopNotificationEnabled"));
    } else {
      toast.info(t("desktopNotificationDisabled"));
    }
  };

  const requestPermission = () => void changeDesktopNotify(true);

  return (
    <section className="space-y-3">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
          <BellRing size={16} /> {t("notifications")}
        </h3>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          {t("desktopNotificationDesc")}
        </p>
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-4 text-sm text-gray-700 dark:text-gray-300">
        <span>{t("desktopNotification")}</span>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => void changeDesktopNotify(event.target.checked)}
          className="h-4 w-4 accent-indigo-600"
        />
      </label>

      <div className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600 dark:bg-gray-800/70 dark:text-gray-300">
        <span className="font-medium">{t("browserPermission")}:</span> {permissionLabel}
      </div>

      {(permission === "denied" || permission === "default") && (
        <div className="space-y-2">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {permission === "denied"
              ? t("notificationDeniedHint")
              : t("notificationDefaultHint")}
          </p>
          <button
            type="button"
            onClick={requestPermission}
            className="cursor-pointer rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-indigo-500"
          >
            {t("requestNotificationPermission")}
          </button>
        </div>
      )}
    </section>
  );
}
