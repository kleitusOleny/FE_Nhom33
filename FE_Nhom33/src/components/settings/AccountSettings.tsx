import { useRef, useState, type ChangeEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { useUpload } from "@/hooks/useUpload";
import { validateAttachment } from "@/services/storageService";
import { chatSocketService } from "@/services/chatSocketService";
import { setUserProfile } from "@/store/slice/chatSlice";
import { useLanguage } from "@/i18n/LanguageContext";
import type { AppDispatch, RootState } from "@/store/store";

export default function AccountSettings() {
  const { t } = useLanguage();
  const dispatch = useDispatch<AppDispatch>();
  const authUsername = useSelector((state: RootState) => state.auth.username);
  const username = (authUsername || localStorage.getItem("username") || "").trim();
  const savedProfile = useSelector((state: RootState) =>
    username ? state.chat.profiles[username] : undefined
  );

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { progress, isUploading, startMultipleUpload } = useUpload();

  const [avatar, setAvatar] = useState(savedProfile?.avatar ?? "");
  const [displayName, setDisplayName] = useState(savedProfile?.displayName ?? "");
  const [bio, setBio] = useState(savedProfile?.bio ?? "");
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const avatarLetter = (displayName || username || "?").trim().charAt(0).toUpperCase();

  const handleAvatarSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMessage(t("selectImageError"));
      return;
    }

    const validation = validateAttachment(file);
    if (!validation.ok) {
      setErrorMessage(validation.message);
      return;
    }

    setErrorMessage("");
    setStatusMessage("");
    const result = await startMultipleUpload("chat", [file]);
    const uploadedUrl = result.attachments[0]?.url;
    if (result.result && uploadedUrl) {
      setAvatar(uploadedUrl);
    } else {
      setErrorMessage(result.message || t("uploadAvatarFailed"));
    }
  };

  const handleSave = () => {
    if (!username) return;
    const profile = {
      avatar: avatar.trim() || undefined,
      displayName: displayName.trim() || undefined,
      bio: bio.trim() || undefined,
    };

    dispatch(setUserProfile({ username, profile }));

    try {
      chatSocketService.sendMessage(
        { name: username, type: 0 },
        JSON.stringify({
          type: "profile",
          content: "",
          attachment: [],
          profile,
        })
      );
    } catch {
      // Local profile still saved
    }

    setErrorMessage("");
    setStatusMessage(t("profileSaved"));
  };

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
        {t("accountInfo")}
      </h3>

      <div className="flex items-center gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/60">
        <div className="relative shrink-0">
          {avatar ? (
            <img
              src={avatar}
              alt={displayName || username}
              className="h-16 w-16 rounded-full object-cover border border-gray-200"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-xl font-bold text-white">
              {avatarLetter}
            </div>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            title={t("changeAvatar")}
            className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-white text-gray-700 shadow border border-gray-200 hover:bg-gray-100 cursor-pointer disabled:opacity-50"
          >
            {isUploading ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void handleAvatarSelect(e);
            }}
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs text-gray-500 dark:text-gray-400">{t("username")}</p>
          <p className="truncate text-base font-semibold text-gray-900 dark:text-gray-100">
            {username || t("unknown")}
          </p>
          <div className="mt-1 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {t("active")}
            </span>
            {avatar && (
              <button
                type="button"
                onClick={() => setAvatar("")}
                className="inline-flex items-center gap-1 text-xs text-red-500 hover:text-red-600 cursor-pointer"
              >
                <Trash2 size={12} />
                {t("removeAvatar")}
              </button>
            )}
          </div>
          {isUploading && (
            <p className="mt-1 text-xs text-indigo-600">{t("uploadingAvatar")} {progress}%...</p>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
            {t("displayName")}
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder={username || t("displayNamePlaceholder")}
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
            {t("bio")}
          </label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={t("bioPlaceholder")}
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none resize-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
          />
        </div>
      </div>

      {errorMessage && <p className="text-xs text-red-500">{errorMessage}</p>}
      {statusMessage && <p className="text-xs text-emerald-600">{statusMessage}</p>}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSave}
          disabled={isUploading || !username}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer disabled:opacity-50"
        >
          {t("saveChanges")}
        </button>
      </div>
    </div>
  );
}
