# Hướng dẫn build API Upload cho LongChat

Tài liệu này mô tả đúng hợp đồng mà frontend đang gọi, cách xử lý CORS, và cách generate chữ ký Cloudinary an toàn. Đọc kỹ trước khi triển khai backend.

## 1. Luồng upload hiện tại của frontend

Frontend **không upload file trực tiếp lên backend**. Nó xin chữ ký từ backend rồi POST file thẳng tới Cloudinary:

```
Browser ──(1) GET /get-upload-url ──────────────► Backend  (xin chữ ký)
Browser ◄──(2) {signature, api_key, cloud_name, timestamp, public_id, folder}
Browser ──(3) POST api.cloudinary.com/v1_1/:cloud/:type/upload (FormData + file)
```

Endpoint thứ hai dùng cho nhiều file:

```
GET /upload/upload-multiple-attachment?folder=chat&contentType=auto&fileName=a&fileName=b
→ { result: true, signatures: [ {...}, {...} ] }   // cùng thứ tự với fileName
```

> Lưu ý: lỗi `CORS request did not succeed / status (null)` bạn gặp **không phải do thiếu header CORS**, mà do backend `http://localhost:3000` không chạy (`curl` bị connection refused). Browser gọi tới port không có server → network error, rồi gắn nhãn CORS.

## 2. Hợp đồng request/response (phải khớp chính xác)

### 2.1 `GET /get-upload-url`

Query: `folder`, `fileName`, `contentType` (`auto`).

Response:
```json
{
  "result": true,
  "signature": "...",
  "api_key": "...",
  "cloud_name": "...",
  "timestamp": 1764321600,
  "public_id": "chat/abc_123",
  "folder": "chat"
}
```
Khi lỗi: `{ "result": false }` kèm `mes` (tuỳ). Frontend chỉ cần `result: false`.

### 2.2 `GET /upload/upload-multiple-attachment`

Query: `folder`, `contentType`, nhiều `fileName` (lặp key).

Response:
```json
{ "result": true, "signatures": [ { ...như trên... }, { ... } ] }
```
**`signatures.length` phải bằng số `fileName`** — frontend kiểm tra điều kiện này.

### 2.3 Các field frontend đưa vào FormData gửi Cloudinary

Frontend lấy **mọi key** trong object signature (trừ `result`) `append` vào FormData, rồi thêm `file`. Vì vậy backend **không được trả `api_secret`** và chỉ nên trả các field cần ký.

## 3. CORS (bắt buộc)

Cho phép origin của frontend dev và production:

```js
app.use(cors({
  origin: ["http://localhost:5173", "http://localhost:5179", "https://chat.longapp.io.vn"],
  methods: ["GET", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
}))
```

- Nếu frontend dùng cookie/session, thêm `withCredentials: true` trong axios và `credentials: true` ở backend.
- Cloudinary đã cho phép CORS từ browser; bạn **không cần proxy cho Cloudinary**, chỉ cần API trả chữ ký.
- Không dùng `origin: '*'` nếu có credential.

## 4. Generate chữ ký Cloudinary (Node/Express example)

```js
import express from "express";
import cors from "cors";
import crypto from "node:crypto";

const app = express();
app.use(cors({ origin: ["http://localhost:5173"], credentials: true }));

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const API_KEY    = process.env.CLOUDINARY_API_KEY;
const API_SECRET = process.env.CLOUDINARY_API_SECRET; // TUYỆT ĐỐI không trả về client

// Cloudinary.api_sign_request: sắp xếp key, nối value bằng '=', nối api_secret, sha1
function sign(params) {
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return crypto.createHash("sha1").update(toSign + API_SECRET).digest("hex");
}

function buildSignature(folder, fileName) {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const publicId = `${folder}/${safeName.replace(/\.[^.]+$/, "")}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { timestamp, public_id: publicId, folder };

  return {
    result: true,
    signature: sign(params),   // ký đúng params sẽ được gửi lên Cloudinary
    api_key: API_KEY,
    cloud_name: CLOUD_NAME,
    timestamp,
    public_id: publicId,
    folder,
  };
}

app.get("/get-upload-url", (req, res) => {
  const { folder = "chat", fileName, contentType } = req.query;
  if (!fileName) return res.status(400).json({ result: false, mes: "Thiếu fileName" });
  res.json(buildSignature(String(folder), String(fileName)));
});

app.get("/upload/upload-multiple-attachment", (req, res) => {
  const { folder = "chat", fileName } = req.query;
  const names = Array.isArray(fileName) ? fileName : fileName ? [fileName] : [];
  if (!names.length) return res.status(400).json({ result: false, mes: "Thiếu fileName" });
  res.json({ result: true, signatures: names.map((n) => buildSignature(String(folder), String(n))) });
});

app.listen(3000, () => console.log("Upload API on :3000"));
```

### Quan trọng về chữ ký
- Các param được ký (`timestamp`, `public_id`, `folder`, ...) phải **khớp chính xác** với param frontend gửi lên Cloudinary. Frontend gửi lại toàn bộ object bạn trả, nên đừng ký thêm param nào bạn không trả.
- `cloud_name`, `api_key`, `signature` là field điều khiển, không nằm trong chuỗi ký.
- Cloudinary từ chối chữ ký nếu timestamp quá cũ hoặc param bị sửa.

## 5. Bảo mật / cần làm thêm

- **Không** trả `api_secret`, không hardcode secret trong repo. Dùng biến môi trường.
- Kiểm tra đăng nhập (middleware auth) trước khi cấp chữ ký, nếu không bất kỳ ai cũngupload được vào cloud của bạn.
- Giới hạn `folder` cho phép (`chat`, `avatar`, ...) để tránh ghi đè path khác.
- Validate extension + kích thước ở frontend (đã có `validateAttachment`) **và ở backend** (frontend có thể bị bypass).
- Rate-limit endpoint xin chữ ký.
- Cân nhắc chế độ "backend upload thay" (client POST file tới backend, backend gọi Cloudinary) nếu không muốn lộ chi tiết cloud; nhưng khi đó phải đổi luồng frontend.

## 6. Cấu hình frontend

`.env` (local, đã nằm trong `.gitignore` — không commit):
```
VITE_SERVER_URL=http://localhost:3000
```
Khi deploy, đổi sang domain API thật, ví dụ `https://api.chat.longapp.io.vn` (không có slash cuối).

Frontend đã có sẵn:
- validate file (đuôi bị cấm, size limit 10MB ảnh / 25MB video / 25MB file),
- đổi ảnh sang WebP,
- progress bar,
- субlist kết quả từng file.

Nếu backend chưa chạy, upload sẽ báo lỗi rõ ràng thay vì `AxiosError` lọt ra console (xem `src/services/storageService.ts`).
