# Ý tưởng tính năng chat (frontend) — để đọc lại sau

Ghi chú cá nhân, **chưa commit**. Toàn bộ các mục dưới đây chỉ cần sửa frontend
(React + Redux + WebSocket hiện có), không cần backend mới.

Quy ước khi làm: mỗi tính năng = 1 commit riêng theo Conventional Commits
(`feat(chat): ...`), có test Playwright chạy thật rồi mới commit.

## Tiến độ

| Nhóm | Đã xong | Còn lại |
|---|---|---|
| Đợt 1 | 1.1, 1.3–1.5, 1.7, 1.29, 2.2, 2.5, 2.6 (đã commit trên nhánh `feat/minh`) | 1.2, 1.6 (một phần), 1.8–1.28, 1.30–1.33 |
| Đợt 2 | — | 2.1, 2.3, 2.4, 2.7–2.20 |

Đánh dấu ✅ = đã code xong và đã commit. Không còn mục nào ở trạng thái "(chưa commit)":
mọi mục ghi "đã làm" đều đã commit trên nhánh `feat/minh`.

---

# ĐỢT 1

## ✅ 1.1. Nháp tin nhắn
- Chuyển hội thoại không mất chữ đang gõ.
- Lưu `drafts[convKey]` vào localStorage, khôi phục khi mở lại hội thoại.
- Chữ nháp thay vào dòng xem trước tin cuối của hội thoại trong danh sách bên trái
  (không có nhãn "Nháp:" riêng; chỉ hội thoại 1-1 có preview, nhóm thì không).
- File: `src/components/chat/ChatInterface.tsx`, `src/components/LeftSideBar.tsx`
  (logic truyền nháp làm `lastMessageText` nằm ở `LeftSideBar.tsx:417-419`).
- Trạng thái: **đã làm** — `src/utils/drafts.ts`, `ChatInterface`, `LeftSideBar`

## 1.2. Thông báo desktop
- Tab đang ẩn mà có tin mới → `new Notification("Tin mới từ <tên>", { body })`.
- Click thông báo → focus tab + mở đúng hội thoại.
- Xin quyền `Notification.requestPermission()` trong `Settings`, có công tắc bật/tắt.
- File: `src/hooks/useChatSocket.ts`, `src/components/Settings.tsx`.
- Trạng thái: **một phần** — logic/util xong, nhưng UI nằm trong `src/components/Settings.tsx` (file chết, không ai import); cần chuyển sang `src/components/settings/SettingsModal.tsx`.

## ✅ 1.3. Lưu trữ hội thoại
- Ẩn hội thoại khỏi danh sách chính, xem trong tab "Lưu trữ", khôi phục 1 click.
- File: `src/components/LeftSideBar.tsx`, `src/components/leftsidebar/ChatFilterBar.tsx`,
  slice mới `src/store/slice/archiveSlice.ts`.
- Trạng thái: **đã làm** — `src/store/slice/archiveSlice.ts`, `ChatFilterBar`, `LeftSideBar`, `RightSideBar`

## ✅ 1.4. Xuất hội thoại
- Tải toàn bộ tin nhắn dưới dạng `.md` / `.json` / `.txt` / `.pdf` (kèm link ảnh, tệp).
- Rất tiện để đưa vào báo cáo đồ án.
- File: `src/utils/exportChat.ts` (mới), nút "Xuất" trong `ConversationToolsSection`
  (`src/components/rightsidebar/SharedSections.tsx`, ~dòng 275; render qua `UserChatInfo.tsx:104`,
  `GroupChatInfo.tsx:172`).
- Trạng thái: **đã làm** — `src/utils/exportChat.ts`, `ConversationToolsSection`

## ✅ 1.5. Tin nhắn đã lưu (bookmark)
- Khác "ghim": đánh dấu 1 tin để xem lại sau, gom theo mọi hội thoại.
- Panel "Đã lưu" trong sidebar phải, nhấp vào nhảy tới tin gốc (dùng lại `scrollToMessage`).
- File: `src/components/chat/Message.tsx`, `src/components/rightsidebar/SharedSections.tsx`.
- Trạng thái: **đã làm** — `src/utils/bookmarks.ts`, `Message`, `SavedMessagesSection`

## 1.6. Màu bong bóng + hình nền khung chat
- Preset 4–6 màu/pattern, lưu theo thiết bị, áp dụng ngay.
- File: `src/components/chat/ChatInterface.tsx`, `src/components/Settings.tsx`.
- Trạng thái: **một phần** — logic/util xong, nhưng UI nằm trong `src/components/Settings.tsx` (file chết, không ai import); cần chuyển sang `src/components/settings/SettingsModal.tsx`.
  `applyChatAppearance()` được gọi khi khởi động qua `src/utils/themeMode.ts` (`initTheme`), nên màu/hình nền đã lưu vẫn áp dụng; chỉ UI chọn không truy cập được.

## ✅ 1.7. Gợi ý trả lời nhanh
- Chọn 1 tin nhắn → hiện chip "Ok / Đã hiểu / Để mình xem", bấm là gửi.
- File: `src/components/chat/Message.tsx`, `src/components/chat/ChatInterface.tsx`.
- Trạng thái: **đã làm** — `Message` (chip Ok / Đã hiểu / Để mình xem / Cảm ơn nhé)

## 1.8. Tin nhắn thoại
- Ghi âm bằng `MediaRecorder`, upload qua `storageService`, gửi dạng attachment.
- Bong bóng có player nhỏ: play/pause, thanh tiến trình, thời lượng.
- File: `src/components/chat/ChatInterface.tsx` (nút mic), `src/components/chat/AttachmentBubble.tsx`.
- Trạng thái: **chưa làm**

## 1.9. @mention + autocomplete
- Gõ `@` trong composer → gợi ý thành viên nhóm, chèn `@tên`.
- Render `@tên` thành chip nổi bật; đánh dấu "bạn được nhắc" ở danh sách hội thoại.
- File: `src/components/chat/ChatInterface.tsx`, `src/utils/markdownUtil.ts`, `src/components/LeftSideBar.tsx`.
- Trạng thái: **chưa làm**

## 1.10. Tìm kiếm toàn bộ
- Ô search ở sidebar tìm trong **mọi** hội thoại (hiện chỉ tìm trong hội thoại đang mở).
- Kết quả nhóm theo hội thoại, nhấp để mở + nhảy tới tin.
- File: `src/components/leftsidebar/Search.tsx`, selector mới trong `src/store/slice/chatSlice.ts`.
- Trạng thái: **chưa làm**

## 1.11. Hàng chờ gửi khi offline (outbox)
- Mất mạng → tin nhắn vào outbox, hiện icon đồng hồ cạnh tin.
- Kết nối lại (đã có auto-reconnect trong `WebsocketInstance`) → tự gửi lại theo thứ tự.
- File: `src/hooks/useChatSocket.ts`, `src/store/slice/chatSlice.ts`, `src/components/chat/Message.tsx`.
- Trạng thái: **chưa làm**

## 1.12. Command palette (Ctrl+K)
- Nhảy nhanh giữa hội thoại, chạy `/gif`, `/theme`, mở Cài đặt.
- File: component mới `src/components/common/CommandPalette.tsx`, mount trong `src/App.tsx`.
- Trạng thái: **chưa làm**

## 1.13. Đọc tin bằng giọng nói (TTS)
- Nút loa trên mỗi tin nhắn, dùng `speechSynthesis` (giọng `vi-VN` nếu máy có).
- File: `src/components/chat/Message.tsx`, `src/utils/speech.ts`.
- Trạng thái: **chưa làm**

## 1.14. Avatar / ảnh bìa nhóm
- Upload ảnh nhóm (tái dùng luồng upload + `setUserProfile`).
- Hiện ở header khung chat, sidebar trái và thông tin nhóm.
- File: `src/components/rightsidebar/GroupChatInfo.tsx`, `src/store/slice/chatSlice.ts`.
- Trạng thái: **chưa làm**

## 1.15. Chọn nhiều tin nhắn
- Chế độ chọn (checkbox khi rê chuột), thanh hành động nổi:
  chuyển tiếp hàng loạt, sao chép, xoá cục bộ.
- Trạng thái: **chưa làm**

## 1.16. Gửi hẹn giờ + tin tự xoá
- Hẹn giờ gửi bằng `setTimeout` + panel quản lý các tin đang chờ.
- Tin "tự xoá sau N phút" chỉ ẩn phía client (server không hỗ trợ).
- Trạng thái: **chưa làm**

## 1.17. Chỉnh sửa / thu hồi tin nhắn
- Lưu bản gốc trong localStorage, hiện nhãn "đã chỉnh sửa" / "đã thu hồi".
- Ghi rõ trong UI là chỉ áp dụng phía bạn (do API server không hỗ trợ).
- Trạng thái: **chưa làm**

## 1.18. Ghim & gắn nhãn nâng cao
- Kéo thả sắp xếp lại danh sách ghim.
- Nhãn màu cho hội thoại 1-1 (nhóm đã có tag sẵn).
- Trạng thái: **chưa làm**

## 1.19. Bảng phím tắt + trợ giúp
- Modal `?` liệt kê phím tắt: `Ctrl+Enter` gửi, `Esc` đóng, `Ctrl+K` palette, `/gif`...
- Trạng thái: **chưa làm**

## 1.20. Điều khiển chưa đọc
- Đánh dấu hội thoại "chưa đọc" / "đã đọc hết", bộ lọc "Chỉ chưa đọc" trên sidebar.
- File: `src/store/slice/unreadSlice.ts` (mới), `src/components/LeftSideBar.tsx`, `src/components/leftsidebar/ChatFilterBar.tsx`, `UserChatItem.tsx`, `GroupChatItem.tsx`.
- Trạng thái: **chưa làm**

## 1.21. Xoá lịch sử cục bộ
- Xoá tin nhắn đã tải và cắt bớt lịch sử tải sau (cutoff/tombstone localStorage), ghi chú "chỉ xoá phía bạn".
- Nút đã tồn tại tại `src/components/rightsidebar/SharedSections.tsx:594`, trong mục "privacyAndOptions" thu gọn (nhãn `{t("deleteHistory")}`, icon `BsTrash`, `type="button"`) nhưng **không có onClick**; cần nối handler với reducer `deleteHistory` và cutoff map trong localStorage, ghi chú "chỉ xoá phía bạn".
- File: `src/store/slice/chatSlice.ts`, `src/components/rightsidebar/SharedSections.tsx`, `src/components/chat/index.tsx`, `src/components/LeftSideBar.tsx`.
- Trạng thái: **chưa làm**

## 1.22. Thao tác tin nhắn cảm ứng (mobile)
- Long-press hiện action sheet, swipe-right trả lời. Hiện tại dùng `group-hover` kém trên mobile.
- File: `src/components/chat/Message.tsx`, `src/components/chat/ChatInterface.tsx`, `src/hooks/useMessageGestures.ts` (mới).
- Trạng thái: **chưa làm**

## 1.23. Huỷ / thử lại tải tệp
- Huỷ upload đang chạy, giữ tệp chờ sau lỗi, bấm thử lại không cần chọn lại.
- Outbox 1.11 chưa cover huỷ/thử lại upload.
- File: `src/hooks/useUpload.ts`, `src/services/storageService.ts`, `src/components/chat/ChatInterface.tsx`.
- Trạng thái: **chưa làm**

## 1.24. Bộ lọc tìm kiếm nâng cao
- Lọc kết quả theo người gửi, khoảng ngày, loại nội dung: văn bản/ảnh/tệp/link.
- Mở rộng 1.10 chứ không tách biệt.
- File: `src/components/chat/ChatInterface.tsx`, `src/components/leftsidebar/Search.tsx`, `src/store/slice/chatSlice.ts`.
- Trạng thái: **chưa làm**

## 1.25. Chụp ảnh/quay video từ camera
- Dùng `getUserMedia`/`MediaRecorder`, xem trước, gửi qua luồng attachment sẵn có.
- Khác với chụp màn hình 2.9.
- File: `src/components/chat/ChatInterface.tsx`, `src/components/chat/CameraCapture.tsx` (mới).
- Trạng thái: **chưa làm**

## 1.26. Chia sẻ vị trí
- Dùng Geolocation API, gửi link OpenStreetMap/Google Maps qua payload tin nhắn thường.
- Card bản đồ có thể tái dụng link preview.
- File: `src/components/chat/ChatInterface.tsx`; tuỳ chọn `src/components/chat/LinkPreview.tsx`.
- Trạng thái: **chưa làm**

## 1.27. Quyền riêng tư thông báo + giờ im lặng
- Ẩn tên/nội dung trong desktop notification; DND theo lịch chặn toast, âm thanh, desktop alert.
- File: `src/components/Settings.tsx`, `src/hooks/useChatSocket.ts`, `src/utils/desktopNotification.ts`.
- Trạng thái: **chưa làm**

## 1.28. Giao diện riêng từng hội thoại
- Ghi đè màu bong bóng/hình nền per-chat (hiện 1.6 chỉ lưu global).
- File: `src/utils/chatAppearance.ts`, `src/components/chat/ChatInterface.tsx`, `src/components/RightSideBar.tsx`, `src/components/Settings.tsx`.
- Trạng thái: **chưa làm**

## ✅ 1.29. Thu gọn tin nhắn dài
- Clamp văn bản dài với nút "Xem thêm/Thu gọn", giữ Markdown và highlight tìm kiếm.
- File: `src/components/chat/Message.tsx`.
- Trạng thái: **đã làm**

## 1.30. Deep link hội thoại
- URL xác định hội thoại đang chọn; reload khôi phục, back/forward trình duyệt chuyển chat.
- File: `src/route/Router.tsx`, `src/components/LeftSideBar.tsx`, `src/components/chat/index.tsx`.
- Trạng thái: **chưa làm**

## 1.31. Chế độ tiết kiệm dữ liệu
- Click-to-load ảnh/video, tắt preview link metadata tự động, giảm preload media.
- File: `src/components/Settings.tsx`, `src/components/chat/AttachmentBubble.tsx`, `Message.tsx`, `LinkPreview.tsx`.
- Trạng thái: **chưa làm**

## 1.32. GIF/Sticker gần đây + yêu thích
- Lưu GIF/sticker vừa dùng và ghim. 2.7 chỉ cover emoji.
- File: `src/components/chat/GifPicker.tsx`, `StickerPicker.tsx`, `src/utils/recentMedia.ts` (mới).
- Trạng thái: **chưa làm**

## 1.33. Quốc tế hóa (i18n) thực thi
- Nối selector ngôn ngữ hiện có với chuỗi dịch thực tế. Selector hiện chỉ lưu tùy chọn, UI vẫn tiếng Việt cứng (`Settings.tsx:183-185`).
- File: `src/components/Settings.tsx`, `src/components/**/*.{ts,tsx}`, `src/i18n/*` (mới).
- Trạng thái: **chưa làm**

---

# ĐỢT 2

## 2.1. Tải tin nhắn cũ khi cuộn lên
- Hiện `useChatSocket` chỉ gọi `fetchChatHistory(..., page = 1)`; server đã hỗ trợ `page`.
- Cuộn lên đầu khung chat → tải `page + 1`, giữ nguyên vị trí cuộn (neo scroll),
  hiện "Đang tải tin nhắn cũ..." và chặn khi `messages` ngắn hơn 1 trang.
- File: `src/hooks/useChatSocket.ts`, `src/services/chatSocketService.ts`,
  `src/components/chat/ChatInterface.tsx`.

## 2.2. Phân cách ngày + vạch "Tin nhắn mới"
- Sticky "Hôm nay / Hôm qua / 12/11" giữa các nhóm tin nhắn.
- Vạch đỏ "Tin nhắn chưa đọc" đặt đúng tin đầu tiên chưa đọc (dùng `unread.lastRead` đã có).
- File: `src/components/chat/ChatInterface.tsx` (+ `src/utils/DateUtil.ts`).

## 2.3. Nút "xuống tin mới nhất"
- Khi đang cuộn lịch sử: nút nổi góc phải + badge số tin mới chưa xem.
- Bấm → cuộn xuống cuối và xoá badge.
- File: `src/components/chat/ChatInterface.tsx`.
- Hiện chỉ có auto force-scroll tại `src/components/chat/ChatInterface.tsx:204-206`; chưa có nút nổi và badge.
- Trạng thái: **chưa làm**

## 2.4. Highlight từ khoá khi tìm kiếm
- Bôi vàng phần khớp trong bong bóng; giữ highlight khi nhảy giữa các kết quả.
- File: `src/components/chat/Message.tsx`, `src/components/chat/ChatInterface.tsx`.

## 2.5. Chủ đề "Theo hệ thống"
- 3 trạng thái: Sáng / Tối / Theo hệ thống (`prefers-color-scheme`), tự đổi khi OS đổi.
- File: `src/components/Settings.tsx`, `src/App.tsx`.

## 2.6. Copy code + tô màu cú pháp
- Block ``` trong tin nhắn có nút Copy và highlight (bản nhẹ của highlight.js).
- File: `src/utils/markdownUtil.ts`, `src/components/chat/Message.tsx`.

## 2.7. Emoji gần đây + tông da
- Lưu emoji hay dùng; chọn skin tone (`emoji-picker-react` hỗ trợ sẵn).
- File: `src/components/chat/EmojiCustomPicker.tsx`.

## 2.8. Cắt/nén ảnh trước khi gửi
- Crop vuông/tỉ lệ, xoay, thanh chất lượng; tận dụng `convertImageToWebp` đã có.
- Giảm dung lượng upload lên Cloudinary.
- File: `src/components/chat/ChatInterface.tsx` (pendingFiles), `src/utils/imageEdit.ts` (mới).

## 2.9. Chụp màn hình gửi chat
- `getDisplayMedia` → chụp 1 frame → đưa vào danh sách tệp chờ gửi.
- File: component mới + `src/components/chat/ChatInterface.tsx`.

## 2.10. Tin nhắn bình chọn (poll)
- Tạo poll (câu hỏi + 2–4 lựa chọn), gửi dạng payload JSON.
- Hiển thị thanh % trong bong bóng, bỏ phiếu lưu cục bộ, hiện tổng số phiếu.
- File: `src/components/chat/Message.tsx`, `src/components/chat/ChatInterface.tsx`,
  `src/store/slice/pollSlice.ts` (mới).

## 2.11. Dịch tin nhắn
- Nút "Dịch" trên bong bóng → gọi API free (LibreTranslate / MyMemory) → hiện bản dịch,
  gập lại được, cache theo `messageId + ngôn ngữ`.
- File: `src/components/chat/Message.tsx`, `src/services/translateService.ts` (mới).

## 2.12. Nhắc lại tin nhắn
- Chọn "Nhắc tôi sau 15' / 1h" → toast + Notification, đánh dấu tin đã nhắc.
- File: `src/components/chat/Message.tsx`, `src/utils/reminders.ts` (mới).

## 2.13. Trung tâm thông báo
- Panel gom: tin mới, bạn được nhắc, bạn được trả lời; click để nhảy tới tin.
- File: component mới + `src/components/LeftSideBar.tsx`.

## 2.14. Slideshow trong trình xem ảnh
- Tự chuyển ảnh mỗi 3 giây, có nút play/pause.
- File: `src/components/common/ImageViewer.tsx`.

## 2.15. Chặn / báo cáo người dùng (cục bộ)
- Ẩn hội thoại bị chặn, banner "đã chặn"; báo cáo lưu JSON để demo moderation.
- File: `src/components/rightsidebar/UserChatInfo.tsx`, `src/store/slice/chatSlice.ts`.

## 2.16. Ảo hoá danh sách tin nhắn
- `react-window` hoặc tự viết cửa sổ hoá cho hội thoại hàng nghìn tin.
- File: `src/components/chat/ChatInterface.tsx`.

## 2.17. Mobile: drawer cho sidebar phải
- Hiện thanh phải chiếm 320px cố định → mobile chuyển thành drawer + gesture đóng.
- File: `src/route/Layout.tsx`, `src/components/RightSideBar.tsx`.

## 2.18. Accessibility pass
- `aria-live` cho tin mới, focus trap cho modal, điều hướng bàn phím trong danh sách hội thoại,
  tôn trọng `prefers-reduced-motion`.
- File: nhiều component.

## 2.19. Skeleton + Error boundary
- Khung xương khi tải danh sách/tin nhắn; bọc từng panel để lỗi 1 chỗ không trắng cả app.
- File: `src/components/LeftSideBar.tsx`, `src/components/chat/ChatInterface.tsx`, `src/App.tsx`.

## 2.20. Bộ test Vitest cho utils
- `markdownUtil`, `unreadUtil`, `reactions`, `linkPreviewService` — không phải tính năng
  nhưng rất đáng cho đồ án.
- File: `src/utils/*.test.ts`.

---

# Ngoài kế hoạch — đã làm thêm (commit trên nhánh feat/minh)

## Xuất hội thoại PDF
- `buildPdfHtml` + `window.print()`, escape HTML chống injection, không thêm dependency; nút PDF nằm trong `ConversationToolsSection`.
- File: `src/utils/exportChat.ts`, `src/components/rightsidebar/SharedSections.tsx`.

## Banner trạng thái kết nối + exponential backoff
- Backoff 1→2→4→8→16→30s, reset khi mở lại; state `online|connecting|offline` lấy từ socket readyState + `navigator.onLine`.
- File: `src/socket/WebsocketInstance.ts`, `src/hooks/useChatSocket.ts`, `src/components/common/ConnectionBanner.tsx` (mount ở `src/App.tsx`).

## Gộp tin nhắn liên tiếp cùng người gửi (5 phút)
- Tin liền nhau cùng người gửi trong 5 phút gộp thành 1 khối, không lặp avatar/tên.
- File: `src/components/chat/Message.tsx` (prop `isGrouped`), `src/components/chat/ChatInterface.tsx`.

## Nhớ vị trí cuộn từng hội thoại
- Lưu vị trí cuộn theo từng hội thoại vào localStorage, mở lại đúng chỗ đang đọc.
- File: `src/components/chat/ChatInterface.tsx`.

Ghi chú: paste/kéo-thả tệp đã có sẵn từ trước, **không phải** việc mới trong đợt này.

---

# Thứ tự ưu tiên đề xuất

## Đợt 1
1. Nháp tin nhắn (nhỏ, hữu ích ngay).
2. Thông báo desktop (nối liền unread + âm thanh đã có).
3. Xuất hội thoại Markdown/JSON (tiện cho báo cáo).
4. Tin nhắn thoại (tính năng "wow" nhất, không cần backend).
5. Tìm kiếm toàn bộ + Ctrl+K.

## Đợt 2
1. Tải tin nhắn cũ khi cuộn lên — lỗ hổng thật, server đã sẵn sàng.
2. Phân cách ngày + vạch "Tin nhắn mới" — chi phí thấp, cảm giác app "xịn" ngay.
3. Cắt/nén ảnh trước khi gửi — tận dụng `convertImageToWebp` đã có.
4. Tin nhắn bình chọn (poll) — điểm nhấn demo, thuần frontend.
5. Dịch tin nhắn — một nút bấm, ai xem demo cũng ấn thử.

---

# Việc còn tồn

- `src/components/Settings.tsx` là file chết (0 import) → tính năng 1.2 và 1.6 trông như "đã xong" nhưng người dùng không bật/chỉnh được. Nên chuyển UI sang `settings/SettingsModal.tsx` rồi xoá file cũ.
- Sau khi quét source, thực trạng là **11 mục xong** (1.1, 1.3, 1.4, 1.5, 1.7, 1.29, 1.33, 2.2, 2.5, 2.6 + 4 tính năng ngoài doc), **8 mục làm dở** (1.2, 1.6, 1.10, 1.20, 1.23, 1.27, 1.32, 2.4), **33 mục chưa làm**. (2.7 và 2.8 nằm trong nhóm dở thực tế — ghi chú riêng nếu cần.)
- ~~`npm run build` fail vì 4 component legacy~~ → **đã xử lý** ở commit
  `2eba337 chore: xoá component legacy không còn dùng gây lỗi build`.
  Đã xoá: `room/CreateRoom.tsx`, `room/JoinRoom.tsx`, `room/RoomMenu.tsx`,
  `common/DisplayAttachment.tsx` (không nơi nào import, đã được thay bằng
  `LeftSideBar` + `GroupChatInfo`, `RoomMenuBar`, `ImageViewer`).
- `npm run build` hiện **pass** (`tsc -b` + `vite build`), `npm run lint` 0 error
  (5 warning cũ ở `ChatToolBar`, `WebSoketMessage`).
- `MainChatUIComponent` trong `src/components/chat/index.tsx` là component chat kiểu cũ,
  **không được route tới** (Router dùng `ChatBoxComponent`) — có thể xoá cùng
  `ChatMenuBar`, `ChatSideBar`, `RoomMenuBar` nếu muốn dọn tiếp.
- Backend `chat.longapp.io.vn` trả **HTTP 521** (Cloudflare origin down) → chưa test được luồng chat
  thật: login, WebSocket, các tính năng phía sau đăng nhập.
- Quy ước "mỗi tính năng có test Playwright chạy thật" ở đầu doc **chưa từng tồn tại**:
  `package.json` không có playwright, không có `playwright.config.*`, không có thư mục `tests/`.
  7 tính năng Đợt 1 không có test nào.
- Warning lint mới sau đợt này: `src/components/chat/ChatInterface.tsx:256` (`Date` gọi trong render),
  `:273-274` (đọc ref trong render) — không phải lỗi.
- Hai bộ Redux song song: `src/store/slice` (mới) và `src/redux/slices` (legacy, ~15 slice) — nên dọn.
