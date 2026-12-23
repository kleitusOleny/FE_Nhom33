import { useEffect, useState, type SubmitEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KeyRound, Lock, User } from "lucide-react";
import { checkPasswordCriteria, checkUsernameCriteria } from "./Verification";
import { WebsocketInstance } from "@/socket/WebsocketInstance";
import { WebSocketEvent } from "@/socket/types/WebSoketMessage";

export default function Register() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rePassword, setRePassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const rules = checkPasswordCriteria(password, rePassword);
  const rulesUsername = checkUsernameCriteria(username.trim());

  const isUsernameValid = rulesUsername.noSpecialChar;
  const isPasswordValid = rules.hasMinLength && rules.hasUpperLower && rules.hasSpecialChar && rules.hasNumber && rules.isMatched && rules.noSpaces;

  useEffect(() => {
    const ws = WebsocketInstance.getInstance();
    const unsubscribe = ws.subscribe(WebSocketEvent.REGISTER, (res) => {
      setLoading(false);
      if (res.status === "success") {
        navigate("/login");
      } else {
        setError(res.mes);
      }
    });
    return unsubscribe;
  }, [navigate]);

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!isPasswordValid || !isUsernameValid) {
      setError("Vui lòng đảm bảo rằng tên đăng nhập và mật khẩu đáp ứng tất cả các yêu cầu");
      return;
    }

    setLoading(true);
    WebsocketInstance.getInstance().send(WebSocketEvent.REGISTER, {
      user: username.trim(),
      pass: password,
    });
  }

  /** Một dòng yêu cầu: dấu ✓ khi đạt, gạch đầu dòng khi chưa. */
  const rule = (passed: boolean, label: string) => (
    <li className="flex items-start gap-2 text-sm select-none">
      <span
        aria-hidden="true"
        className={`w-3 shrink-0 text-center leading-5 ${passed ? "text-emerald-600" : "text-gray-400"}`}
      >
        {passed ? "✓" : "•"}
      </span>
      <span className={`leading-5 transition-colors ${passed ? "text-emerald-600" : "text-gray-600"}`}>
        {label}
      </span>
    </li>
  );

    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
        <form onSubmit={handleSubmit} className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-8 shadow-md">
          <div className="flex flex-col items-center justify-center gap-1 mb-6 select-none">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600">LongChat</p>
            <h2 className="text-center text-2xl font-bold text-gray-800">Đăng kí tài khoản</h2>
            <h3 className="text-center text-sm text-gray-500">Cùng tham gia trò chuyện với mọi người</h3>
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex flex-col gap-1.5">
                <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 select-none">
                  <User className="h-4 w-4 text-gray-500" />
                  Tên đăng nhập
                </label>
                <input type="text" 
                placeholder="VD: nguyenan_2" 
                value={username} 
                onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ""))} 
                className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm outline-none transition focus:border-indigo-600 focus:ring-1 focus:ring-indigo-100"/>
            </div>
            <ul className="mt-1 flex flex-col gap-0.5">
              {rule(rulesUsername.noSpecialChar, "Tên người dùng chỉ bao gồm chữ cái, số và dấu gạch dưới")}
            </ul>
            <div className="flex flex-col gap-0.5 mt-4">
                <div className="flex flex-col gap-1.5">
                    <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 select-none">
                      <Lock className="h-4 w-4 text-gray-500"/>Nhập mật khẩu</label>
                    <input type="password" 
                    placeholder="VD: Nguyenan@2" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value.replace(/\s+/g, ""))}
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm outline-none transition focus:border-indigo-600 focus:ring-1 focus:ring-indigo-100"/>
                </div>
                <ul className="mt-1 flex flex-col gap-0.5">
                    {rule(rules.hasMinLength, "Mật khẩu bao gồm ít nhất 8 kí tự")}
                    {rule(rules.hasUpperLower, "Mật khẩu bao gồm kí tự viết hoa, viết thường")}
                    {rule(rules.hasSpecialChar, "Mật khẩu bao gồm kí tự đặc biệt")}
                    {rule(rules.hasNumber, "Mật khẩu bao gồm số")}
                </ul>
            </div>
            <div className="flex flex-col gap-0.5 mt-4">
                <div className="flex flex-col gap-1.5">
                    <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 select-none">
                      <KeyRound className="h-4 w-4 text-gray-500"/>Nhập lại mật khẩu</label>
                    <input type="password" 
                    placeholder="VD: Nguyenan@2"
                    value={rePassword}
                    onChange={(e) => setRePassword(e.target.value.replace(/\s+/g, ""))}
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm outline-none transition focus:border-indigo-600 focus:ring-1 focus:ring-indigo-100"/>
                </div>
                <ul className="mt-1 flex flex-col gap-0.5">
                  {rule(rules.isMatched, "Phải trùng kí tự nhập mật khẩu")}
                </ul>
            </div>
            {error && (<p className="text-sm text-red-600">{error}</p>)}
            <button type="submit" disabled={loading}
              className="mt-5 w-full rounded-lg bg-indigo-600 py-2.5 font-medium text-white transition hover:bg-indigo-700 disabled:opacity-60 cursor-pointer">
              {loading ? "Đang đăng kí..." : "Đăng kí"}
            </button>
            <div className="mt-2 text-center text-sm text-gray-600">
              Đã có tài khoản?{" "}
              <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer">
                Đăng nhập ngay
              </Link>
            </div>
          </div>
        </form>
      </div>
    );
}