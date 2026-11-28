# T0 — Backend API Contract Verification (Audit only)

> Scope: AUDIT / DOCUMENTATION ONLY. No source code, event, payload, Redux or UI was changed during T0.
> All `src/...` paths in this report are relative to
> `/home/wanmin/1.Work/03.Project/2026/FE_Nhom33/FE_Nhom33`.

---

## 1. Executive Summary

| Item | Finding |
|---|---|
| API specification | Found and read directly: `/home/wanmin/Downloads/FE_33.xlsx` (not committed in the repo). Sheets: `ScreenComponent`, `API Specs`. |
| `ScreenComponent` sheet | A1:C25 contains only page/component names and assignees. No API/event information. No API conclusions are drawn from it. |
| `API Specs` sheet | A1:D16 contains the only documented contract: URL + 15 event rows (REGISTER … CHECK_USER_EXIST). |
| Backend evidence (source / logs / sample responses / backend chat) | **NOT FOUND** in the repository or in sibling local folders. See §2.3. Every backend-runtime-only claim below is therefore `NOT CONFIRMED — NEED BACKEND CONFIRMATION`. |
| Highest-risk mismatch 1 | Chat history: spec uses `CHAT_PEOPLE_GET_MES` for **both** people and room history (`B11`, `B12`); code sends `GET_ROOM_CHAT_MES` / `GET_PEOPLE_CHAT_MES` (`src/services/chatSocketService.ts:10-17`). |
| Highest-risk mismatch 2 | Room history response: spec `data: {name, user, chatMess}` (`C11`); code types/expects `{id, name, own, userList, chatData}` (`src/socket/types/WebsocketReceivePayload.ts:26-32`). Hook has a partial fallback (`src/hooks/useChatSocket.ts:64-79`) but the declared contract differs. |
| Highest-risk mismatch 3 | Online/exist: spec request events `CHAT_CHECK_USER_ONLINE` / `CHAT_CHECK_USER_EXIST` (`B15`, `B16`), response events `CHECK_USER_ONLINE` / `CHECK_USER_EXIST` with `data.status` (`C15`, `C16`). Code uses the same name for request and response, different payload types, and has **no send/subscribe call site**. |
| Highest-risk mismatch 4 | `AUTH` event: code subscribes to `("AUTH" as WebSocketEvent)` (`src/hooks/useChatSocket.ts:128-136`). `AUTH` does not exist in the spec or in the enum. No backend evidence that it is emitted. |
| Highest-risk mismatch 5 | `SEND_CHAT`: spec response `data: {name, to, mes, type}` (`C13`, `C14`) has no `id`/`createAt`; code types it as `{}` and synthesizes both (`src/hooks/useChatSocket.ts:104-108`) while also doing an optimistic insert (`src/components/chat/index.tsx:348-368`). Duplicate-message risk is real; whether the backend echoes to the sender is **NOT CONFIRMED**. |
| Gate decision | **BLOCKED — BACKEND CONFIRMATION REQUIRED** before T2/T3/T4/T5/T7. The audit document itself is complete; the contract gate is not passed. |

Status convention used in §4: `MATCH`, `MISMATCH`, `NOT IMPLEMENTED`, `NOT DOCUMENTED`, `NOT CONFIRMED`, `BACKEND CONFIRMED`.
`NOT CONFIRMED` in this report is the same classification as the required label `NEED BACKEND CONFIRMATION`.
No row is marked `BACKEND CONFIRMED` because no direct backend evidence exists (§2.3).

---

## 2. Sources examined

### 2.1 API Specification (Source 1 — read directly)

File: `/home/wanmin/Downloads/FE_33.xlsx`, opened with `openpyxl` (`data_only=True` and `data_only=False`).
Both sheets are visible; no hidden sheets, no comments, no formulas, no defined names.

- Sheet `ScreenComponent`, cells `A1:C25`: page list (`Đăng nhập`, `Đăng kí`, `Trang Nhắn tin`, `Trang danh bạ`, `Trang Settings`) and component list with assignees. No API payloads or event names.
- Sheet `API Specs`, cells `A1:D16`:

| Cell row | Content (event label) |
|---|---|
| A2/B2/D2 | Production URL `wss://chat.longapp.io.vn/chat/chat`; note: wss domain or direct `ws` to VM2 IP |
| A3 | REGISTER |
| A4 | LOGIN |
| A5 | RE_LOGIN |
| A6 | LOGOUT |
| A7 | GET_USER_LIST |
| A8 | CREATE_ROOM |
| A9 | JOIN_ROOM |
| A10 | OUT_ROOM |
| A11 | GET_ROOM_CHAT_MES (Room) — request/response event inside B11/C11 is `CHAT_PEOPLE_GET_MES`; error event `GET_ROOM_CHAT_MES`; `D11`: 50 messages/page |
| A12 | GET_PEOPLE_CHAT_MES (People) — request/response event `CHAT_PEOPLE_GET_MES`; `D12`: 50 messages/page |
| A13 | SEND_CHAT (Room) |
| A14 | SEND_CHAT (People) |
| A15 | CHECK_USER_ONLINE — request event `CHAT_CHECK_USER_ONLINE`, response event `CHECK_USER_ONLINE` |
| A16 | CHECK_USER_EXIST — request event `CHAT_CHECK_USER_EXIST`, response event `CHECK_USER_EXIST` |

Exact request/response JSON for every row was read from columns `B` and `C`; quotes in §4/§7 reproduce those cells.

### 2.2 Frontend source code (Source 2 — actual paths)

All files named in the brief exist. The mounted slices are under `src/store/slice/` (the real store is `src/store/store.tsx`); a parallel untracked `src/redux/slices/` implementation exists but is **not** mounted. The routed chat component is `src/components/chat/index.tsx` → `ChatBoxComponent` (`src/route/Router.tsx:7,30`). `MainChatUIComponent` in the same file is demo-only and is **not** routed.

| Required file | Actual path | Read |
|---|---|---|
| `src/socket/WebsocketInstance.ts` | same | yes |
| `src/socket/types/WebSoketMessage.ts` | same (name typo preserved) | yes |
| `src/socket/types/WebsocketReceivePayload.ts` | same | yes |
| `src/socket/types/WebsocketSendPayload.ts` | same | yes |
| `src/services/chatSocketService.ts` | same | yes |
| `src/hooks/useChatSocket.ts` | same | yes |
| `src/store/slice/authSlice.ts` | same | yes |
| `src/store/slice/chatSlice.ts` | same | yes |
| `src/utils/DateUtil.ts` | same | yes |

Additional files inspected because they carry contract evidence (actual paths):
`src/socket/types/WebsocketMessageSend.ts`, `src/socket/types/WebSocketMessageReceive.ts`, `src/socket/useSocketConnection.ts`,
`src/components/authentication/Login.tsx`, `src/components/authentication/Register.tsx`,
`src/components/chat/index.tsx`, `src/components/chat/ChatInterface.tsx`, `src/components/chat/ChatMenuBar.tsx`,
`src/components/room/CreateRoom.tsx`, `src/components/room/JoinRoom.tsx`,
`src/redux/slices/chatSlice.ts` (untracked parallel/dead store — kept only as evidence of frontend assumptions),
`src/route/Router.tsx`, `.env`.

### 2.3 Backend evidence (Source 3)

Searched (read-only) for backend docs, sample responses, WebSocket logs, or backend conversation containing
`CHAT_PEOPLE_GET_MES`, `CHAT_CHECK_USER_ONLINE`, `GET_ROOM_CHAT_MES`, `RE_LOGIN_CODE`,
`Creating account successful`, `You are Logout`, `onchat`, `SEND_CHAT`:

- `/home/wanmin/1.Work/03.Project/2026/FE_Nhom33` (repo root, excluding `node_modules`, `.git`, `dist`): no backend evidence; only frontend code references.
- `/home/wanmin/1.Work/03.Project/2026/backend` and `/home/wanmin/1.Work/03.Project/2026/websocket-callchat-Thay`: unrelated `nlu-mes` Java projects; no matching event names.
- `/home/wanmin/Downloads` (excluding `node_modules`, wildfly, lock files): no matching backend source/log/chat.
- `/home/wanmin/Downloads/LongChat-main`: another **frontend** copy, not backend; not usable as backend confirmation.
- Git history (`git log --all --name-only`): no backend docs or logs were ever committed.

**Result: NOT CONFIRMED — NEED BACKEND CONFIRMATION** for every runtime behavior (AUTH emission, sender echo, reconnect support, session expiry frame, duplicate-name error strings, offline delivery, ordering, timezone).

---

## 3. WebSocket connection (verification detail)

| Property | Spec evidence | Code evidence | Status |
|---|---|---|---|
| URL | `API Specs!B2` = `wss://chat.longapp.io.vn/chat/chat`; `D2` also allows direct `ws` to VM2 IP | `src/socket/WebsocketInstance.ts:11` hardcodes the same `wss://chat.longapp.io.vn/chat/chat`; `connect(url)` accepts an override (`:30`) but no caller passes one. `.env` only has `VITE_SERVER_URL=http://localhost:3000` (REST for uploads), not a WS URL. | MATCH (production URL); dev alternative NOT CONFIRMED |
| Protocol | wss (TLS) | `new WebSocket(url)` with wss URL | MATCH |
| Request envelope | `"action":"onchat","data":{"event":…,"data":…}` (`B3`–`B16`) | `src/socket/WebsocketInstance.ts:79`: `JSON.stringify({action:"onchat", data:{event, data}})`; typed in `src/socket/types/WebsocketMessageSend.ts:13-19` | MATCH, except LOGOUT (see M5) |
| Response envelope | `{status:"success",event,data}` / `{status:"error",event,mes}` (`C3`–`C16`) | `src/socket/WebsocketInstance.ts:48-53` dispatches by `response.event`; `src/socket/types/WebSocketMessageReceive.ts:13-27` defines both shapes | MATCH (shape); dispatch has no envelope validation |
| Open rule | Not described in spec | Singleton constructor calls `connect()` (`WebsocketInstance.ts:19-21`); guard against OPEN/CONNECTING (`:31-34`); on open: flush queue then `onInitConnection` (`:35-46`). No auth frame is sent on open. `src/socket/useSocketConnection.ts:10` assigns `onInitConnection` only in a comment; `:14-16` clears handlers. | NOT DOCUMENTED / NOT CONFIRMED |
| Connection authentication | `D5`: RE_LOGIN keeps session for 2 h after reconnect | Code waits for an inbound `AUTH` event (`useChatSocket.ts:128-136`) and only then sends RE_LOGIN via `chatSocketService.reLogin` (`chatSocketService.ts:39-41`). | NOT CONFIRMED — NEED BACKEND CONFIRMATION |
| Session timeout | `D5`: 2 hours; `C5` error `Re-Login error, session expired!` | No local timer. Only reacts to `RE_LOGIN` error by clearing `username`/`re_login_code` and navigating `/login` (`useChatSocket.ts:116-126`). | NOT CONFIRMED (what server emits on expiry) |
| Reconnect | `D5` describes automatic reconnect behavior | `WebsocketInstance.ts:59-65` only logs close and nulls the socket; no retry/backoff. Queued sends are flushed only if a new `connect()` happens. | NOT IMPLEMENTED in frontend; backend support NOT CONFIRMED |

---

## 4. Full event comparison table

Evidence legend: `SPEC!A11` = `FE_33.xlsx`, sheet `API Specs`, row 11 (cell prefix B/C/D as shown).
Code references are `path:line`.

### 4.1 Authentication

| Feature | Event in Spec | Event in Code | Request Spec | Request Code | Response Spec | Response Code | Status | Evidence |
|---|---|---|---|---|---|---|---|---|
| Register | REGISTER | `WebSocketEvent.REGISTER` | `{action:"onchat",data:{event:"REGISTER",data:{user,pass}}}` (`SPEC!B3`) | `Register.tsx:43-46` sends `{user,pass}` through `WebsocketInstance.ts:79` | success `data:"Creating account successful"`; error `{status:"error",event:"REGISTER",mes:"User already exists!"}` (`SPEC!C3`) | `WsReceiveMsgPayloadMap[REGISTER]=string` (`WebSocketMessageReceive.ts:30`); `Register.tsx:25-29` uses `status` + `res.mes` | MATCH | `SPEC!A3:C3`; `src/components/authentication/Register.tsx:21-46` |
| Login | LOGIN | `WebSocketEvent.LOGIN` | `{user,pass}` (`SPEC!B4`) | `Login.tsx:48-51` | success `data:{RE_LOGIN_CODE}`; error `mes:"Login error, Wrong Username or Password"` (`SPEC!C4`) | `ReceiveMsgLoginPayload{RE_LOGIN_CODE}` (`WebsocketReceivePayload.ts:1-3`); `Login.tsx:20-33` | MATCH | `SPEC!A4:C4`; `src/components/authentication/Login.tsx:18-52` |
| Re-login | RE_LOGIN | `WebSocketEvent.RE_LOGIN` | `{user,code}` (`SPEC!B5`) | `chatSocketService.ts:39-41` | success `data:{RE_LOGIN_CODE}` (rotates); error `mes:"Re-Login error, session expired!"` (`SPEC!C5`) | `ReceiveMsgReLoginPayload{RE_LOGIN_CODE}` (`WebsocketReceivePayload.ts:5-7`); `useChatSocket.ts:116-126` | MATCH (payload/trigger NOT CONFIRMED) | `SPEC!A5:C5`; `useChatSocket.ts:116-136` |
| Logout | LOGOUT | `WebSocketEvent.LOGOUT` | `{action:"onchat",data:{event:"LOGOUT"}}` — **no inner `data`** (`SPEC!B6`) | `chatSocketService.ts:44` sends `{}`, so wire frame contains `data:{}` | success `data:"You are Logout!"` (`SPEC!C6`) | `WsReceiveMsgPayloadMap[LOGOUT]=string` (`WebSocketMessageReceive.ts:33`); no subscriber/call site | MISMATCH (+ NOT IMPLEMENTED in UI) | `SPEC!A6:C6`; `src/services/chatSocketService.ts:43-45`; `src/socket/types/WebsocketMessageSend.ts:13-19` |
| Auth handshake | — (no AUTH row in spec) | `ws.subscribe("AUTH" as WebSocketEvent, …)` | — | `useChatSocket.ts:128-136` sends RE_LOGIN when AUTH arrives | — | — | NOT DOCUMENTED (+ backend existence NOT CONFIRMED) | `SPEC!A1:D16` (no AUTH); `src/hooks/useChatSocket.ts:128-136` |

### 4.2 User & room management

| Feature | Event in Spec | Event in Code | Request Spec | Request Code | Response Spec | Response Code | Status | Evidence |
|---|---|---|---|---|---|---|---|---|
| User list | GET_USER_LIST | `WebSocketEvent.GET_USER_LIST` | `data:{}` (`SPEC!B7`) | `chatSocketService.ts:6-8`; `useChatSocket.ts:138` | array `{name,type,actionTime}`, `type:1` room / `type:0` people (`SPEC!C7,D7`) | `ReceiveMsgGetUserListPayload[]` (`WebsocketReceivePayload.ts:49-53`); mapping `type===1?1:0` (`useChatSocket.ts:32-41`) | MATCH | `SPEC!A7:D7` |
| Create room | CREATE_ROOM | `WebSocketEvent.CREATE_ROOM` | `{name}` (`SPEC!B8`) | `chatSocketService.ts:27-29`; `src/components/room/CreateRoom.tsx:21-23` | `data:{name,user:[{id}]}` (`SPEC!C8`) | typed `ReceiveMsgGetChatRoomPayload{id,name,own,userList,chatData}` (`WebSocketMessageReceive.ts:34`); `CreateRoom.tsx:31` feeds `response.data` into `updateRoomHistory` | MISMATCH | `SPEC!A8:D8`; `src/socket/types/WebsocketReceivePayload.ts:26-32`; `src/components/room/CreateRoom.tsx:26-46` |
| Duplicate room name error | (not in spec) | error branch in `CreateRoom.tsx` | — | — | — | `res.mes === 'Room Exist'` (`CreateRoom.tsx:44`) | NOT DOCUMENTED | `SPEC!C8` (success only); `src/components/room/CreateRoom.tsx:43-45` |
| Join room | JOIN_ROOM | `WebSocketEvent.JOIN_ROOM` | `{name}` (`SPEC!B9`) | `chatSocketService.ts:31-33`; `room/JoinRoom.tsx:21-23` | `data:{name,user:[{id}]}` (`SPEC!C9`) | same room-shape mismatch as CREATE_ROOM (`JoinRoom.tsx:30`); routed app wires `onJoinRoom={handleCreateRoom}` (`chat/index.tsx:241`) | MISMATCH (+ NOT IMPLEMENTED in routed UI) | `SPEC!A9:D9`; `src/components/room/JoinRoom.tsx:26-45`; `src/components/chat/index.tsx:177-180,241` |
| Join nonexistent room error | (not in spec) | error branch in `JoinRoom.tsx` | — | — | — | `res.mes === "Room not found"` (`JoinRoom.tsx:42`) | NOT DOCUMENTED | `SPEC!C9` (success only); `src/components/room/JoinRoom.tsx:41-43` |
| Leave room | OUT_ROOM | `WebSocketEvent.OUT_ROOM` | `{name}` (`SPEC!B10`) | `chatSocketService.ts:35-37` (no call site, no subscriber) | success `data:{mes:"You left the room successfully!"}`; error `mes:"Room not found, or you are not a member (or you are the room owner)"` (`SPEC!C10`) | `ReceiveOutRoomPayload{name}` (`WebsocketReceivePayload.ts:54-56`) | MISMATCH (+ NOT IMPLEMENTED) | `SPEC!A10:D10`; `src/socket/types/WebsocketReceivePayload.ts:54-56`; `src/services/chatSocketService.ts:35-37` |
| Owner cannot leave | documented in `D8`/`D10` | not consumed by frontend | — | — | owner auto-created (`D8`); error on owner leave (`C10`) | no owner handling | MATCH (spec) / NOT IMPLEMENTED (code) | `SPEC!D8,D10` |

### 4.3 Chat history (highest priority)

| Feature | Event in Spec | Event in Code | Request Spec | Request Code | Response Spec | Response Code | Status | Evidence |
|---|---|---|---|---|---|---|---|---|
| People history | `CHAT_PEOPLE_GET_MES` (label A12 `GET_PEOPLE_CHAT_MES`) | `WebSocketEvent.GET_PEOPLE_CHAT_MES` (string `"GET_PEOPLE_CHAT_MES"`) | `{name,page}` with event `CHAT_PEOPLE_GET_MES` (`SPEC!B12`) | `chatSocketService.ts:15` sends `GET_PEOPLE_CHAT_MES` with `{name,page=1}` | success event `CHAT_PEOPLE_GET_MES`, `data` = array of `{id,name,to,mes,createAt,type}` (`SPEC!C12`) | `ReceiveMsgGetChatPeoplePayload[]` (`WebSocketMessageReceive.ts:37`); `useChatSocket.ts:43-58` accepts array | MISMATCH (shape matches, event name does not) | `SPEC!A12:D12`; `src/socket/types/WebSoketMessage.ts:11`; `src/services/chatSocketService.ts:10-17` |
| Room history | `CHAT_PEOPLE_GET_MES` (label A11 `GET_ROOM_CHAT_MES (Room)`) | `WebSocketEvent.GET_ROOM_CHAT_MES` (string `"GET_ROOM_CHAT_MES"`) | `{name,page}` with event `CHAT_PEOPLE_GET_MES` (`SPEC!B11`) | `chatSocketService.ts:13` sends `GET_ROOM_CHAT_MES` with `{name,page=1}` | success event `CHAT_PEOPLE_GET_MES`, `data:{name,user:[{id,name}],chatMess:[…]}` (`SPEC!C11`); error event `GET_ROOM_CHAT_MES`, `mes:"Room not found or You not in room"` | typed `{id,name,own,userList,chatData}` (`WebsocketReceivePayload.ts:26-32`); hook tolerates `user`/`chatMess` (`useChatSocket.ts:64-79`); no error branch | MISMATCH | `SPEC!A11:D11`; `src/hooks/useChatSocket.ts:60-82`; `src/store/slice/chatSlice.ts:24-29,105-124` |
| Literal `CHAT_PEOPLE_GET_MES` event | documented (`B11`, `B12`, `C11`, `C12`) | absent from enum and from all send/subscribe calls | — | — | — | — | NOT IMPLEMENTED | `src/socket/types/WebSoketMessage.ts:3-19`; grep over `src` |
| Pagination | 50 messages/page (`D11`, `D12`); page field present (`B11`, `B12`), start index not stated | only `page`, default `1` (`chatSocketService.ts:10`), always called with `1` (`useChatSocket.ts:152`) | `{name,page}` | `{name,page}` | — | — | NOT CONFIRMED (0/1 base); NOT CONFIRMED (explicit page size) | `SPEC!D11,D12`; `src/services/chatSocketService.ts:10`; `src/hooks/useChatSocket.ts:150-153` |
| History success/error events | success `CHAT_PEOPLE_GET_MES`; error `GET_ROOM_CHAT_MES` for room (`C11`) | subscribes to `GET_PEOPLE_CHAT_MES` / `GET_ROOM_CHAT_MES`, only handles `status==="success"` | — | — | error `mes` string | no error handling | MISMATCH (+ NOT IMPLEMENTED error path) | `SPEC!C11`; `src/hooks/useChatSocket.ts:43-82` |
| Message type 0 / 1 | 0 people, 1 room (`C11`,`C12`,`C13`,`C14`, `D7`) | `type: target.type===1?1:0` (`chatSocketService.ts:21`), `raw.type===1?1:0` (`useChatSocket.ts:92`) | — | — | — | — | MATCH | `SPEC!C11:C14`; `src/services/chatSocketService.ts:19-25` |
| Ordering | not stated in spec | sorts by `id` ascending (`src/store/slice/chatSlice.ts:101,106`); untracked parallel slice reverses `chatData` (`src/redux/slices/chatSlice.ts:114,227`), implying newest-first from server | — | — | — | — | NOT CONFIRMED | `SPEC!D11,D12` (silent); code lines above |

### 4.4 Send & receive

| Feature | Event in Spec | Event in Code | Request Spec | Request Code | Response Spec | Response Code | Status | Evidence |
|---|---|---|---|---|---|---|---|---|
| Send to room | SEND_CHAT (A13) | `SEND_CHAT_TO_ROOM = "SEND_CHAT"` (`WebSoketMessage.ts:12`) | `{type:"room",to,mes}` (`B13`) | `chatSocketService.ts:19-25` sends `{type:"room",to,mes}` via the `SEND_CHAT_TO_PEOPLE` member (same wire value) | broadcast `data:{name,to,mes,type:1}`; error `mes:"You are not in this room!"` (`C13`) | `ReceiveMsgSendChatPayload{}` (`WebsocketReceivePayload.ts:43`); hook casts and synthesizes `id`/`createAt` (`useChatSocket.ts:88-109`); no error branch | MISMATCH | `SPEC!A13:C13`; `src/socket/types/WebSoketMessage.ts:12-13`; `src/hooks/useChatSocket.ts:84-114` |
| Send to people | SEND_CHAT (A14) | `SEND_CHAT_TO_PEOPLE = "SEND_CHAT"` (`WebSoketMessage.ts:13`) | `{type:"people",to,mes}` (`B14`) | `chatSocketService.ts:19-25` sends `{type:"people",…}` | forward `data:{name,to,mes,type:0}` when recipient online (`C14`) | same empty response type; same cast/fallback | MISMATCH | `SPEC!A14:D14`; `src/socket/types/WebsocketReceivePayload.ts:43` |
| Sender echo | not stated (`D13` says broadcast to online room members; `D14` says forward to recipient if online) | Frontend both optimistically inserts (`chat/index.tsx:348-368`) and subscribes to `SEND_CHAT` (`useChatSocket.ts:84-114`) | — | — | — | dedup by `id` or `createAt+mes` only (`src/store/slice/chatSlice.ts:40-46`) | NOT CONFIRMED — NEED BACKEND CONFIRMATION | `SPEC!D13,D14`; `src/components/chat/index.tsx:348-368`; `src/hooks/useChatSocket.ts:84-114` |
| Offline recipient | not documented (`D14` only covers online) | no handling | — | — | — | — | NOT CONFIRMED | `SPEC!D14` |
| Send error | error shape documented for room (`C13`) | no `status==="error"` handler for SEND_CHAT | — | — | `{status:"error",event:"SEND_CHAT",mes}` | ignored | NOT IMPLEMENTED | `SPEC!C13`; `src/hooks/useChatSocket.ts:84-114` |

### 4.5 Online status & existence

| Feature | Event in Spec | Event in Code | Request Spec | Request Code | Response Spec | Response Code | Status | Evidence |
|---|---|---|---|---|---|---|---|---|
| Check online | request `CHAT_CHECK_USER_ONLINE`, response `CHECK_USER_ONLINE` (`B15`,`C15`) | enum `CHECK_USER_ONLINE` used as the only name; no send/subscribe call site | `{user}` with event `CHAT_CHECK_USER_ONLINE` | type exists (`WebsocketSendPayload.ts:40-42`) but no caller | `{status:true}` inside `data` | `ReceiveCheckUserOnlinePayload{user,status}` (`WebsocketReceivePayload.ts:57-60`) | MISMATCH (+ NOT IMPLEMENTED) | `SPEC!A15:D15`; `src/socket/types/WebSoketMessage.ts:17`; grep over `src` |
| Check existence | request `CHAT_CHECK_USER_EXIST`, response `CHECK_USER_EXIST` (`B16`,`C16`) | enum `CHECK_USER_EXIST`; no send/subscribe call site | `{user}` with event `CHAT_CHECK_USER_EXIST` | type exists (`WebsocketSendPayload.ts:44-46`) but no caller | `{status:true}` inside `data` | `ReceiveCheckUserExistPayload{user,exists}` (`WebsocketReceivePayload.ts:62-65`) | MISMATCH (+ NOT IMPLEMENTED) | `SPEC!A16:D16`; `src/socket/types/WebSoketMessage.ts:18`; grep over `src` |
| `CHECK_USER` | not in spec | enum `CHECK_USER = "CHECK_USER"` plus request/response type maps | — | `WebsocketSendPayload.ts:29-31`; `WebsocketMessageSend.ts:32`; `WebSocketMessageReceive.ts:40` | — | `ReceiveMsgCheckUserPayload{status}` | NOT DOCUMENTED | `SPEC!A1:D16`; `src/socket/types/WebSoketMessage.ts:14` |
| Boolean location | `data.status` (`C15`,`C16`) | online type has `status` at top of `data` plus extra `user`; exist type uses `exists` | — | — | inside object `data` | extra/missing fields | MISMATCH | `SPEC!C15,C16`; `src/socket/types/WebsocketReceivePayload.ts:57-65` |

### 4.6 Connection-level rows

| Feature | Event in Spec | Event in Code | Request Spec | Request Code | Response Spec | Response Code | Status | Evidence |
|---|---|---|---|---|---|---|---|---|
| Envelope (send) | `action:"onchat"` wrapper | `WebsocketInstance.ts:79` | wrapper mandatory | wrapper emitted | — | — | MATCH | `SPEC!B3:B16`; code line 79 |
| Envelope (receive) | `{status,event,data}` / `{status,event,mes}` | dispatch on `response.event` | — | — | as spec | `WebSocketMessageReceive.ts:13-27` | MATCH | `SPEC!C3:C16`; code lines 48-53 |
| Auto reconnect | described in `D5` | none in `WebsocketInstance.ts:59-65` | — | — | — | — | NOT IMPLEMENTED / NOT CONFIRMED | `SPEC!D5`; code lines 59-65 |
| Session duration | 2 hours (`D5`) | no timer | — | — | expiry error `C5` | reacts only to RE_LOGIN error | NOT CONFIRMED | `SPEC!D5,C5`; `useChatSocket.ts:116-126` |

---

## 5. Detailed mismatches

**M1 — History event names (`SPEC!B11,B12,C11,C12` vs `src/socket/types/WebSoketMessage.ts:10-11`, `src/services/chatSocketService.ts:10-17`).**
Spec uses `CHAT_PEOPLE_GET_MES` for both people and room history. Code exposes `GET_ROOM_CHAT_MES` and `GET_PEOPLE_CHAT_MES`; the literal spec event does not exist anywhere in `src`. Do not rename until backend confirms.

**M2 — Room history response shape (`SPEC!C11` vs `src/socket/types/WebsocketReceivePayload.ts:26-32`).**
Spec: `{name, user:[{id,name}], chatMess:[…]}`. Code type: `{id, name, own, userList, chatData}`. `useChatSocket.ts:64-79` reads `raw.userList ?? raw.user` and `raw.chatData ?? raw.chatMess`, so runtime may work with either, but the declared contract and the untracked parallel slice (`src/redux/slices/chatSlice.ts:110-136`) do not. Backend must confirm the real field names.

**M3 — Online/exist request/response events and payloads (`SPEC!B15,B16,C15,C16` vs `src/socket/types/WebSoketMessage.ts:17-18`, `src/socket/types/WebsocketReceivePayload.ts:57-65`).**
Spec deliberately distinguishes request (`CHAT_CHECK_*`) from response (`CHECK_*`). Code uses one enum value for both, adds `user` to online response, and uses `exists` instead of `status` for existence. No frontend code actually calls these events.

**M4 — `AUTH` handshake (`src/hooks/useChatSocket.ts:128-136` vs `SPEC!A1:D16`).**
Code subscribes to a string-cast event `AUTH` and sends RE_LOGIN only after receiving it. Spec has no AUTH row. `WebsocketInstance.onInitConnection` exists but is never assigned (`src/socket/useSocketConnection.ts:10` commented out, `:14-16` clears it), so no RE_LOGIN is sent directly on `onopen`. Whether the backend sends AUTH, and with what payload, is unconfirmed.

**M5 — LOGOUT envelope (`SPEC!B6` vs `src/services/chatSocketService.ts:43-45`).**
Spec frame: `{action:"onchat",data:{event:"LOGOUT"}}`. Code always builds `data:{event,data}` (`WebsocketInstance.ts:79`), producing `data:{}` for LOGOUT. Also no UI invokes `logout()`.

**M6 — SEND_CHAT response type and synthesized fields (`SPEC!C13,C14` vs `src/socket/types/WebsocketReceivePayload.ts:43`, `src/hooks/useChatSocket.ts:88-109`).**
Spec response has `name,to,mes,type` only. Code declares `{}`, then casts and injects `id = raw.id ?? Date.now()` and `createAt = raw.createAt ?? new Date().toISOString()`. Combined with the optimistic insert at `src/components/chat/index.tsx:348-368`, duplicates are likely if the server echoes. `src/store/slice/chatSlice.ts:40-46` dedups only by `id` or `createAt+mes`; no `clientId` exists in spec or code.

**M7 — `mes` used as a JSON envelope (`src/components/chat/ChatInterface.tsx:51-55`, `src/components/chat/index.tsx:34-37`, `src/services/stickerService.ts`).**
Spec describes `mes` as text (`B13`, `B14`). Code serializes `{type,content,attachment}` into `mes` for attachments/stickers. This is a frontend convention, not a documented contract.
Note: the payload shape `{type:"chat"|"sticker"|"attachment", content, attachment}` is created by `makePayload` in `src/components/chat/ChatInterface.tsx:51-55` (used by the routed `ChatBoxComponent`), and identically in the demo-only `MainChatUIComponent` at `src/components/chat/index.tsx:34-37`.

**M8 — CREATE_ROOM / JOIN_ROOM response fields and error strings (`SPEC!C8,C9` vs `src/components/room/CreateRoom.tsx:27-46`, `src/components/room/JoinRoom.tsx:26-45`).**
Spec success uses `user:[{id}]`; code expects the room-history shape and checks literal error strings `Room Exist` / `Room not found` that are not in the spec. Owner field `own` appears only in code.

**M9 — Room history ordering and timestamp semantics (`SPEC!D11,D12` silent vs `src/store/slice/chatSlice.ts:34-46,101,106`; `src/utils/DateUtil.ts:9-15`).**
Code sorts by numeric `id` ascending; untracked parallel slice reverses `chatData`, implying server returns newest-first. `DateUtil.parse` converts `"YYYY-MM-DD HH:mm:ss"` to `"…THH:mm:ss"` and treats it as local time with no timezone; optimistic messages use ISO with `Z`. Format/timezone/ordering are unconfirmed.

**M10 — Enum alias duplication (`src/socket/types/WebSoketMessage.ts:12-13`).**
`SEND_CHAT_TO_ROOM` and `SEND_CHAT_TO_PEOPLE` both equal `"SEND_CHAT"` (matches spec on the wire, but TypeScript enum aliases make response typing ambiguous: `WebSocketMessageReceive.ts:38-39`). `CHECK_USER` (`:14`) has no spec counterpart.

---

## 6. Unconfirmed items (explicit)

Every item below is `NOT CONFIRMED — NEED BACKEND CONFIRMATION`; none is answered by the Excel spec or by local backend evidence:

1. Existence/payload of an `AUTH` event and whether the client must send RE_LOGIN on socket open or only after AUTH.
2. Whether the backend echoes SEND_CHAT back to the sender; if yes, whether `id`, `createAt`, `type` are included.
3. Whether auto-reconnect is a backend-supported contract and what frame signals session expiry (close code? RE_LOGIN error? other).
4. History start page (0 or 1), page size enforcement (50 tin/trang stated in `D11`,`D12` but no explicit size parameter in `B11`,`B12`), and array ordering.
5. Exact room history response field names (`user`/`chatMess` per spec vs `userList`/`chatData`/`own`/`id` in code).
6. Error `mes` strings for CREATE_ROOM (duplicate name), JOIN_ROOM (missing room), OUT_ROOM (owner/non-member), SEND_CHAT (not in room), and whether error responses are even emitted for history/online/exist.
7. `createAt` format/timezone and whether `id` is numeric (spec shows numeric examples, no type declaration).
8. Offline recipient behavior for people messages.
9. Whether `mes` may legally contain serialized JSON (attachment/sticker feature) or needs a different channel.
10. Direct `ws://` VM2 IP URL from `D2` (no address provided).

### 6.1 Blocker thật vs phần có thể triển khai ngay

Không phải mọi điểm chưa rõ đều là lý do dừng toàn bộ dự án. Phân loại theo execution task:

**Có thể triển khai an toàn từ spec đã có bằng chứng (không chờ backend):**

| Hạng mục | Bằng chứng | Ghi chú |
|---|---|---|
| Envelope gửi/nhận `action:"onchat"` | `SPEC!B3:B16`, `C3:C16`; `WebsocketInstance.ts:79` | Code đã đúng |
| REGISTER / LOGIN request + response | `SPEC!A3:C4` | Code đã đúng |
| GET_USER_LIST array `{name,type,actionTime}`, `type 0/1` | `SPEC!C7,D7` | Code đã đúng |
| SEND_CHAT request `{type,to,mes}`, response `{name,to,mes,type}` | `SPEC!B13:B14`, `C13:C14` | Code đúng request; response type cần sửa |
| Response lịch sử: people = array, room = `{name,user,chatMess}` | `SPEC!C11,C12` | Chuẩn bị mapping được; chỉ chặn ở tên event |
| Error frame `{status:"error",event,mes}` | `SPEC!C3,C4,C5,C10,C11,C13` | Đã có type trong code |
| 50 tin/trang | `SPEC!D11,D12` | Chưa chặn ở page size, chỉ chặn ở start index |
| LOGOUT không có inner `data` | `SPEC!B6` | Code đang gửi `data:{}` — sửa được ngay |
| Online/exist response `data.status` | `SPEC!C15,C16` | Code dùng `exists` / thừa `user` — sửa được ngay |

**Blocker thật — phải hỏi backend trước khi implement (P0):**

1. Tên event lịch sử people/room: `CHAT_PEOPLE_GET_MES` (`SPEC!B11,B12`) vs `GET_ROOM_CHAT_MES`/`GET_PEOPLE_CHAT_MES` trong code.
2. Có event `AUTH` hay không, và sau reconnect client gửi `RE_LOGIN` ngay hay đợi AUTH (`SPEC!D5` vs `useChatSocket.ts:128`).
3. Backend có echo `SEND_CHAT` về sender không, và response có `id`/`createAt` không — quyết định dedup giữa optimistic update và echo.
4. Request/response event và payload thực tế của `CHECK_USER_ONLINE`/`CHECK_USER_EXIST`.
5. Chuỗi `mes` lỗi cho CREATE_ROOM / JOIN_ROOM / OUT_ROOM / SEND_CHAT.
6. Page bắt đầu 0 hay 1 và thứ tự message trả về.

Các phần không nằm trong 6 blocker trên (auth, user list, send message, error envelope, LOGOUT, online/exist response shape) có thể triển khai song song mà không vi phạm quy tắc "không bịa API".

---

## 7. Questions for Backend (ready to send)

### P0 — Blocker (must be answered before implementing T2/T3/T4/T5/T7)

| # | Question | Why frontend needs it |
|---|---|---|
| P0.1 | `FE_33.xlsx!B11/B12` both use event `CHAT_PEOPLE_GET_MES` for history, but our code sends `GET_ROOM_CHAT_MES` / `GET_PEOPLE_CHAT_MES`. Which exact event name does the deployed server accept for (a) people history and (b) room history? | We cannot wire history requests without the literal event name; changing it blindly risks empty responses. |
| P0.2 | For each history response: which event name is returned, and what is the exact `data` shape? Spec says success event `CHAT_PEOPLE_GET_MES` with `data:[messages]` for people and `data:{name,user,chatMess}` for room — is that current? Is the room error event really `GET_ROOM_CHAT_MES`? | Response mapping to Redux differs completely between `{user,chatMess}` and `{userList,chatData}`. |
| P0.3 | After a WebSocket reconnect, must the client send `RE_LOGIN` immediately on open, or does the server first emit an `AUTH` frame? If AUTH exists, give its exact event name and payload. | Our code currently waits for a string-cast `AUTH` event that is not in the spec; session restore may silently fail. |
| P0.4 | Does the server emit any `AUTH` event at all? What frame/code is sent when the 2-hour session expires (per `D5`)? | Needed to implement login/session handling and to avoid guessing an event. |
| P0.5 | Does `SEND_CHAT` echo the sent message back to the sender (room and people cases)? If yes, list the exact fields in `data` — especially `id`, `createAt`, `type`. | We already render optimistically; with an echo and no stable id/clientId, duplicate messages will appear. |
| P0.6 | Confirm the real request and response event names plus `data` fields for online/exist: spec says request `CHAT_CHECK_USER_ONLINE` / `CHAT_CHECK_USER_EXIST` → response `CHECK_USER_ONLINE` / `CHECK_USER_EXIST` with `data.status` boolean. | Our enum/types disagree and no working call site exists; online status UI cannot be built on guesses. |

### P1 — Important

| # | Question | Why frontend needs it |
|---|---|---|
| P1.1 | Does `page` start at 0 or 1? Is page size fixed at 50, and is there an explicit page-size field? | Pagination controls depend on it; code currently hardcodes page 1. |
| P1.2 | What is the exact `createAt` format and timezone (`YYYY-MM-DD HH:mm:ss` local? UTC? epoch?)? Does SEND_CHAT echo include `createAt` and `id`? | Formatting and dedup both depend on it; our parser currently assumes local time. |
| P1.3 | Give error frames for CREATE_ROOM (duplicate name), JOIN_ROOM (nonexistent room), OUT_ROOM (owner/non-member), SEND_CHAT (not in room). Are errors emitted for the two history events and the online/exist checks at all? | Error UI currently hardcodes `"Room Exist"` / `"Room not found"` without documented backing. |
| P1.4 | Confirm owner semantics: creator is owner (`D8`) and owner cannot leave (`D10`). What field marks ownership on the wire (`own`?) and is it returned by CREATE_ROOM/JOIN_ROOM/history? | Right sidebar / room controls need the owner flag. |
| P1.5 | How should attachments and stickers be transported? Spec only documents `mes` as text, but our app serializes `{type,content,attachment}` into `mes`. | Determines whether T5 can keep the current payload shape. |
| P1.6 | For people messages to an offline user: queued, dropped, or error frame? | Affects delivery feedback in the UI. |
| P1.7 | Are history messages returned newest-first or oldest-first? | Current slices sort/reverse in opposite ways. |
| P1.8 | For LOGOUT, is `data:{}` inside the event accepted, or must the `data` key be omitted entirely as in `SPEC!B6`? | Current client always emits `data:{}`. |

### P2 — Clarification

| # | Question | Why frontend needs it |
|---|---|---|
| P2.1 | Is `id` always a number? Does the room object itself have an `id`? | Code types `id:number`; spec only shows numeric examples. |
| P2.2 | Is the code-only `CHECK_USER` event obsolete? | It exists in our enum/type maps but has no spec row. |
| P2.3 | Exact success message strings (e.g. REGISTER `"Creating account successful"`, LOGOUT `"You are Logout!"`) — are they stable enough to display? | Avoid hardcoding strings that may change. |
| P2.4 | What is the direct `ws://` VM2 IP URL mentioned in `SPEC!D2` for local development? | Env currently has only a REST base URL; WS URL is hardcoded. |
| P2.5 | Any message length / rate limits or attachment size limits enforced server-side? | Needed for input validation parity. |

---

## 8. Proposed API contract for Frontend (grounded only)

Only documented or code-observed facts are included; unconfirmed parts are explicitly labelled.

### 8.1 Connection

```
URL (production, SPEC!B2): wss://chat.longapp.io.vn/chat/chat
Protocol: WebSocket over TLS (wss). SPEC!D2 also permits direct ws:// VM2 IP — address unconfirmed.

Send envelope (SPEC!B3..B16; WebsocketInstance.ts:79):
{ "action": "onchat", "data": { "event": "<EVENT>", "data": <payload> } }
  - LOGOUT exception: SPEC!B6 has no inner "data" key. Code emits data:{} — P1.8.

Receive envelope (SPEC!C3..C16; WebSocketMessageReceive.ts:13-27):
  success: { "status": "success", "event": "<EVENT>", "data": <payload> }
  error:   { "status": "error",   "event": "<EVENT>", "mes": "<message>" }

Open / auth / reconnect: NOT CONFIRMED — NEED BACKEND CONFIRMATION (P0.3, P0.4).
Session: 2 hours per SPEC!D5; expiry frame unconfirmed.
Client code has no automatic reconnect; backend support unconfirmed.
```

### 8.2 Authentication (from `SPEC!A3:D6`)

| Event | Request data | Success `data` | Error `mes` (documented) |
|---|---|---|---|
| REGISTER | `{user, pass}` | `"Creating account successful"` | `"User already exists!"` |
| LOGIN | `{user, pass}` | `{RE_LOGIN_CODE}` | `"Login error, Wrong Username or Password"` |
| RE_LOGIN | `{user, code}` | `{RE_LOGIN_CODE}` (new code) | `"Re-Login error, session expired!"` |
| LOGOUT | none (no inner `data` in spec) | `"You are Logout!"` | — |

Session storage observed in code: `localStorage.username`, `localStorage.re_login_code`
(`src/store/slice/authSlice.ts:11-19,32-56`; `src/components/authentication/Login.tsx:23-28`).
`RE_LOGIN_CODE` rotates on each successful LOGIN/RE_LOGIN (`SPEC!C4,C5`).
`AUTH` event used by code but NOT CONFIRMED (P0.4).

### 8.3 User / Room (from `SPEC!A7:D10`)

- `GET_USER_LIST` → `data: [{name, type, actionTime}]`; `type:1` = room, `type:0` = 1-1 partner (`D7`).
- `CREATE_ROOM` request `{name}` → success `data:{name, user:[{id}]}`; creator becomes owner and first member (`D8`). Duplicate-name error frame NOT CONFIRMED.
- `JOIN_ROOM` request `{name}` → success `data:{name, user:[{id}]}`. Nonexistent-room error NOT CONFIRMED.
- `OUT_ROOM` request `{name}` → success `data:{mes:"You left the room successfully!"}`; documented error `mes:"Room not found, or you are not a member (or you are the room owner)"`; owner cannot leave (`D10`).
- Code's `{id, own, userList, chatData}` variants are NOT CONFIRMED (M8).

### 8.4 History (from `SPEC!A11:D12`, pending P0.1/P0.2)

```
Request (both people and room):
{ "action":"onchat", "data": {
    "event": "CHAT_PEOPLE_GET_MES",
    "data": { "name": "<target>", "page": 1 }
} }

People success: event "CHAT_PEOPLE_GET_MES",
  data: [ {id, name, to, mes, createAt, type} ]

Room success: event "CHAT_PEOPLE_GET_MES",
  data: { name, user:[{id,name}], chatMess:[{id,name,to,mes,createAt,type}] }

Room error (as documented): event "GET_ROOM_CHAT_MES",
  mes: "Room not found or You not in room"
```
Page size 50 per page is documented (`D11`,`D12`); start index, ordering and field-name differences unconfirmed.

### 8.5 Send / Receive (from `SPEC!A13:D14`)

```
Request:
{ "action":"onchat", "data": { "event":"SEND_CHAT",
  "data": { "type":"room"|"people", "to":"<target>", "mes":"<text>" } } }

Room broadcast:   {status:"success", event:"SEND_CHAT",
                   data:{name, to, mes, type:1}}
People forward:   {status:"success", event:"SEND_CHAT",
                   data:{name, to, mes, type:0}}   (only if recipient online)
Room error:       {status:"error", event:"SEND_CHAT", mes:"You are not in this room!"}
```
Sender echo, `id`/`createAt` presence, offline behavior and attachment payload: NOT CONFIRMED (P0.5, P1.5, P1.6).

### 8.6 Online / Exist (from `SPEC!A15:D16`, pending P0.6)

```
Request online: {action:"onchat", data:{event:"CHAT_CHECK_USER_ONLINE", data:{user:"ti"}}}
Response online: {status:"success", event:"CHECK_USER_ONLINE", data:{status:true}}

Request exist: {action:"onchat", data:{event:"CHAT_CHECK_USER_EXIST", data:{user:"ti"}}}
Response exist: {status:"success", event:"CHECK_USER_EXIST", data:{status:true}}
```
Server error responses: NOT DOCUMENTED.

### 8.7 Error handling

Generic frame: `{status:"error", event, mes}` (`src/socket/types/WebSocketMessageReceive.ts:19-23`, `SPEC!C3,C4,C5,C10,C11,C13`).
Documented `mes` strings are listed in §8.2–§8.5. All other error strings observed in code are NOT CONFIRMED.

### 8.8 Message fields (spec vs code)

| Field | Spec | Code | Status |
|---|---|---|---|
| `id` | numeric examples only (`C11` id=101, `C12` id=55); no declared type | `number` (`src/store/slice/chatSlice.ts:11`, `WebsocketReceivePayload.ts:9,10,16,34,37`) | NOT CONFIRMED type |
| `name` | string (`C11`–`C14`) | string | MATCH |
| `to` | string (`C11`–`C14`) | string (optional in `ChatMessage`) | MATCH |
| `mes` | text (`B13`,`B14`) | string, but carries serialized JSON for attachments/stickers | MISMATCH / NOT DOCUMENTED |
| `createAt` | `"YYYY-MM-DD HH:mm:ss"` examples (`C11`,`C12`) | string; parsed as local time (`src/utils/DateUtil.ts:9-15`), optimistic ISO with `Z` (`chat/index.tsx:364`) | NOT CONFIRMED timezone |
| `type` | 0 people / 1 room (`C11`–`C14`, `D7`) | number, narrowed to 0/1 | MATCH |
| extra | `actionTime` documented (`C7`) | `own`, `userList`, `chatData`, room-level `id`, local `memberCount` | MISMATCH / NOT DOCUMENTED |

---

## 9. Dependency & impact on T1–T7

The actual T1–T7 task definitions were not present in the repository or provided files; the mapping below is inferred from the event groups named in the brief (T2/T3/T4/T5/T7) and must be re-checked against the real task sheet before scheduling.

| Task | Affected area | Impact of this audit |
|---|---|---|
| T1 | unknown | No contract finding can be mapped; no action taken. |
| T2 | Auth / session (REGISTER, LOGIN, RE_LOGIN, LOGOUT, AUTH) | Blocked by P0.3, P0.4, P1.8. Do not add/rename an AUTH handler or move RE_LOGIN to `onopen` until backend confirms who initiates re-login. Existing code stores `RE_LOGIN_CODE` in localStorage but has no reconnect path. |
| T3 | User / room (GET_USER_LIST, CREATE_ROOM, JOIN_ROOM, OUT_ROOM) | Blocked by P1.3, P1.4 and M8. Response field names and error strings differ between spec and code; routed app also miswires join to create (`chat/index.tsx:241`). |
| T4 | Chat history (GET_ROOM_CHAT_MES / GET_PEOPLE_CHAT_MES / CHAT_PEOPLE_GET_MES) | Highest risk. Blocked by P0.1, P0.2, P1.1, P1.2, P1.7. Any implementation before confirmation risks permanently wrong event names and response mapping. |
| T5 | Send / receive (SEND_CHAT, attachment/sticker payload) | Blocked by P0.5, P1.5, P1.6. Optimistic insert + possible echo needs a confirmed dedup key; spec has no `clientId` or `messageId`. |
| T6 | unknown | No contract finding can be mapped; no action taken. |
| T7 | Online / existence (CHECK_USER_ONLINE/EXIST) | Blocked by P0.6. Spec request/response names differ from code and no call site exists; must not guess event names. |

Cross-cutting: `WebsocketInstance.send` always emits an inner `data` key (M5), and response dispatch relies only on `response.event` with no envelope validation — any contract change should be verified at that single choke point.

---

## 10. Conclusion

- The API specification was read directly (`FE_33.xlsx`, both sheets) and all nine required frontend files plus supporting files were inspected.
- All events found in spec and code were tabulated in §4, with file/cell evidence.
- All mismatches are enumerated in §5; all unresolved points are explicitly labelled in §6 and §7.
- No direct backend evidence exists, so no row is marked `BACKEND CONFIRMED`.
- No source code was modified during T0. Only this report file was created.

The documentation deliverable is finished, but the contract gate is **not** passed: P0 answers are required before T2/T3/T4/T5/T7 can be implemented safely. Per the task instruction, completion must not be claimed merely because the report file exists.

**T0 STATUS: BLOCKED — BACKEND CONFIRMATION REQUIRED**
