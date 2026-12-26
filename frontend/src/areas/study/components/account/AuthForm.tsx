import { useState, type FormEvent } from "react";
import { errorMessage } from "../../../../lib/api";
import { track } from "../../../../lib/analytics";
import { useAuth } from "../../../../store/auth";
import { Field } from "./Field";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Đăng nhập / đăng ký (UC.08). */
export function AuthForm() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [serverErr, setServerErr] = useState("");
  const [busy, setBusy] = useState(false);
  const errs = {
    email: email && !EMAIL_RE.test(email) ? "Email không đúng định dạng." : "",
    password: password && password.length < 8 ? "Mật khẩu cần ít nhất 8 ký tự." : "",
    name: mode === "register" && name.length > 40 ? "Tên hiển thị tối đa 40 ký tự." : "",
  };
  const valid = EMAIL_RE.test(email) && password.length >= 8 && (mode === "login" || (name.trim().length >= 1 && name.length <= 40));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true); setServerErr("");
    try {
      if (mode === "login") { await login(email, password); track("login"); }
      else { await register(email, password, name.trim()); track("sign_up"); }
    } catch (err) {
      setServerErr(errorMessage(err));
    } finally { setBusy(false); }
  }

  return (
    <section className="card grid gap-6 p-6">
      <div className="flex gap-2" role="tablist">
        {(["login", "register"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} className={`btn flex-1 ${mode === m ? "btn-primary" : ""}`}
            onClick={() => { setMode(m); setServerErr(""); }}>
            {m === "login" ? "Đăng nhập" : "Đăng ký"}
          </button>
        ))}
      </div>
      <form className="grid gap-4" onSubmit={submit} noValidate>
        <h1 className="font-display text-2xl font-bold">{mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}</h1>
        <Field label="Email" type="email" value={email} onChange={setEmail} error={errs.email} autoComplete="email" />
        <Field label="Mật khẩu" type="password" value={password} onChange={setPassword} error={errs.password}
          autoComplete={mode === "login" ? "current-password" : "new-password"} />
        {mode === "register" && <Field label="Tên hiển thị" value={name} onChange={setName} error={errs.name} autoComplete="nickname" />}
        {serverErr && <p role="alert" className="text-sm text-danger">{serverErr}</p>}
        <button className="btn btn-primary" disabled={!valid || busy}>{busy ? "Đang xử lý…" : mode === "login" ? "Đăng nhập" : "Đăng ký"}</button>
        <p className="text-xs text-muted">Không cần tài khoản để dùng Căn phòng. Đăng nhập để đồng bộ phòng giữa các thiết bị và xem thống kê.</p>
      </form>
    </section>
  );
}
