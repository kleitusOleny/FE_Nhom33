import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Info,
  MessageSquare,
  Users,
  Paperclip,
  Pin,
  Share2,
  Moon,
  ShieldCheck,
} from "lucide-react";

const features = [
  { icon: MessageSquare, text: "Nhắn tin thời gian thực qua WebSocket" },
  { icon: Users, text: "Tạo nhóm, mời và tham gia bằng link" },
  { icon: Paperclip, text: "Gửi ảnh, video, tệp và nhãn dán" },
  { icon: Pin, text: "Ghim tin nhắn và ghim cuộc trò chuyện" },
  { icon: Share2, text: "Chuyển tiếp tin nhắn sang cuộc trò chuyện khác" },
  { icon: Moon, text: "Chủ đề sáng/tối và tuỳ chỉnh cỡ chữ" },
];

export default function About() {
  return (
    <div className="mx-auto flex h-full w-full max-w-3xl flex-col gap-5 overflow-y-auto p-6">
      <div>
        <Link
          to="/"
          className="mb-3 inline-flex items-center gap-1.5 text-sm text-gray-500 transition hover:text-indigo-600"
        >
          <ArrowLeft size={16} />
          Về trang chủ
        </Link>
        <h1 className="flex items-center gap-2 text-xl font-semibold text-gray-800 dark:text-gray-100">
          <Info size={20} className="text-indigo-600" />
          Về chúng tôi
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Phiên bản 1.0.0 - cập nhật ngày 30/12/2025
        </p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/60">
        <h2 className="mb-2 text-sm font-semibold text-gray-800 dark:text-gray-100">
          Ứng dụng chat nhóm 33
        </h2>
        <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
          Đây là ứng dụng chat trực tuyến được xây dựng cho đồ án môn học, cho phép
          trò chuyện cá nhân và theo nhóm theo thời gian thực. Giao diện được phát
          triển bằng React, TypeScript, Tailwind CSS, Redux Toolkit và giao tiếp với
          máy chủ chat qua WebSocket.
        </p>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/60">
        <h2 className="mb-3 text-sm font-semibold text-gray-800 dark:text-gray-100">
          Tính năng chính
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {features.map(({ icon: Icon, text }) => (
            <li
              key={text}
              className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300"
            >
              <Icon size={16} className="mt-0.5 shrink-0 text-indigo-500" />
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/60">
        <h2 className="mb-2 text-sm font-semibold text-gray-800 dark:text-gray-100">
          Công nghệ sử dụng
        </h2>
        <div className="flex flex-wrap gap-2 text-xs">
          {[
            "React 19",
            "TypeScript",
            "Vite",
            "Tailwind CSS",
            "Redux Toolkit",
            "React Router",
            "WebSocket",
            "Radix UI",
          ].map((tech) => (
            <span
              key={tech}
              className="rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-1 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300"
            >
              {tech}
            </span>
          ))}
        </div>
      </section>

      <Link
        to="/privacy"
        className="mb-4 inline-flex w-fit items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
      >
        <ShieldCheck size={16} />
        Xem chính sách bảo mật
      </Link>
    </div>
  );
}
