import { configureStore } from "@reduxjs/toolkit";
import chatReducer from "./slices/chatSlice.ts";
import chatTriggerSlice from "./slices/chatTriggerSlice.ts";
import featureReducer from "./slices/featureSlice.ts";
import socketReducer from "./slices/socketSlice.ts";
import userSlice from "./slices/userSlice.ts";
import userPageSlice from "./slices/userPageSlice.ts";

export const store = configureStore({
    reducer: {
        chatState: chatReducer,
        chatTriggerSlice: chatTriggerSlice,
        featureSlice: featureReducer,
        socketState: socketReducer,
        currentUser: userSlice,
        userPageState: userPageSlice,
    },
});