import { Link } from "react-router-dom";
import {
  ArrowRight,
  MessageCircleMore,
  Users,
  Paperclip,
  Pin,
  Share2,
  Moon,
  ShieldCheck,
  Zap,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

const features = [
  {
    icon: Zap,
    title: "Nhắn tin thời gian thực",
    description:
      "Tin nhắn được đồng bộ tức thời qua WebSocket, có trạng thái trực tuyến của từng người.",
  },
  {
    icon: Users,
    title: "Trò chuyện nhóm",
    description:
      "Tạo nhóm, thêm thành viên và mời bạn bè tham gia chỉ bằng một đường link.",
  },
  {
    icon: Paperclip,
    title: "Ảnh, video & tệp",
    description:
      "Gửi ảnh, video và tài liệu với xem trước trực tiếp, kèm bộ sưu tập media của nhóm.",
  },
  {
    icon: Pin,
    title: "Ghim quan trọng",
    description:
      "Ghim tin nhắn và cuộc trò chuyện để những nội dung quan trọng luôn ở đầu.",
  },
  {
    icon: Share2,
    title: "Chuyển tiếp nhanh",
    description:
      "Chuyển tiếp tin nhắn sang bất kỳ cuộc trò chuyện nào chỉ với vài cú nhấp.",
  },
  {
    icon: Moon,
    title: "Giao diện dễ chịu",
    description:
      "Chủ đề sáng/tối và tuỳ chỉnh cỡ chữ giúp bạn trò chuyện thoải mái hơn.",
  },
];

const steps = [
  {
    title: "Tạo tài khoản",
    description: "Đăng ký nhanh bằng tên đăng nhập và mật khẩu, không cần xác thực phức tạp.",
  },
  {
    title: "Tìm người để trò chuyện",
    description: "Tìm theo tên người dùng hoặc tạo nhóm mới và mời bạn bè bằng link.",
  },
  {
    title: "Bắt đầu trò chuyện",
    description: "Gửi tin nhắn, nhãn dán, ảnh và tệp ngay trong cửa sổ chat.",
  },
];

export default function Home() {
  return (
    <div className="h-full w-full overflow-y-auto bg-white text-gray-800 dark:bg-gray-900 dark:text-gray-100">
      <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/85 backdrop-blur dark:border-gray-800 dark:bg-gray-900/85">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <MessageCircleMore size={20} />
            </span>
            <span className="text-lg font-bold tracking-tight">LongChat</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-gray-600 sm:flex dark:text-gray-300">
            <a href="#features" className="transition hover:text-indigo-600">
              Tính năng
            </a>
            <a href="#how" className="transition hover:text-indigo-600">
              Cách dùng
            </a>
            <Link to="/about" className="transition hover:text-indigo-600">
              Giới thiệu
            </Link>
            <Link to="/privacy" className="transition hover:text-indigo-600">
              Bảo mật
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              Đăng nhập
            </Link>
            <Link
              to="/chat"
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
            >
              Mở ứng dụng
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-indigo-200/50 blur-3xl dark:bg-indigo-500/20" />
        <div className="pointer-events-none absolute top-40 -left-24 h-72 w-72 rounded-full bg-sky-200/40 blur-3xl dark:bg-sky-500/10" />

        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-16 lg:grid-cols-2 lg:items-center lg:py-24">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
              <Sparkles size={14} />
              Đồ án lập trình Frontend - Nhóm 33
            </span>
            <h1 className="mt-4 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
              Trò chuyện nhanh,
              <br />
              <span className="bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-transparent">
                kết nối bền lâu
              </span>
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-gray-600 dark:text-gray-300">
              Nhắn tin cá nhân và theo nhóm theo thời gian thực, gửi ảnh, video, tệp
              và nhãn dán trong một giao diện gọn gàng, dễ dùng.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/register"
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-500"
              >
                Bắt đầu miễn phí
                <ArrowRight size={16} />
              </Link>
              <Link
                to="/login"
                className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
              >
                Tôi đã có tài khoản
              </Link>
            </div>

            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-500 dark:text-gray-400">
              {["Không quảng cáo", "Miễn phí sử dụng", "Giao diện tiếng Việt"].map(
                (item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <CheckCircle2 size={15} className="text-emerald-500" />
                    {item}
                  </li>
                )
              )}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xl dark:border-gray-700 dark:bg-gray-800">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-3 dark:border-gray-700">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-600 to-sky-500 text-sm font-bold text-white">
                  N
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">Nhóm đồ án 33</p>
                  <p className="text-xs text-emerald-600">Đang hoạt động</p>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                <Pin size={13} />
                <span className="truncate">
                  Ghim: Họp nhóm lúc 20:00 tối nay nhé mọi người
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                <div className="max-w-[80%] rounded-2xl rounded-tl-sm bg-gray-100 px-3 py-2 text-sm dark:bg-gray-700">
                  Mọi người đã xem bản thiết kế mới chưa?
                </div>
                <div className="ml-auto max-w-[80%] rounded-2xl rounded-tr-sm bg-indigo-600 px-3 py-2 text-sm text-white">
                  Rồi, giao diện tối nhìn ổn lắm!
                </div>
                <div className="max-w-[80%] rounded-2xl rounded-tl-sm bg-gray-100 px-3 py-2 text-sm dark:bg-gray-700">
                  Mình vừa gửi thêm ảnh demo trong nhóm 📎
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-400 dark:border-gray-700">
                <span className="flex-1">Nhập tin nhắn...</span>
                <MessageCircleMore size={18} className="text-indigo-500" />
              </div>
            </div>

            <div className="absolute -bottom-5 -left-5 hidden rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium shadow-lg sm:flex sm:items-center sm:gap-2 dark:border-gray-700 dark:bg-gray-800">
              <Users size={16} className="text-indigo-600" />
              3 thành viên đang online
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-t border-gray-100 bg-gray-50/60 py-16 dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold sm:text-3xl">
              Mọi thứ bạn cần cho một cuộc trò chuyện
            </h2>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              Những tính năng được xây dựng trong đồ án, tối ưu cho việc học tập và
              làm việc nhóm.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-2xl border border-gray-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md dark:border-gray-700 dark:bg-gray-800"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                  <Icon size={20} />
                </span>
                <h3 className="mt-3 text-sm font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-500 dark:text-gray-400">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold sm:text-3xl">Bắt đầu trong 3 bước</h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {steps.map((step, index) => (
              <div
                key={step.title}
                className="rounded-2xl border border-gray-200 p-5 dark:border-gray-700"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
                  {index + 1}
                </span>
                <h3 className="mt-3 text-sm font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-500 dark:text-gray-400">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="rounded-3xl bg-gradient-to-r from-indigo-600 to-sky-500 px-6 py-10 text-center text-white sm:px-12">
          <h2 className="text-2xl font-bold sm:text-3xl">
            Sẵn sàng trò chuyện cùng nhóm của bạn?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-indigo-100">
            Tạo tài khoản và bắt đầu gửi tin nhắn đầu tiên chỉ trong vài giây.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/register"
              className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
            >
              Tạo tài khoản
            </Link>
            <Link
              to="/login"
              className="rounded-xl border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Đăng nhập
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-gray-100 py-8 dark:border-gray-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-sm text-gray-500 sm:flex-row dark:text-gray-400">
          <p>© 2025 LongChat - Đồ án Nhóm 33</p>
          <div className="flex items-center gap-4">
            <Link to="/about" className="transition hover:text-indigo-600">
              Giới thiệu
            </Link>
            <Link
              to="/privacy"
              className="flex items-center gap-1.5 transition hover:text-indigo-600"
            >
              <ShieldCheck size={15} />
              Chính sách bảo mật
            </Link>
            <Link to="/login" className="transition hover:text-indigo-600">
              Đăng nhập
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
