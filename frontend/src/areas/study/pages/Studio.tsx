import { useState } from "react";
import { useTitle } from "../../../lib/useTitle";
import { DEFAULT_CHARACTER } from "../../../engine/data/characters/defaultCharacter";
import { BED_LENGTHS, CHARACTER_PARTS, DEFAULT_BED_LENGTH, PART_NAMES, bedLengthOf, bedOffset, partGuides, roomGuides, type BedLength, type CharacterPart, type CharacterSet } from "../../../engine/data/characters/layout";
import type { ItemArt } from "../../../engine/data/types";
import { PixelEditor, type PixelEntry, type RoomView } from "../components/PixelEditor";
import {
  MAX_CHARACTER_COLORS, characterSource, isDefaultCharacter, loadCharacter, parseCharacterCode, saveCharacter, validateCharacter, validatePart,
} from "../engine/character";

/**
 * Xưởng vẽ (FR-PAGE-09, PRD v6.5): người dùng tự vẽ 3 hình nhân vật trong Căn phòng — Phòng học (đầu + thân), Sân vườn
 * (đầu + thân + chân, dùng chung xích đu và ghế bãi biển), Phòng ngủ (đầu ngủ) —, dùng cho phòng của mình
 * (LocalStorage "focuspace.character.v2"), chép / dán code nhân vật. Code dán vào chỉ được đọc như dữ liệu, không chạy.
 */
const STATE_LABELS = { open: "Mắt mở", blink: "Chớp mắt", sleep: "Ngủ" };
const NOTES: Record<CharacterPart, string> = {
  study: "Ngồi ở bàn học, gồm cả tai nghe, áo, tay và cuốn sách. Hình vẽ đè lên mặt bàn; trang sách lật và nốt nhạc do phòng tự vẽ thêm.",
  garden: "Ngồi trên xích đu (đung đưa theo xích đu) và ghế bãi biển, gồm cả chân. Trang sách lật và nốt nhạc do phòng tự vẽ thêm.",
  bed: "Đầu nằm trên gối, vẽ thẳng đứng: đỉnh đầu ở trên, cằm ở dưới (về phía chăn). Trong phòng hình được xoay 90°: xem khung Như trong phòng ở phần Xem trước.",
};
const validate = (art: ItemArt, entry: PixelEntry) => validatePart(entry.key as CharacterPart, art);
const guides = (entry: PixelEntry) => partGuides(entry.key as CharacterPart);
/** Phòng ngủ: lưới vẽ đứng, khung "Như trong phòng" xoay hình 90° như engine (data/rooms/character.ts drawSleepHead), kèm gối, mép chăn. */
const BED_VIEW = { x: 266, y: 70, w: 40, h: 36 };
const roomView = (entry: PixelEntry): RoomView | null => entry.key !== "bed" ? null : {
  ...BED_VIEW,
  guides: roomGuides("bed"),
  place(c, sprite) {
    const o = bedOffset(sprite.width, sprite.height), { x, y } = CHARACTER_PARTS.bed;
    c.save();
    c.translate(x - BED_VIEW.x, y - BED_VIEW.y);
    c.rotate(Math.PI / 2);
    c.drawImage(sprite, o.x, o.y);
    c.restore();
  },
};

export default function Studio() {
  useTitle("Xưởng vẽ — FocuSpace", "Tự vẽ nhân vật của bạn từng pixel rồi dùng cho căn phòng FocuSpace.");
  const [saved, setSaved] = useState<CharacterSet>(() => loadCharacter(localStorage));
  const [len, setLen] = useState<BedLength>(() => bedLengthOf(saved));   // độ dài thân trên giường đang chọn (PRD v6.8)
  const [msg, setMsg] = useState<{ text: string; room?: boolean } | null>(null);
  const [codeErrors, setCodeErrors] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const btn = "border border-line px-3 py-1 text-sm hover:border-amber disabled:opacity-50";
  const entries: PixelEntry[] = PART_NAMES.map((p) => {
    const s = CHARACTER_PARTS[p];
    return { key: p, label: `${s.label}, ${s.width}×${s.height}`, art: saved[p], width: s.width, height: s.height, note: NOTES[p] };
  });

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Xưởng vẽ</h1>
        <p className="mt-1 text-sm text-muted">
          Vẽ lại nhân vật trong Căn phòng từng pixel. Có 3 hình: Phòng học (đầu + thân), Sân vườn (đầu + thân + chân) và Phòng ngủ
          (đầu ngủ). Bật "Đường mốc phòng" để thấy mép bàn, ván xích đu, gối… mà hình cần khớp. Bản đang vẽ tự lưu trong trình duyệt này.
        </p>
      </header>

      <PixelEditor entries={entries} draftKey="focuspace.studio.draft" pickerLabel="Hình nhân vật" stateLabels={STATE_LABELS}
        validate={validate} maxColors={MAX_CHARACTER_COLORS} guides={guides} roomView={roomView}>
        {({ artOf, setArtOf, resetAll }) => {
          const parts = Object.fromEntries(PART_NAMES.map((p) => [p, artOf(p)])) as Record<CharacterPart, ItemArt>;
          const set: CharacterSet = len === DEFAULT_BED_LENGTH ? parts : { ...parts, bedLength: len };   // độ dài mặc định không ghi
          const errors = validateCharacter(set);
          const changed = JSON.stringify(set) !== JSON.stringify(saved);
          function apply() {
            saveCharacter(localStorage, set);
            setSaved(set);
            resetAll();
            setMsg({ text: "Đã dùng cho phòng của bạn.", room: true });
          }
          async function copyCode() {
            try { await navigator.clipboard.writeText(characterSource(set)); setMsg({ text: "Đã chép code nhân vật (cả 3 hình). Dán vào ô Nhập code (ở máy này hay máy khác) để dùng lại." }); }
            catch { setCode(characterSource(set)); setMsg({ text: "Trình duyệt chặn chép tự động: code đã hiện trong ô bên dưới, bôi đen rồi Ctrl+C." }); }
          }
          function importCode() {
            const r = parseCharacterCode(code);
            if ("errors" in r) { setCodeErrors(r.errors); setMsg(null); return; }
            setCodeErrors([]);
            PART_NAMES.forEach((p) => setArtOf(p, r.character[p]));
            setLen(bedLengthOf(r.character));
            setCode("");
            setMsg({ text: 'Đã nhập code. Bấm "Dùng cho phòng của tôi" để đưa vào phòng.' });
          }
          return (
            <section aria-label="Lưu và chia sẻ" className="card grid gap-3 p-4 text-sm">
              <p data-testid="room-head">
                Căn phòng đang dùng: <b>{isDefaultCharacter(saved) ? "nhân vật mặc định" : "nhân vật của bạn"}</b>
                {changed && <span className="text-muted"> · bản đang vẽ có thay đổi chưa đưa vào phòng</span>}
              </p>
              <div role="group" aria-label="Độ dài thân trên giường" className="flex flex-wrap items-center gap-2">
                <span className="text-muted">Độ dài thân trên giường (Phòng ngủ):</span>
                {(Object.keys(BED_LENGTHS) as BedLength[]).map((l) => (
                  <button key={l} type="button" aria-pressed={l === len} onClick={() => setLen(l)}
                    className={`${btn} ${l === len ? "border-amber bg-amber text-[#2a1606]" : ""}`}>{BED_LENGTHS[l].label}</button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className={`${btn} border-amber`} disabled={errors.length > 0 || !changed} onClick={apply}>Dùng cho phòng của tôi</button>
                <button type="button" className={btn} disabled={!changed} onClick={() => { resetAll(); setLen(bedLengthOf(saved)); setMsg(null); }}>Bỏ thay đổi</button>
                <button type="button" className={btn} onClick={() => { PART_NAMES.forEach((p) => setArtOf(p, DEFAULT_CHARACTER[p])); setLen(DEFAULT_BED_LENGTH); setMsg({ text: "Đã về nhân vật mặc định trong bản đang vẽ (cả 3 hình)." }); }}>Về nhân vật mặc định</button>
                <button type="button" className={btn} disabled={errors.length > 0} onClick={() => void copyCode()}>Chép code</button>
              </div>
              <label className="grid gap-1">
                <span className="text-muted">Nhập code nhân vật (dán code đã chép từ Xưởng vẽ)</span>
                <textarea className="h-28 w-full border border-line bg-transparent p-2 font-mono text-xs" value={code} spellCheck={false}
                  onChange={(e) => setCode(e.target.value)} placeholder={'export const character: CharacterSet = { "study": … };'} />
              </label>
              <div><button type="button" className={btn} disabled={!code.trim()} onClick={importCode}>Nhập code</button></div>
              {msg && <p role="status">{msg.text}{msg.room && <> <a className="underline hover:text-amber" href="/room">Mở Căn phòng</a></>}</p>}
              {[...codeErrors, ...errors].length > 0 && (
                <ul role="alert" className="list-disc pl-5 text-danger">{[...codeErrors, ...errors].map((e) => <li key={e}>{e}</li>)}</ul>
              )}
              <p className="text-muted">Code nhân vật chứa dữ liệu cả 3 hình và độ dài thân trên giường, dùng để cất giữ hoặc mang nhân vật sang máy khác; trang chỉ đọc dữ liệu, không chạy code dán vào.</p>
            </section>
          );
        }}
      </PixelEditor>
    </main>
  );
}
