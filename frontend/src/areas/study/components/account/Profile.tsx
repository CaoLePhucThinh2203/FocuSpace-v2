import { useState, type FormEvent } from "react";
import { errorMessage } from "../../../../lib/api";
import { useAuth } from "../../../../store/auth";
import { Field } from "./Field";

/** Hồ sơ: đổi tên, đăng xuất, xóa tài khoản (UC.11). */
export function Profile() {
  const { user, rename, logout, deleteAccount } = useAuth();
  const [name, setName] = useState(user!.displayName);
  const [msg, setMsg] = useState("");
  const [nameErr, setNameErr] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const [pw, setPw] = useState("");
  const [delErr, setDelErr] = useState("");

  async function saveName(e: FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (!n || n.length > 40) { setNameErr(n ? "Tên hiển thị tối đa 40 ký tự." : "Tên hiển thị không được để trống."); return; }
    setNameErr("");
    try { await rename(n); setMsg("Đã lưu tên mới."); } catch (err) { setNameErr(errorMessage(err)); }
  }
  async function doDelete(e: FormEvent) {
    e.preventDefault();
    try { await deleteAccount(pw); } catch (err) { setDelErr(errorMessage(err)); }
  }

  return (
    <section className="grid gap-6" aria-labelledby="h-profile">
      <h2 id="h-profile" className="flex min-h-9 items-center font-display text-xl font-bold">Hồ sơ</h2>
      <div className="card grid gap-1 p-4">
        <p className="text-xs text-muted">Email</p><p>{user!.email}</p>
        <p className="mt-2 text-xs text-muted">Ngày tạo</p><p>{new Date(user!.createdAt).toLocaleDateString("vi-VN")}</p>
      </div>
      <form className="card grid gap-3 p-4" onSubmit={saveName}>
        <Field label="Tên hiển thị" value={name} onChange={(v) => { setName(v); setMsg(""); }} error={nameErr} />
        {msg && <p className="text-xs text-ok">{msg}</p>}
        <button className="btn btn-primary w-fit">Lưu</button>
      </form>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn" onClick={() => void logout()}>Đăng xuất</button>
        <button type="button" className="btn btn-danger" onClick={() => setConfirmDel(true)}>Xóa tài khoản</button>
      </div>
      {confirmDel && (
        <div role="dialog" aria-modal="true" aria-labelledby="del-title" className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4">
          <form className="card grid w-full max-w-sm gap-4 p-6" onSubmit={doDelete}>
            <h2 id="del-title" className="font-display text-xl font-bold text-danger">Xóa tài khoản?</h2>
            <p className="text-muted">Tài khoản và căn phòng lưu trên máy chủ sẽ bị xóa vĩnh viễn.</p>
            <Field label="Nhập mật khẩu để xác nhận" type="password" value={pw} onChange={setPw} error={delErr} autoComplete="current-password" />
            <div className="flex justify-end gap-2">
              <button type="button" className="btn" onClick={() => { setConfirmDel(false); setPw(""); setDelErr(""); }}>Hủy</button>
              <button className="btn btn-danger" disabled={!pw}>Xóa vĩnh viễn</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
