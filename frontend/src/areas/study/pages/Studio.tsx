import { useRef, useState } from "react";
import { useTitle } from "../../../lib/useTitle";
import { DEFAULT_HEAD } from "../../../engine/data/characters/head";
import type { ItemArt } from "../../../engine/data/types";
import { PixelEditor } from "../components/PixelEditor";
import { HEAD_SIZE, headSource, isDefaultHead, loadHead, parseHeadFile, saveHead, validateHead } from "../engine/character";

/**
 * Xưởng vẽ (FR-PAGE-09): người dùng tự vẽ đầu nhân vật trong Căn phòng (mắt mở, chớp mắt, ngủ), dùng cho phòng của mình
 * (LocalStorage "focuspace.character.v1"), xuất / nhập file .ts. File chỉ được đọc như dữ liệu, không chạy code.
 */
const STATE_LABELS = { open: "Mắt mở", blink: "Chớp mắt", sleep: "Ngủ (Phòng ngủ)" };
const validate = (art: ItemArt) => validateHead(art);

export default function Studio() {
  useTitle("Xưởng vẽ — FocuSpace", "Tự vẽ nhân vật của bạn từng pixel rồi dùng cho căn phòng FocuSpace.");
  const [saved, setSaved] = useState<ItemArt>(() => loadHead(localStorage));
  const [msg, setMsg] = useState<{ text: string; room?: boolean } | null>(null);
  const [fileErrors, setFileErrors] = useState<string[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const btn = "border border-line px-3 py-1 text-sm hover:border-amber disabled:opacity-50";

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Xưởng vẽ</h1>
        <p className="mt-1 text-sm text-muted">
          Vẽ lại khuôn mặt và mái tóc của nhân vật trong Căn phòng ({HEAD_SIZE.width}×{HEAD_SIZE.height} pixel). Có 3 hình: mắt mở và chớp mắt
          (Phòng học, Sân vườn), ngủ (Phòng ngủ). Tai nghe, áo và tay vẫn giữ như cũ. Bản đang vẽ tự lưu trong trình duyệt này.
        </p>
      </header>

      <PixelEditor entries={[{ key: "head", label: "Đầu nhân vật", art: saved, ...HEAD_SIZE }]} draftKey="focuspace.studio.draft"
        stateLabels={STATE_LABELS} validate={validate}>
        {({ art, errors, hasDraft, setArt, resetDraft }) => {
          function apply() {
            saveHead(localStorage, art);
            setSaved(art);
            resetDraft();
            setMsg({ text: "Đã dùng cho phòng của bạn.", room: true });
          }
          function exportFile() {
            const url = URL.createObjectURL(new Blob([headSource(art)], { type: "text/plain" }));
            const a = document.createElement("a");
            a.href = url; a.download = "nhan-vat-focuspace.ts"; a.click();
            URL.revokeObjectURL(url);
          }
          async function importFile(f: File | undefined) {
            if (!f) return;
            const r = parseHeadFile(await f.text());
            if ("errors" in r) { setFileErrors(r.errors); setMsg(null); return; }
            setFileErrors([]);
            setArt(r.art);
            setMsg({ text: `Đã mở file ${f.name}. Bấm "Dùng cho phòng của tôi" để đưa vào phòng.` });
          }
          return (
            <section aria-label="Lưu và chia sẻ" className="card grid gap-3 p-4 text-sm">
              <p data-testid="room-head">
                Căn phòng đang dùng: <b>{isDefaultHead(saved) ? "nhân vật mặc định" : "nhân vật của bạn"}</b>
                {hasDraft && <span className="text-muted"> · bản đang vẽ có thay đổi chưa đưa vào phòng</span>}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className={`${btn} border-amber`} disabled={errors.length > 0 || !hasDraft} onClick={apply}>Dùng cho phòng của tôi</button>
                <button type="button" className={btn} disabled={!hasDraft} onClick={() => { resetDraft(); setMsg(null); }}>Bỏ thay đổi</button>
                <button type="button" className={btn} onClick={() => { setArt(DEFAULT_HEAD); setMsg({ text: "Đã về nhân vật mặc định trong bản đang vẽ." }); }}>Về nhân vật mặc định</button>
                <button type="button" className={btn} disabled={errors.length > 0} onClick={exportFile}>Xuất file .ts</button>
                <button type="button" className={btn} onClick={() => fileInput.current?.click()}>Nhập file .ts</button>
                <input ref={fileInput} type="file" accept=".ts,text/plain" className="hidden" aria-label="Chọn file nhân vật"
                  onChange={(e) => { void importFile(e.target.files?.[0]); e.target.value = ""; }} />
              </div>
              {msg && <p role="status">{msg.text}{msg.room && <> <a className="underline hover:text-amber" href="/room">Mở Căn phòng</a></>}</p>}
              {[...fileErrors, ...errors].length > 0 && (
                <ul role="alert" className="list-disc pl-5 text-danger">{[...fileErrors, ...errors].map((e) => <li key={e}>{e}</li>)}</ul>
              )}
              <p className="text-muted">File .ts chỉ chứa dữ liệu hình, dùng để cất giữ hoặc mang nhân vật sang máy khác; trang chỉ đọc dữ liệu, không chạy code trong file.</p>
            </section>
          );
        }}
      </PixelEditor>
    </main>
  );
}
