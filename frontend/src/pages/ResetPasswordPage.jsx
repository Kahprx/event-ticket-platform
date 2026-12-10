import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { api } from "../services/api.js";
import Brand from "../components/Brand.jsx";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (password.length < 8) return setError("Mật khẩu cần ít nhất 8 ký tự.");
    if (password !== confirmPassword) return setError("Hai mật khẩu chưa khớp.");
    setSubmitting(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      setDone(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Không đặt lại được mật khẩu. Hãy yêu cầu liên kết mới.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[0.9fr_1.1fr]">
      <aside className="hidden flex-col justify-between bg-ink-950 p-10 text-white lg:flex xl:p-14">
        <Brand variant="dark" />
        <div className="max-w-md">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">Bảo mật tài khoản</p>
          <h1 className="mt-3 font-display text-[38px] font-extrabold leading-tight">Một mật khẩu mới. Sẵn sàng cho đêm nhạc tiếp theo.</h1>
          <p className="mt-4 text-sm leading-7 text-white/60">Tạo mật khẩu riêng tư, khó đoán để giữ an toàn cho vé và thông tin tài khoản Soundpass.</p>
          <div className="mt-8 rounded-xl border border-white/10 bg-white/5 p-4 text-sm leading-6 text-white/75">
            Liên kết đặt lại chỉ sử dụng được một lần và hết hạn sau 30 phút.
          </div>
        </div>
        <p className="text-[11px] text-white/40">Soundpass · Tài khoản của bạn được bảo vệ</p>
      </aside>

      <main className="flex flex-col bg-paper px-5 py-8 sm:px-10 lg:px-14 lg:py-12">
        <div className="lg:hidden"><Brand /></div>
        <section className="mx-auto my-auto w-full max-w-md py-10">
          {done ? (
            <div className="card p-7 text-center sm:p-9">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-success text-white"><CheckCircle2 size={28} /></span>
              <h1 className="mt-5 font-display text-2xl font-extrabold text-ink-900">Mật khẩu đã được cập nhật</h1>
              <p className="mt-2 text-sm leading-6 text-muted">Bạn có thể đăng nhập Soundpass bằng mật khẩu mới ngay bây giờ.</p>
              <Link to="/login" className="btn btn-primary mt-6">Đăng nhập <ArrowRight size={15} /></Link>
            </div>
          ) : !token ? (
            <div className="card p-7 text-center sm:p-9">
              <h1 className="font-display text-2xl font-extrabold text-ink-900">Liên kết không hợp lệ</h1>
              <p className="mt-2 text-sm leading-6 text-muted">Liên kết đặt lại mật khẩu bị thiếu hoặc không hợp lệ. Hãy yêu cầu gửi liên kết mới.</p>
              <Link to="/login" className="btn btn-secondary mt-6">Quay lại đăng nhập</Link>
            </div>
          ) : (
            <div className="card p-6 sm:p-8">
              <div className="mb-7"><Brand /></div>
              <span className="inline-flex rounded-full bg-accent-soft px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-accent-dark">Khôi phục tài khoản</span>
              <h1 className="mt-4 font-display text-2xl font-extrabold text-ink-900">Tạo mật khẩu mới</h1>
              <p className="mt-2 text-sm leading-6 text-muted">Chọn mật khẩu mới có ít nhất 8 ký tự để bảo vệ tài khoản của bạn.</p>
              {error && <p role="alert" className="mt-5 rounded-lg border border-danger/25 bg-danger-soft px-3.5 py-3 text-sm text-danger">{error}</p>}
              <form onSubmit={submit} className="mt-6 space-y-4">
                <div className="field">
                  <label className="field-label" htmlFor="new-password">Mật khẩu mới</label>
                  <input id="new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} className="input" placeholder="Ít nhất 8 ký tự" />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="confirm-password">Xác nhận mật khẩu</label>
                  <input id="confirm-password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="input" placeholder="Nhập lại mật khẩu mới" />
                </div>
                <button type="submit" disabled={submitting} className="btn btn-primary btn-block btn-lg">{submitting ? "Đang cập nhật..." : "Lưu mật khẩu mới"}<ArrowRight size={16} /></button>
              </form>
              <p className="mt-5 text-center text-xs text-muted">Liên kết chỉ dùng một lần. Nếu đã hết hạn, hãy yêu cầu email mới.</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
