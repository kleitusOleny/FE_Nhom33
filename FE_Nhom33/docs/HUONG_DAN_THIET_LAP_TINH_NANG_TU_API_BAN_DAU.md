# Tài Liệu Hướng Dẫn Thiết Lập Toàn Bộ Tính Năng Từ API Ban Đầu (`Final`)

Tài liệu này mô tả chi tiết cách dự án **`Final`** xây dựng và thiết lập toàn bộ các tính năng chat hiện đại **chỉ dựa trên bộ WebSocket API ban đầu** trong [`WebSocket_API_Specs.md`](../../WebSocket_API_Specs.md).

---

## 1. Tổng Quan Kiến Trúc & Chiến Lược Mở Rộng

API WebSocket ban đầu tại `wss://chat.longapp.io.vn/chat/chat` chỉ cung cấp **12 event cơ bản**:
- **Xác thực:** `REGISTER`, `LOGIN`, `RE_LOGIN`, `LOGOUT`
- **Phòng & Danh sách:** `GET_USER_LIST`, `CREATE_ROOM`, `JOIN_ROOM`, `OUT_ROOM`
- **Nhắn tin:** `GET_ROOM_CHAT_MES`, `GET_PEOPLE_CHAT_MES`, `SEND_CHAT` (cho cả `room` và `people`)
- **Kiểm tra:** `CHECK_USER_ONLINE`, `CHECK_USER_EXIST`

Backend **không có** API riêng cho: reaction, reply, sticker, upload file, avatar/profile, ghim tin nhắn, lưu trữ hội thoại, trạng thái đã đọc, dịch tin nhắn, v.v.

Để thiết lập đầy đủ các tính năng trong `Final`, hệ thống sử dụng **3 chiến lược cốt lõi**:

1. **Giao thức đóng gói JSON qua `SEND_CHAT.data.mes` (Message Envelope Protocol):**
   Thay vì chỉ gửi chuỗi văn bản thuần, client serialize một object `MessageContent` thành chuỗi JSON (kèm `escapeAstral` để tránh lỗi UTF-8 4-byte) rồi gửi qua `SEND_CHAT`. Khi nhận lại từ `SEND_CHAT` hoặc lịch sử (`GET_ROOM_CHAT_MES` / `GET_PEOPLE_CHAT_MES`), client parse JSON để hiển thị đúng loại nội dung (văn bản, reply, sticker, tệp đính kèm, cập nhật hồ sơ).
2. **Lưu trữ cục bộ phía Client (`localStorage` + Redux Toolkit):**
   Các trạng thái cá nhân hóa và tương tác không có API server (ghim tin, bookmark, reaction, nháp, lưu trữ hội thoại, đánh dấu chưa đọc, nhắc hẹn, cài đặt giao diện) được lưu bền vững trong `localStorage` và đồng bộ qua Redux / `useSyncExternalStore`.
3. **Tích hợp dịch vụ bên thứ 3 & Web APIs của trình duyệt:**
   - Upload ảnh/video/tệp: **Cloudinary** (qua `VITE_SERVER_URL` hoặc chữ ký cục bộ).
   - GIF: **Giphy API**.
   - Dịch tin nhắn: **MyMemory Translation API**.
   - Xem trước liên kết (Link Preview), Thông báo Desktop (`Notification` API), Đọc văn bản (`speechSynthesis`).

---

## 2. Cấu Hình Môi Trường & Lớp Kết Nối WebSocket Cốt Lõi

### 2.1. Biến môi trường (`src/config.ts`)
- `VITE_SERVER_URL` *(bắt buộc)*: URL backend phụ trợ (dùng để lấy chữ ký upload và suy ra `wsUrl` nếu không khai báo `VITE_WS_URL`).
- `VITE_WS_URL` *(tùy chọn)*: URL WebSocket, mặc định suy ra từ `VITE_SERVER_URL` hoặc fallback về `wss://chat.longapp.io.vn/chat/chat`.
- `VITE_GIPHY_KEY` *(tùy chọn)*: API key cho tính năng tìm/gửi GIF.
- `VITE_DEMO_MODE=1` *(chế độ dev)*: Bật chế độ Demo Offline (hoặc truy cập `/login?demo`).

### 2.2. Quản lý kết nối WebSocket (`src/socket/WebsocketInstance.ts`)
Lớp `WebsocketInstance` (Singleton) bọc WebSocket gốc với các cơ chế:
- **Định dạng gói gửi chuẩn:** Mọi lệnh đều đi qua `send(event, data)` để đóng gói thành:
  ```json
  { "action": "onchat", "data": { "event": "<TEN_EVENT>", "data": { ... } } }
  ```
- **Hàng đợi ngoại tuyến (`queue`):** Nếu socket đang `CONNECTING` hoặc chưa mở, gói tin được đẩy vào `queue` và tự động xả (`flush`) ngay khi `onopen` kích hoạt.
- **Tự động kết nối lại (Exponential Backoff):** Khi `onclose` xảy ra, tự động lên lịch `connect()` lại với độ trễ tăng dần từ `1000ms` lên tối đa `30000ms`.
- **Pub/Sub theo `event`:** `subscribe(event, callback)` phân phối response từ server tới đúng handler đang lắng nghe.

### 2.3. Chuẩn hóa tên Event (`src/socket/types/WebSoketMessage.ts`)
Ánh xạ chính xác các event theo server thực tế (`WebSocket_API_Specs.md`):
- `GET_ROOM_CHAT_MES`, `GET_PEOPLE_CHAT_MES`
- `CHECK_USER_ONLINE`, `CHECK_USER_EXIST`
- `SEND_CHAT_TO_ROOM` và `SEND_CHAT_TO_PEOPLE` dùng chung giá trị `"SEND_CHAT"`.

### 2.4. Chế độ Demo Offline (`src/services/demo/DemoSocket.ts`)
Khi `VITE_DEMO_MODE=1` hoặc URL có `?demo`, `WebsocketInstance` khởi tạo `DemoSocket` thay vì `WebSocket` thật. `DemoSocket` giả lập đầy đủ phản hồi của các API ban đầu (`LOGIN`, `RE_LOGIN`, `GET_USER_LIST`, `GET_PEOPLE_CHAT_MES`, `GET_ROOM_CHAT_MES`, `SEND_CHAT`, `CREATE_ROOM`, `JOIN_ROOM`, v.v.) bằng dữ liệu mẫu trong `src/services/demo/fixtures.ts`.

---

## 3. Thiết Lập Nhóm Tính Năng Xác Thực & Phiên Làm Việc

| Tính năng | API ban đầu sử dụng | Cách thiết lập trong `Final` |
| :--- | :--- | :--- |
| **Đăng ký tài khoản** | `REGISTER` | `src/components/authentication/Register.tsx` kiểm tra hợp lệ tên người dùng (`a-zA-Z0-9_`), gửi `REGISTER` và điều hướng về `/login` khi thành công. |
| **Đăng nhập** | `LOGIN` | `src/components/authentication/Login.tsx` gửi `LOGIN`, nhận `RE_LOGIN_CODE`, lưu `username` và `re_login_code` vào `localStorage` và cập nhật `authSlice`. |
| **Tự động đăng nhập lại & Giữ phiên** | `RE_LOGIN` + Lỗi `AUTH` | Trong `src/hooks/useChatSocket.ts`, khi nhận event `"AUTH"` (`User not Login`) sau khi reconnect, client đọc `username` & `re_login_code` từ `localStorage` để gửi `RE_LOGIN`. Thành công sẽ cập nhật `RE_LOGIN_CODE` mới và gọi lại `GET_USER_LIST`. Thất bại sẽ xóa storage và chuyển về `/login`. |
| **Đăng xuất** | `LOGOUT` | `chatSocketService.logout()` gửi `LOGOUT`, xóa state trong `authSlice` & `chatSlice`, reset tracker lịch sử và chuyển về `/login`. |

---

## 4. Thiết Lập Nhóm Tính Năng Danh Sách Hội Thoại, Phòng Chat & Trạng Thái

### 4.1. Danh sách hội thoại & Prefetch lịch sử (`GET_USER_LIST`)
- Sau khi đăng nhập / `RE_LOGIN`, `useChatSocket` gọi `chatSocketService.fetchUserList()` (`GET_USER_LIST`).
- Server trả về mảng `{ name, type, actionTime }` (`type: 1` là nhóm, `type: 0` là 1-1).
- **Kỹ thuật Prefetch (`PREFETCH_LIMIT = 8`, `PREFETCH_CONCURRENCY = 3`):** Để danh sách hội thoại bên trái hiển thị ngay xem trước tin nhắn cuối và avatar/profile của bạn chat mà không bị trống, `useChatSocket` tự động gọi `GET_PEOPLE_CHAT_MES` (trang 1) ngầm cho tối đa 8 hội thoại 1-1 gần nhất.

### 4.2. Kiểm tra trạng thái Online tuần tự (`CHECK_USER_ONLINE`)
- **Vấn đề từ API ban đầu:** Response của `CHECK_USER_ONLINE` chỉ trả về `{ "status": true/false }`, **không trả về tên user** đang được kiểm tra.
- **Cách xử lý trong `Final`:** `useChatSocket.ts` dùng một hàng đợi tuần tự `onlineCheckQueueRef`. Mỗi lần chỉ gửi `CHECK_USER_ONLINE` cho phần tử đầu hàng đợi (`queue[0]`). Khi nhận response, lấy `queue.shift()` để gán trạng thái cho đúng `username` rồi mới gửi tiếp cho người kế tiếp.

### 4.3. Tìm kiếm & Mở chat 1-1 mới (`CHECK_USER_EXIST`)
- Khi người dùng nhập tên tài khoản trong thanh tìm kiếm (`src/components/leftsidebar/Search.tsx`), client gửi `CHECK_USER_EXIST`.
- Nếu `status: true`, gọi `openOrAddChatTarget` trong `chatSlice` để mở khung chat 1-1 ngay cả khi chưa từng nhắn tin trước đó.

### 4.4. Tạo, Tham gia, Rời phòng & Link mời nhóm (`CREATE_ROOM`, `JOIN_ROOM`, `OUT_ROOM`)
- **Tạo / Tham gia / Rời phòng:** Gọi trực tiếp `chatSocketService.createRoom(name)`, `joinRoom(name)`, `leaveRoom(name)` tương ứng với `CREATE_ROOM`, `JOIN_ROOM`, `OUT_ROOM`.
- **Tham gia phòng qua Link mời (`/g/:roomName` và `/join/:roomName`):**
  - Thiết lập route trong `src/route/Router.tsx` trỏ tới `src/components/room/JoinRoomByLink.tsx`.
  - Component đọc `:roomName` từ URL, kiểm tra đăng nhập (`username` + `re_login_code`), chờ WebSocket mở rồi tự động gửi `JOIN_ROOM`. Khi thành công, thêm phòng vào `chatSlice` và chuyển hướng sang `/chat`.

---

## 5. Thiết Lập Nhóm Tính Năng Nhắn Tin & Giao Thức Đóng Gói (`SEND_CHAT`)

### 5.1. Tải lịch sử & Phân trang (`GET_ROOM_CHAT_MES`, `GET_PEOPLE_CHAT_MES`)
- Server trả về tối đa **50 tin nhắn/trang**.
- `useChatSocket.ts` dùng `requestedPageTracker`, `pendingHistoryTracker` và `historyTimerTracker` (timeout `15000ms`) để ánh xạ response về đúng hội thoại (vì `GET_PEOPLE_CHAT_MES` khi rỗng không trả về tên đối phương).
- Khi cuộn lên đầu trang, gọi `fetchOlderMessages(page + 1)` và gộp qua reducer `prependOlderMessages` (loại trùng theo `message.id`).
- **Xử lý lỗi socket 1002 với Emoji 4-byte (`src/utils/astralEscape.ts`):** Server đóng kết nối (code `1002`) nếu frame WebSocket chứa ký tự UTF-8 astral (`>= U+10000`, như emoji). Hàm `escapeAstral(mes)` trong `chatSocketService.sendMessage` tự động chuyển mọi ký tự 4-byte thành chuỗi escape ASCII `\uHHHH\uHHHH` trước khi gửi.

### 5.2. Giao thức Payload `MessageContent` (`src/types/Message.ts`)
Mọi tin nhắn gửi đi từ `ChatInterface.tsx` (`makePayload`) đều được đóng gói thành chuỗi JSON đặt vào trường `mes` của `SEND_CHAT`:

```json
{
  "type": "chat | sticker | attachment | profile",
  "content": "Nội dung văn bản hoặc Markdown",
  "attachment": [
    { "url": "https://...", "name": "ten_file.png", "kind": "image | video | file" }
  ],
  "senderProfile": {
    "avatar": "https://...",
    "displayName": "Tên hiển thị"
  },
  "replyTo": {
    "id": 123,
    "name": "nguoigui",
    "preview": "Đoạn trích tin nhắn gốc"
  }
}
```
Khi nhận tin nhắn, `extractMessageContent` trong `src/components/chat/Message.tsx` parse JSON để render đúng giao diện. Nếu tin nhắn không phải JSON (từ client cũ/thô), hệ thống fallback hiển thị như `type: "chat"` bình thường (và hỗ trợ bóc tách prefix `LTFE_CHAT_V1:` nếu có).

### 5.3. Chi tiết các tính năng xây dựng trên `MessageContent`

1. **Tin nhắn văn bản, Định dạng Markdown & Thu gọn tin dài:**
   - Soạn thảo và parse Markdown qua `src/utils/markdownUtil.ts` (in đậm, nghiêng, code block, danh sách, link).
   - Tin nhắn dài tự động thu gọn kèm nút "Xem thêm / Thu gọn" trong `Message.tsx`.
2. **Trả lời tin nhắn (Reply / Quote):**
   - Khi bấm trả lời một tin nhắn, `ChatInterface` đính kèm `replyTo: { id, name, preview }` vào `MessageContent`.
   - `Message.tsx` hiển thị khối trích dẫn; khi click vào sẽ gọi `onJumpToMessage(replyTo.id)` để cuộn tới và làm nổi bật tin nhắn gốc.
3. **Chuyển tiếp tin nhắn (Forward):**
   - Lấy nội dung/attachment của tin nhắn cũ và gọi `SEND_CHAT` sang hội thoại đích được chọn.
4. **Gửi Nhãn dán (Sticker):**
   - `src/components/chat/StickerPicker.tsx` cung cấp bộ sticker SVG/emoji (tìm kiếm theo từ khóa, phân loại, lưu lịch sử dùng gần đây vào `localStorage` key `stickerHistory`).
   - Gửi qua `SEND_CHAT` với `type: "sticker"` và URL/data URI của sticker trong `attachment`.
5. **Tải lên & Gửi Ảnh / Video / Tệp đính kèm:**
   - `src/hooks/useUpload.ts` + `src/services/storageService.ts` + `src/api/storage.ts`:
     - Kiểm tra đuôi tệp bị chặn (`.exe`, `.bat`, `.sh`, ...) và giới hạn dung lượng (`UploadLimit.ts`).
     - Tự động nén/chuyển đổi ảnh sang định dạng **WebP** (`convertImageToWebp` trong `storageUtil.ts`) để tối ưu băng thông.
     - Lấy chữ ký upload từ `${VITE_SERVER_URL}/get-upload-url` (hoặc tạo chữ ký cục bộ nếu cấu hình env Cloudinary) rồi upload trực tiếp lên Cloudinary.
     - Nhận URL trả về và gửi qua `SEND_CHAT` với `type: "attachment"` và mảng `attachment: [{ url, name, kind }]`.
   - Xem ảnh phóng to toàn màn hình qua `src/components/common/ImageViewer.tsx`.
6. **Tìm & Gửi GIF (`/gif` và `GifPicker`):**
   - `src/services/giphyService.ts` gọi `https://api.giphy.com/v1/gifs/trending` hoặc `/search` bằng `VITE_GIPHY_KEY`.
   - Người dùng có thể mở `GifPicker.tsx` hoặc gõ lệnh `/gif <từ khóa>` trong khung soạn thảo. GIF được chọn sẽ gửi dưới dạng attachment ảnh động qua `SEND_CHAT`.
7. **Hồ sơ người dùng (Avatar, Tên hiển thị, Bio) không cần API Profile:**
   - `src/utils/profileUtil.ts`:
     - Khi người dùng cập nhật hồ sơ trong `AccountSettings.tsx`, client gửi một tin nhắn ẩn dạng `{ "type": "profile", "profile": { avatar, displayName, bio } }` (hoặc đính kèm `senderProfile` trong các tin nhắn chat thông thường).
     - Hàm `shouldHideMessage()` ẩn các tin nhắn `type === "profile"`, `[avatar]`, `[presence]` khỏi khung chat và file xuất.
     - `extractProfilesFromMessages()` tự động quét lịch sử tin nhắn khi tải về để trích xuất hồ sơ mới nhất của từng user, lưu vào `chatSlice.profiles` và cache trong `localStorage` (`chat_profiles_v1`).

---

## 6. Thiết Lập Nhóm Tính Năng Tương Tác & Tiện Ích Phía Client

Các tính năng dưới đây hoạt động hoàn toàn trên trình duyệt kết hợp dữ liệu tin nhắn đã tải từ API ban đầu:

| Tính năng | File triển khai chính | Cơ chế hoạt động |
| :--- | :--- | :--- |
| **Thả cảm xúc (Reactions)** | `src/utils/reactions.ts`, `Message.tsx` | Lưu map `{ [messageId]: string[] }` với 6 emoji (`👍`, `❤️`, `😂`, `😮`, `😢`, `🎉`) vào `localStorage` (`chat_reactions_v1`). |
| **Ghim tin nhắn & Ghim hội thoại** | `src/store/slice/chatSlice.ts`, `RightSideBar.tsx`, `LeftSideBar.tsx` | Lưu danh sách tin nhắn ghim theo từng hội thoại (`chat_pinned_v1`) và danh sách hội thoại ghim lên đầu (`chat_pinned_conversations_v1`). |
| **Tin nhắn đã lưu (Bookmark)** | `src/utils/bookmarks.ts`, `SharedSections.tsx` | Đánh dấu tối đa 200 tin nhắn quan trọng vào `chat_saved_messages_v1`, phát sự kiện `chat:saved-messages-changed` để panel "Đã lưu" ở sidebar phải cập nhật tức thì và hỗ trợ nhảy tới tin gốc. |
| **Gợi ý trả lời nhanh** | `src/components/chat/Message.tsx` | Hiển thị các chip phản hồi nhanh (*Ok / Đã hiểu / Để mình xem / Cảm ơn nhé*), bấm vào sẽ gửi ngay qua `SEND_CHAT`. |
| **Hẹn giờ nhắc tin nhắn** | `src/utils/reminders.ts` | Lưu lịch nhắc `{ messageId, conversationKey, fireAt }` vào `localStorage` (`message_reminders`). Bộ đếm `setInterval` mỗi 30 giây kiểm tra và bắn Toast + Desktop Notification khi đến hạn. |
| **Dịch tin nhắn (Vi ↔ En)** | `src/services/translateService.ts`, `Message.tsx` | Tự động nhận diện tiếng Việt (qua regex dấu tiếng Việt) để chọn cặp `vi|en` hoặc `en|vi`, gọi API `https://api.mymemory.translated.net/get`, cache kết quả vào bộ nhớ và `localStorage` (`msg_translate_v2_*`). |
| **Đọc tin bằng giọng nói (TTS)** | `src/utils/speech.ts`, `Message.tsx` | Loại bỏ Markdown/HTML (`stripMarkupForSpeech`) và dùng `window.speechSynthesis` (ưu tiên giọng `vi-VN`) để đọc nội dung tin nhắn. |
| **Xem trước liên kết (Link Preview)** | `src/services/linkPreviewService.ts`, `LinkPreview.tsx` | Trích xuất URL trong tin nhắn (tối đa 3 preview/tin, giới hạn 5 request đồng thời, bỏ qua URL media/Cloudinary), lấy metadata OpenGraph để hiển thị thẻ preview. |

---

## 7. Thiết Lập Nhóm Tính Năng Quản Lý Hội Thoại, Tìm Kiếm & Cài Đặt

### 7.1. Nháp tin nhắn (`src/utils/drafts.ts`)
- Lưu nội dung đang gõ theo `conversationKey` (`${type}-${name}`) vào `localStorage` (`chat_drafts_v1`).
- Tự động khôi phục khi quay lại hội thoại và hiển thị đoạn xem trước nháp ngay tại danh sách hội thoại bên trái (`LeftSideBar.tsx`).

### 7.2. Lưu trữ hội thoại (`src/store/slice/archiveSlice.ts`, `ChatFilterBar.tsx`)
- Lưu danh sách key hội thoại đã ẩn vào `chat_archived_conversations_v1`.
- Bộ lọc `ChatFilterBar` cho phép chuyển đổi giữa danh sách chính và tab "Lưu trữ" để khôi phục chỉ với 1 click.

### 7.3. Quản lý chưa đọc, Tắt thông báo & Âm thanh (`src/store/slice/unreadSlice.ts`)
- Lưu thời điểm đọc cuối của từng hội thoại (`chat_last_read_v1`), danh sách hội thoại tắt thông báo (`chat_muted_v1`), và trạng thái bật/tắt âm thanh (`chat_sound_enabled`).
- Hỗ trợ đánh dấu đã đọc, đánh dấu chưa đọc, đánh dấu tất cả đã đọc và tắt tiếng từng hội thoại.

### 7.4. Tìm kiếm tin nhắn & Kho lưu trữ Media/Link/File
- **Tìm kiếm trong hội thoại (`src/utils/searchUtil.ts`):** Lọc trên danh sách tin nhắn đã tải qua `getSearchableText()` (bỏ qua sticker/profile), highlight từ khóa và cuộn tới kết quả.
- **Kho chia sẻ (`src/components/rightsidebar/SharedSections.tsx`):** Tự động lọc các tin nhắn có `attachment` hoặc URL trong lịch sử hội thoại để gom vào các tab Ảnh/Video, Tệp và Liên kết ở Sidebar phải.

### 7.5. Xuất lịch sử hội thoại (`src/utils/exportChat.ts`)
- Xuất toàn bộ tin nhắn đang có của hội thoại ra 4 định dạng: **Markdown (`.md`)**, **JSON (`.json`)**, **Văn bản thuần (`.txt`)**, và **PDF (`.pdf`)** (tự động loại bỏ các tin nhắn hệ thống qua `shouldHideMessage`).

### 7.6. Thông báo Desktop & Giờ im lặng (`src/utils/desktopNotification.ts`, `notificationSound.ts`)
- Xin quyền `Notification.requestPermission()`, lưu cấu hình bật/tắt (`chat_desktop_notify`), ẩn nội dung nhạy cảm (`chat_hide_notify_content`), và khung giờ im lặng DND (`chat_quiet_from`, `chat_quiet_to`).
- Khi tab đang ẩn (`document.hidden`) và có tin mới từ `SEND_CHAT`, hiển thị thông báo hệ thống; click vào thông báo sẽ focus lại tab và mở đúng hội thoại.

### 7.7. Giao diện, Ngôn ngữ & Tối ưu hiển thị
- **Dark/Light Mode & Cỡ chữ:** `src/utils/themeMode.ts` (`SettingsModal.tsx` -> `ThemeSettings.tsx`, `FontSizeSettings.tsx`).
- **Màu bong bóng, Hình nền chat & Tiết kiệm dữ liệu:** `src/utils/chatAppearance.ts` lưu `chat_bubble_color`, `chat_wallpaper`, `chat_data_saver` và áp dụng qua CSS Variables (`--bubble-owner`, `--chat-wallpaper`). Chế độ tiết kiệm dữ liệu tắt tự động tải trước media/link preview.
- **Đa ngôn ngữ (i18n):** `src/i18n/LanguageContext.tsx` và `translations.ts` hỗ trợ chuyển đổi ngôn ngữ trực tiếp trong `LanguageSettings.tsx`.
- **Nhớ vị trí cuộn:** `ChatInterface.tsx` lưu vị trí cuộn theo từng hội thoại vào `chat_scroll_pos_v1:<key>`.

---

## 8. Bảng Tổng Hợp Key `localStorage` Sử Dụng Trong `Final`

| Key `localStorage` | Mục đích | Module quản lý |
| :--- | :--- | :--- |
| `username`, `re_login_code` | Lưu phiên đăng nhập & tự động `RE_LOGIN` | `Login.tsx`, `useChatSocket.ts` |
| `chat_profiles_v1` | Cache avatar, tên hiển thị, bio trích xuất từ tin nhắn | `profileUtil.ts`, `chatSlice.ts` |
| `chat_reactions_v1` | Reactions theo `messageId` | `reactions.ts` |
| `chat_pinned_v1` | Tin nhắn đã ghim theo từng hội thoại | `chatSlice.ts` |
| `chat_pinned_conversations_v1` | Danh sách hội thoại ghim lên đầu | `chatSlice.ts` |
| `chat_saved_messages_v1` | Tin nhắn đã lưu (Bookmark) | `bookmarks.ts` |
| `chat_drafts_v1` | Nội dung tin nhắn nháp theo hội thoại | `drafts.ts` |
| `chat_archived_conversations_v1` | Danh sách hội thoại đã lưu trữ | `archiveSlice.ts` |
| `chat_last_read_v1`, `chat_muted_v1`, `chat_sound_enabled` | Trạng thái chưa đọc, tắt tiếng, âm thanh | `unreadSlice.ts` |
| `message_reminders` | Lịch hẹn nhắc tin nhắn | `reminders.ts` |
| `msg_translate_v2_*` | Cache bản dịch tin nhắn | `translateService.ts` |
| `stickerHistory` | Lịch sử sticker đã dùng | `StickerPicker.tsx` |
| `chat_bubble_color`, `chat_wallpaper`, `chat_data_saver` | Màu bong bóng, hình nền, tiết kiệm dữ liệu | `chatAppearance.ts` |
| `chat_desktop_notify`, `chat_quiet_from`, `chat_quiet_to`, `chat_hide_notify_content` | Thông báo desktop, giờ im lặng, ẩn nội dung | `desktopNotification.ts` |
| `chat_scroll_pos_v1:<key>` | Vị trí cuộn của từng hội thoại | `ChatInterface.tsx` |
