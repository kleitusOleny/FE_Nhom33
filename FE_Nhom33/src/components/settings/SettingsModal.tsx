import { useEffect, useState } from "react";
import { BellRing, Globe, Palette, ShieldCheck, User, X } from "lucide-react";
import AccountSettings from "./AccountSettings";
import AppearanceSettings from "./AppearanceSettings";
import FontSizeSettings from "./FontSizeSettings";
import LanguageSettings from "./LanguageSettings";
import NotificationSettings from "./NotificationSettings";
import PrivacySettings from "./PrivacySettings";
import ThemeSettings from "./ThemeSettings";
import { useLanguage } from "@/i18n/LanguageContext";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

type SettingsTab = "account" | "appearance" | "notifications" | "privacy" | "language";

const TAB_STYLES = (active: boolean) =>
  `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
    active
      ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400"
      : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
  }`;

export default function SettingsModal({ open, onClose }: SettingsModalProps) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<SettingsTab>("account");

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const tabs: { id: SettingsTab; icon: typeof User; label: string }[] = [
    { id: "account", icon: User, label: t("account") },
    { id: "appearance", icon: Palette, label: t("appearance") },
    { id: "notifications", icon: BellRing, label: t("notifications") },
    { id: "privacy", icon: ShieldCheck, label: t("privacy") },
    { id: "language", icon: Globe, label: t("language") },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white text-gray-800 shadow-2xl dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-700">
          <h2 id="settings-modal-title" className="text-base font-semibold">
            {t("settings")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("closeSettings")}
            className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          <nav className="flex sm:w-48 shrink-0 flex-row flex-wrap sm:flex-col gap-1 border-b sm:border-b-0 sm:border-r border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-950/60">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={TAB_STYLES(activeTab === tab.id)}
                >
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex-1 overflow-y-auto p-5">
            {activeTab === "account" && <AccountSettings />}
            {activeTab === "appearance" && (
              <div className="space-y-6">
                <ThemeSettings />
                <FontSizeSettings />
                <AppearanceSettings />
              </div>
            )}
            {activeTab === "notifications" && <NotificationSettings />}
            {activeTab === "privacy" && <PrivacySettings />}
            {activeTab === "language" && <LanguageSettings />}
          </div>
        </div>
      </div>
    </div>
  );
}
