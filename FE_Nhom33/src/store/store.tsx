import { configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import authReducer from "./slice/authSlice.ts";
import chatReducer from "./slice/chatSlice.ts";
import socketReducer from "./slice/socketSlice.ts";
import unreadReducer from "./slice/unreadSlice.ts";
import archiveReducer from "./slice/archiveSlice.ts";

export const store = configureStore({
    reducer: {
        auth: authReducer,
        chat: chatReducer,
        socket: socketReducer,
        unread: unreadReducer,
        archive: archiveReducer,
    },
})

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
