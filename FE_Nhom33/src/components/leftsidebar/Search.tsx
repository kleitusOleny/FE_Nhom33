import { useState, useRef, useEffect } from "react";
import { BsSearch, BsPersonPlus, BsPeople, BsX, BsFunnel } from "react-icons/bs";
import { useLanguage } from "@/i18n/LanguageContext";
import type { SearchResult, SearchFilters } from "@/utils/searchUtil";

interface SearchProps {
  value?: string;
  onSearchChange?: (keyword: string) => void;
  onAddUser?: () => void;
  onAddGroup?: () => void;
  onClearSearch?: () => void;
  searchResults?: SearchResult[];
  showSearchResults?: boolean;
  onFilterChange?: (filters: SearchFilters) => void;
  currentUsername?: string;
}

export default function Search({
  value,
  onSearchChange,
  onAddUser,
  onAddGroup,
  onClearSearch,
  searchResults = [],
  showSearchResults = false,
  onFilterChange,
  currentUsername = "",
}: SearchProps) {
  const { t } = useLanguage();
  const [filters, setFilters] = useState<SearchFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (filtersRef.current && !filtersRef.current.contains(e.target as Node)) {
        setShowFilters(false);
      }
      if (resultsRef.current && !resultsRef.current.contains(e.target as Node) && inputRef.current && !inputRef.current.contains(e.target as Node)) {
        setShowResults(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onSearchChange?.(e.target.value);
    setShowResults(true);
  };

  const handleFilterChange = (key: keyof SearchFilters, val: string | undefined) => {
    const newFilters = { ...filters };
    if (val) (newFilters as Record<string, string>)[key] = val;
    else delete newFilters[key];
    setFilters(newFilters);
    onFilterChange?.(newFilters);
    onSearchChange?.(value ?? "");
  };

  const clearFilters = () => {
    setFilters({});
    onFilterChange?.({});
    onSearchChange?.(value ?? "");
  };

  const hasActiveFilters = Object.values(filters).some((v) => v !== undefined);

  return (
    <div className="relative flex flex-col bg-white">
      <div className="p-3 border-b border-gray-200 flex items-center gap-2">
        <div className="relative flex-1">
          <BsSearch
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            size={16}
          />
          <input
            ref={inputRef}
            type="text"
            value={value ?? ""}
            placeholder={t("searchPlaceholder")}
            onChange={handleInputChange}
            onFocus={() => setShowResults(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setShowResults(false);
                e.currentTarget.blur();
              }
            }}
            className="w-full pl-9 pr-10 py-2 border rounded text-sm h-7"
          />
          {value && (
            <button
              type="button"
              onClick={() => {
                onSearchChange?.("");
                onClearSearch?.();
                setShowResults(false);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
            >
              <BsX size={16} />
            </button>
          )}
        </div>

        <button
          type="button"
          title={t("addUser")}
          onClick={onAddUser}
          className="p-2 text-gray-600 hover:text-blue-600 hover:bg-gray-100 rounded transition cursor-pointer"
        >
          <BsPersonPlus size={19} />
        </button>

        <button
          type="button"
          title={t("addGroup")}
          onClick={onAddGroup}
          className="p-2 text-gray-600 hover:text-blue-600 hover:bg-gray-100 rounded transition cursor-pointer"
        >
          <BsPeople size={19} />
        </button>

        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className={`p-2 rounded transition cursor-pointer ${hasActiveFilters ? "text-blue-600 bg-blue-50" : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"}`}
          title={t("filter")}
        >
          <BsFunnel size={18} />
        </button>
      </div>

      {/* Advanced Filters Dropdown */}
      {showFilters && (
        <div
          ref={filtersRef}
          className="px-3 pb-3 border-b border-gray-200 bg-gray-50 animate-slide-down"
          style={{ animationDuration: "150ms" }}
        >
          <div className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Người gửi {/* ponytail: hardcode until i18n keys land */}</label>
              <select
                value={filters.sender ?? ""}
                onChange={(e) => handleFilterChange("sender", e.target.value || undefined)}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm bg-white"
              >
                <option value="">Tất cả</option>
                {(() => {
                  const senderSet = new Set<string>();
                  searchResults.forEach((r) => senderSet.add(r.senderName));
                  if (currentUsername) senderSet.add(currentUsername);
                  const senders = Array.from(senderSet);
                  senders.sort((a, b) => {
                    if (a === currentUsername) return -1;
                    if (b === currentUsername) return 1;
                    return a.localeCompare(b, "vi");
                  });
                  return senders.slice(0, 20).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ));
                })()}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Từ ngày {/* ponytail: hardcode until i18n keys land */}</label>
                <input
                  type="date"
                  value={filters.dateFrom ?? ""}
                  onChange={(e) => handleFilterChange("dateFrom", e.target.value || undefined)}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Đến ngày {/* ponytail: hardcode until i18n keys land */}</label>
                <input
                  type="date"
                  value={filters.dateTo ?? ""}
                  onChange={(e) => handleFilterChange("dateTo", e.target.value || undefined)}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Loại nội dung {/* ponytail: hardcode until i18n keys land */}</label>
              <select
                value={filters.contentType ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  handleFilterChange("contentType", (val as SearchFilters["contentType"]) || undefined);
                }}
                className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm bg-white"
              >
                <option value="">Tất cả</option>
                <option value="text">📝 Văn bản</option>
                <option value="image">🖼️ Ảnh</option>
                <option value="file">📎 Tệp</option>
                <option value="link">🔗 Link</option>
                <option value="sticker">😀 Nhãn dán</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="w-full text-xs text-red-600 hover:text-red-700 font-medium"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        </div>
      )}

      {/* Search Results Dropdown */}
      {showResults && showSearchResults && value && (
        <div
          ref={resultsRef}
          role="listbox"
          aria-label={t("searchPlaceholder")}
          className="absolute z-50 w-full max-h-[400px] overflow-y-auto bg-white border border-gray-200 rounded-b-lg shadow-lg divide-y divide-gray-100"
          style={{ top: "100%", left: 0 }}
        >
          {searchResults.length === 0 ? (
            <div className="p-3 text-center text-xs text-gray-500">
              Không tìm thấy kết quả {/* ponytail: hardcode until i18n keys land */}
            </div>
          ) : (
            searchResults.map((r) => (
              <button
                key={`${r.conversationKey}-${r.messageId}`}
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent("chat:jump-to-message", { detail: r.messageId })
                  );
                  onClearSearch?.();
                  setShowResults(false);
                }}
                className="w-full p-2 text-left hover:bg-gray-50 transition"
              >
                <p className="text-xs font-semibold text-indigo-600 truncate">
                  {r.senderName} · {r.conversationName}
                </p>
                <p className="text-xs text-gray-500 truncate mt-0.5">{r.snippet}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">{new Date(r.createAt).toLocaleString("vi-VN")}</p>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}