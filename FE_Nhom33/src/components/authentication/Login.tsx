import { useEffect, useState, type SubmitEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Lock, User } from "lucide-react";
import { WebsocketInstance } from "@/socket/WebsocketInstance";
import { WebSocketEvent } from "@/socket/types/WebSoketMessage";
import { loginSuccess } from "@/store/slice/authSlice";
import { useLanguage } from "@/i18n/LanguageContext";
import type { AppDispatch } from "@/store/store";

export default function Login() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const ws = WebsocketInstance.getInstance();
    const unsubscribe = ws.subscribe(WebSocketEvent.LOGIN, (res) => {
      setLoading(false);
      if (res.status === "success") {
        localStorage.setItem("re_login_code", res.data.RE_LOGIN_CODE);
        localStorage.setItem("username", username.trim());
        dispatch(loginSuccess({
          username: username.trim(),
          reLoginCode: res.data.RE_LOGIN_CODE,
        }));
        navigate("/chat");
      } else {
        setError(t("loginFailedError"));
      }
    });
    return unsubscribe;
  }, [dispatch, navigate, t, username]);

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setError(t("loginEmptyError"));
      return;
    }

    setLoading(true);
    WebsocketInstance.getInstance().send(WebSocketEvent.LOGIN, {
      user: trimmedUser,
      pass: password,
    });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-8 shadow-md">
        <div className="flex flex-col items-center justify-center gap-1 mb-6 select-none">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600">LongChat</p>
          <h2 className="text-center text-2xl font-bold text-gray-800">{t("welcomeBack")}</h2>
          <h3 className="text-center text-sm text-gray-500">{t("loginSubtitle")}</h3>
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 select-none">
              <User className="h-4 w-4 text-gray-500" />
              {t("username")}
            </label>
            <input type="text"
              placeholder="VD: nguyenan"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm outline-none transition focus:border-indigo-600 focus:ring-1 focus:ring-indigo-100"/>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 select-none">
              <Lock className="h-4 w-4 text-gray-500" />
              {t("enterPassword")}
            </label>
            <input type="password"
              placeholder="VD: nguyenan@2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3.5 py-2 text-sm outline-none transition focus:border-indigo-600 focus:ring-1 focus:ring-indigo-100"/>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex flex-col gap-0.5">
            <button type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-lg bg-indigo-600 py-2.5 font-medium text-white transition hover:bg-indigo-700 disabled:opacity-60 cursor-pointer">
              {loading ? t("loggingIn") : t("login")}
            </button>
            <div className="mt-2 text-center text-sm text-gray-600">
              {t("noAccount")}{" "}
              <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer">
                {t("registerNow")}
              </Link>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}