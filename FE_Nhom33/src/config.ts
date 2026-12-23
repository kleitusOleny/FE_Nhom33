// Đọc biến môi trường ở một chỗ duy nhất và fail ngay lúc boot khi thiếu giá trị
// bắt buộc, thay vì lặng lẽ tạo URL kiểu "undefined/stickers".

const readEnv = (value: string | undefined) => (value ?? "").trim()

const serverUrl = readEnv(import.meta.env.VITE_SERVER_URL).replace(/\/+$/, "")

if (!serverUrl) {
  throw new Error(
    "Thiếu biến môi trường VITE_SERVER_URL. Tạo file .env từ .env.example rồi khởi động lại."
  )
}

const deriveWsUrl = (server: string) => {
  try {
    const url = new URL(server)
    const scheme = url.protocol === "https:" ? "wss:" : "ws:"
    return `${scheme}//${url.host}/chat/chat`
  } catch {
    return ""
  }
}

// ponytail: giữ nguyên giá trị prod cũ làm fallback khi không suy ra được từ
// VITE_SERVER_URL; đổi khi domain backend prod thay đổi.
const FALLBACK_WS_URL = "wss://chat.longapp.io.vn/chat/chat"

export const config = {
  serverUrl,
  wsUrl: readEnv(import.meta.env.VITE_WS_URL) || deriveWsUrl(serverUrl) || FALLBACK_WS_URL,
  giphyKey: readEnv(import.meta.env.VITE_GIPHY_KEY),
  isDev: import.meta.env.DEV,
}
