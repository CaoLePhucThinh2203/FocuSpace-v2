import { useState } from "react";
import { ITEM_TYPES } from "@focuspace/shared";
import { useTitle } from "../lib/useTitle";
import { ITEM_ART } from "../engine/data/items";
import { PixelEditor, type PixelEntry } from "../areas/studio/components/PixelEditor";
import { toSource } from "../areas/studio/engine/pixelEdit";

/**
 * /dev/pixel — chỉ có ở bản dev (import.meta.env.DEV). Vẽ / sửa hình đồ vật bằng trình vẽ dùng chung (PixelEditor),
 * rồi chép file TS dán đè vào engine/data/items/<mã>.ts (docs/ART-UPGRADE.md). Bản nháp: LocalStorage "focuspace.dev.pixel".
 */
const FX_NOTE: Record<string, string> = {
  tv: "nhiễu sóng trên màn hình", clock: "chữ số Pomodoro", fan: "cánh quạt quay", vinyl: "chấm sáng và cần đĩa",
};
const ENTRIES: PixelEntry[] = ITEM_TYPES.filter((t) => ITEM_ART[t.code]).map((t) => ({
  key: t.code, label: `${t.name} (${t.code}, ${t.width}×${t.height})`, art: ITEM_ART[t.code], width: t.width, height: t.height,
  note: FX_NOTE[t.code] && `Phần ${FX_NOTE[t.code]} do code vẽ đè (ITEM_FX, engine/systems/sprites.ts), không có ở đây; xem đủ ở /dev/sprites.`,
}));
// Mèo hay được sửa nhất: mở sẵn.
ENTRIES.sort((a, b) => (a.key === "cat" ? -1 : b.key === "cat" ? 1 : 0));

export default function PixelEditorPage() {
  useTitle("Vẽ đồ vật (dev) — FocuSpace", "Trang dev: vẽ và sửa hình đồ vật theo từng pixel.");
  const [msg, setMsg] = useState("");
  const btn = "border border-line px-3 py-1 text-sm hover:border-amber";

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Vẽ đồ vật (chỉ bản dev)</h1>
        <p className="mt-1 text-sm text-muted">
          Sửa hình đồ vật từng pixel, rồi chép file TS dán đè vào <code>frontend/src/engine/data/items/&lt;mã&gt;.ts</code>.
          Bản nháp tự lưu trong trình duyệt. <a className="underline hover:text-amber" href="/dev/sprites">Xem tất cả ở /dev/sprites</a>
        </p>
      </header>
      <PixelEditor entries={ENTRIES} draftKey="focuspace.dev.pixel" pickerLabel="Đồ vật">
        {({ entry, art, errors, hasDraft, resetDraft }) => {
          const source = toSource(art);
          const copy = async () => {
            try { await navigator.clipboard.writeText(source); setMsg(`Đã chép. Dán đè vào frontend/src/engine/data/items/${entry.key}.ts`); }
            catch { setMsg("Trình duyệt chặn chép tự động: bôi đen ô bên dưới rồi Ctrl+C."); }
          };
          return (
            <section aria-label="Xuất file" className="card grid gap-3 p-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display font-bold">File {entry.key}.ts</h2>
                <button type="button" className={btn} disabled={errors.length > 0} onClick={copy}>Copy ItemArt TS</button>
                <button type="button" className={btn} disabled={!hasDraft} onClick={resetDraft}>Bỏ bản nháp (về hình trong code)</button>
                {msg && <span role="status">{msg}</span>}
              </div>
              {errors.length > 0 && <ul role="alert" className="list-disc pl-5 text-danger">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
              <textarea readOnly aria-label="Nội dung file TS" data-testid="source" className="h-48 w-full border border-line bg-transparent p-2 font-mono text-xs" value={source} />
            </section>
          );
        }}
      </PixelEditor>
    </main>
  );
}
