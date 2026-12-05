import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { BsPeopleFill } from "react-icons/bs";
import { Search, User } from "lucide-react";
import { setCurrentTarget } from "@/store/slice/chatSlice";
import type { AppDispatch, RootState } from "@/store/store";

export default function Contacts() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { userList } = useSelector((state: RootState) => state.chat);
  const [keyword, setKeyword] = useState("");

  const filtered = useMemo(
    () =>
      userList.filter((chat) =>
        chat.name.toLowerCase().includes(keyword.trim().toLowerCase())
      ),
    [userList, keyword]
  );

  const openChat = (name: string, type: 0 | 1) => {
    dispatch(setCurrentTarget({ name, type }));
    navigate("/chat");
  };

  return (
    <div className="mx-auto flex h-full w-full max-w-3xl flex-col gap-4 overflow-y-auto p-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-800">Danh bạ</h1>
        <p className="mt-1 text-sm text-gray-500">
          Danh sách người dùng và nhóm bạn đang trò chuyện.
        </p>
      </div>

      <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2">
        <Search size={18} className="text-gray-400" />
        <input
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="Tìm theo tên..."
          className="min-w-0 flex-1 outline-none text-sm"
        />
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {filtered.length === 0 && (
          <p className="col-span-full py-10 text-center text-sm text-gray-400">
            Không có liên hệ nào.
          </p>
        )}
        {filtered.map((chat) => (
          <button
            key={`${chat.type}-${chat.name}`}
            type="button"
            onClick={() => openChat(chat.name, chat.type)}
            className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 text-left transition hover:border-indigo-300 hover:bg-indigo-50"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
              {chat.type === 1 ? <BsPeopleFill size={18} /> : <User size={18} />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-800">{chat.name}</p>
              <p className="text-xs text-gray-500">
                {chat.type === 1 ? `Nhóm · ${chat.memberCount ?? 0} thành viên` : "Người dùng"}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
