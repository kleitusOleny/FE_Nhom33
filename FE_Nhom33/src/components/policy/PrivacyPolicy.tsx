import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";

const sections = [
  {
    title: "1. Dữ liệu chúng tôi thu thập",
    items: [
      "Thông tin tài khoản: tên đăng nhập, mật khẩu (được mã hoá phía máy chủ), tên hiển thị, ảnh đại diện và phần giới thiệu do bạn tự nhập.",
      "Nội dung trò chuyện: tin nhắn văn bản, nhãn dán, tệp và hình ảnh bạn gửi trong các cuộc trò chuyện.",
      "Dữ liệu kỹ thuật tối thiểu: trạng thái kết nối WebSocket và thời điểm hoạt động gần nhất để hiển thị trạng thái trực tuyến.",
    ],
  },
  {
    title: "2. Mục đích sử dụng",
    items: [
      "Hiển thị và đồng bộ cuộc trò chuyện giữa các thành viên theo thời gian thực.",
      "Gợi ý liên hệ, quản lý nhóm và các tuỳ chọn cá nhân hoá như chủ đề sáng/tối, cỡ chữ.",
      "Chẩn đoán và khắc phục sự cố kết nối khi bạn gặp lỗi.",
    ],
  },
  {
    title: "3. Lưu trữ trên thiết bị",
    items: [
      "Một số tuỳ chọn được lưu trong localStorage của trình duyệt: chủ đề, cỡ chữ, danh sách cuộc trò chuyện đã ghim, tin nhắn đã ghim và bật/tắt thông báo.",
      "Bạn có thể xoá toàn bộ dữ liệu cục bộ này bằng cách xoá dữ liệu trang trong phần cài đặt trình duyệt.",
    ],
  },
  {
    title: "4. Chia sẻ dữ liệu",
    items: [
      "Chúng tôi không bán dữ liệu người dùng.",
      "Nội dung trò chuyện chỉ được hiển thị cho những người tham gia cuộc trò chuyện hoặc thành viên của nhóm tương ứng.",
      "Tệp đính kèm được lưu trên dịch vụ lưu trữ bên thứ ba nhằm mục đích phân phối nội dung.",
    ],
  },
  {
    title: "5. Quyền của bạn",
    items: [
      "Cập nhật hoặc xoá ảnh đại diện, tên hiển thị và phần giới thiệu trong phần Cài đặt.",
      "Rời khỏi nhóm bất kỳ lúc nào trong phần thông tin nhóm.",
      "Yêu cầu xoá tài khoản bằng cách liên hệ ban quản trị ứng dụng.",
    ],
  },
  {
    title: "6. Bảo mật",
    items: [
      "Kết nối giữa ứng dụng và máy chủ chat sử dụng WebSocket bảo mật (wss://).",
      "Không chia sẻ mật khẩu cho người khác và nên đăng xuất khi dùng máy tính công cộng.",
    ],
  },
];

export default function PrivacyPolicy() {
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
          <ShieldCheck size={20} className="text-indigo-600" />
          Chính sách bảo mật
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Cập nhật lần cuối: 30/12/2025
        </p>
      </div>

      <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
        Trang này giải thích những dữ liệu ứng dụng chat thu thập, cách dữ liệu
        được sử dụng và các quyền bạn có đối với dữ liệu của mình.
      </p>

      <div className="flex flex-col gap-4">
        {sections.map((section) => (
          <section
            key={section.title}
            className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800/60"
          >
            <h2 className="mb-2 text-sm font-semibold text-gray-800 dark:text-gray-100">
              {section.title}
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <p className="pb-4 text-sm text-gray-500 dark:text-gray-400">
        Mọi thắc mắc về quyền riêng tư, vui lòng liên hệ ban quản trị dự án qua
        kênh hỗ trợ của nhóm phát triển.
      </p>
    </div>
  );
}
