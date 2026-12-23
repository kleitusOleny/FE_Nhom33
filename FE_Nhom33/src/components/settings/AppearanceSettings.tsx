import { useState } from "react";
import { Palette, PaintbrushVertical } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import {
  BUBBLE_COLORS,
  CHAT_WALLPAPERS,
  getBubbleColor,
  getWallpaper,
  setBubbleColor,
  setWallpaper,
} from "@/utils/chatAppearance";

export default function AppearanceSettings() {
  const { t } = useLanguage();
  const [bubbleColorId, setBubbleColorId] = useState(() => getBubbleColor().id);
  const [wallpaperId, setWallpaperId] = useState(() => getWallpaper().id);

  const changeBubbleColor = (id: string) => {
    setBubbleColor(id);
    setBubbleColorId(id);
  };

  const changeWallpaper = (id: string) => {
    setWallpaper(id);
    setWallpaperId(id);
  };

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
          <Palette size={16} /> {t("bubbleColor")}
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {t("bubbleColorDesc")}
        </p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("bubbleColor")}>
          {BUBBLE_COLORS.map((color) => (
            <button
              key={color.id}
              type="button"
              role="radio"
              aria-checked={bubbleColorId === color.id}
              title={color.name}
              aria-label={color.name}
              onClick={() => changeBubbleColor(color.id)}
              style={{ backgroundColor: color.value }}
              className={`h-8 w-8 cursor-pointer rounded-full border-2 transition ${
                bubbleColorId === color.id
                  ? "border-gray-900 ring-2 ring-gray-300 dark:border-white dark:ring-gray-600"
                  : "border-transparent hover:scale-105"
              }`}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
          <PaintbrushVertical size={16} /> {t("chatWallpaper")}
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {t("chatWallpaperDesc")}
        </p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" role="radiogroup" aria-label={t("chatWallpaper")}>
          {CHAT_WALLPAPERS.map((wallpaper) => (
            <button
              key={wallpaper.id}
              type="button"
              role="radio"
              aria-checked={wallpaperId === wallpaper.id}
              title={wallpaper.name}
              onClick={() => changeWallpaper(wallpaper.id)}
              className={`flex h-14 cursor-pointer flex-col overflow-hidden rounded-lg border-2 text-[10px] transition ${
                wallpaperId === wallpaper.id
                  ? "border-indigo-500"
                  : "border-gray-200 hover:border-indigo-300 dark:border-gray-700"
              }`}
            >
              <span className="flex-1" style={{ background: wallpaper.value }} />
              <span className="bg-white py-0.5 text-center text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                {wallpaper.name}
              </span>
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-400">{t("appearanceApplied")}</p>
      </section>
    </div>
  );
}
