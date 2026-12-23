import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

const KEY = "chat_archived_conversations_v1";

const load = (): string[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
};

const save = (value: string[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // bỏ qua lỗi dung lượng
  }
};

const archiveSlice = createSlice({
  name: "archive",
  initialState: { archived: load() } as { archived: string[] },
  reducers: {
    toggleArchived(state, action: PayloadAction<string>) {
      const key = action.payload;
      state.archived = state.archived.includes(key)
        ? state.archived.filter((item) => item !== key)
        : [key, ...state.archived];
      save(state.archived);
    },
  },
});

export const { toggleArchived } = archiveSlice.actions;
export default archiveSlice.reducer;
