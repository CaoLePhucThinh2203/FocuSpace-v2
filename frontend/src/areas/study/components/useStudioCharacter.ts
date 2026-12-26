import { useMemo, useState } from "react";
import { DEFAULT_CHARACTER } from "../../../engine/data/characters/defaultCharacter";
import {
  BED_LENGTHS, CHARACTER_PARTS, DEFAULT_BED_LENGTH, PART_NAMES, bedLengthOf, bedOffset, partGuides, roomGuides,
  type BedLength, type CharacterPart, type CharacterSet,
} from "../../../engine/data/characters/layout";
import type { ItemArt } from "../../../engine/data/types";
import { characterSource, isDefaultCharacter, loadCharacter, parseCharacterCode, saveCharacter, validateCharacter, validatePart } from "../engine/character";
import type { PixelEntry, RoomView } from "./pixel/usePixelEditor";

/**
 * Cấu hình và phần lưu / chia sẻ của Xưởng vẽ (FR-PAGE-09), dùng chung cho trang /studio và các bố cục thử ở /design:
 * 3 hình nhân vật, mốc phòng, khung "Như trong phòng" của Phòng ngủ, dùng cho phòng (LocalStorage "focuspace.character.v2"),
 * chép / nhập code nhân vật (chỉ đọc như dữ liệu, không chạy).
 */
export const STATE_LABELS = { open: "Mắt mở", blink: "Chớp mắt", sleep: "Ngủ" };
const PART_NOTES: Record<CharacterPart, string> = {
  study: "Ngồi ở bàn học, gồm cả tai nghe, áo, tay và cuốn sách. Hình vẽ đè lên mặt bàn; trang sách lật và nốt nhạc do phòng tự vẽ thêm.",
  garden: "Ngồi trên xích đu (đung đưa theo xích đu) và ghế bãi biển, gồm cả chân. Trang sách lật và nốt nhạc do phòng tự vẽ thêm.",
  bed: "Đầu nằm trên gối, vẽ thẳng đứng: đỉnh đầu ở trên, cằm ở dưới (về phía chăn). Trong phòng hình được xoay 90°: xem khung Như trong phòng ở phần Xem trước.",
};
export const validateEntry = (art: ItemArt, entry: PixelEntry) => validatePart(entry.key as CharacterPart, art);
export const entryGuides = (entry: PixelEntry) => partGuides(entry.key as CharacterPart);
/** Phòng ngủ: lưới vẽ đứng, khung "Như trong phòng" xoay hình 90° như engine (data/rooms/character.ts drawSleepHead), kèm gối, mép chăn. */
const BED_VIEW = { x: 266, y: 70, w: 40, h: 36 };
export const entryRoomView = (entry: PixelEntry): RoomView | null => entry.key !== "bed" ? null : {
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
export { BED_LENGTHS, PART_NAMES, type BedLength };

interface EditorParts { artOf(key: string): ItemArt; setArtOf(key: string, next: ItemArt): void; resetAll(): void }
interface StudioMsg { text: string; room?: boolean }

export function useStudioCharacter() {
  const [saved, setSaved] = useState<CharacterSet>(() => loadCharacter(localStorage));
  const [len, setLen] = useState<BedLength>(() => bedLengthOf(saved));   // độ dài thân trên giường đang chọn (PRD v6.8)
  const [msg, setMsg] = useState<StudioMsg | null>(null);
  const [codeErrors, setCodeErrors] = useState<string[]>([]);
  const entries: PixelEntry[] = useMemo(() => PART_NAMES.map((p) => {
    const s = CHARACTER_PARTS[p];
    return { key: p, label: `${s.label}, ${s.width}×${s.height}`, art: saved[p], width: s.width, height: s.height, note: PART_NOTES[p] };
  }), [saved]);

  /** Thao tác lưu / chia sẻ trên bản đang vẽ của trình vẽ `ed`. */
  function actions(ed: EditorParts) {
    const parts = Object.fromEntries(PART_NAMES.map((p) => [p, ed.artOf(p)])) as Record<CharacterPart, ItemArt>;
    const set: CharacterSet = len === DEFAULT_BED_LENGTH ? parts : { ...parts, bedLength: len };   // độ dài mặc định không ghi
    const errors = validateCharacter(set);
    const changed = JSON.stringify(set) !== JSON.stringify(saved);
    return {
      set, errors, changed, usingDefault: isDefaultCharacter(saved),
      apply() {
        saveCharacter(localStorage, set);
        setSaved(set);
        ed.resetAll();
        setMsg({ text: "Đã dùng cho phòng của bạn.", room: true });
      },
      discard() { ed.resetAll(); setLen(bedLengthOf(saved)); setMsg(null); },
      toDefault() {
        PART_NAMES.forEach((p) => ed.setArtOf(p, DEFAULT_CHARACTER[p]));
        setLen(DEFAULT_BED_LENGTH);
        setMsg({ text: "Đã về nhân vật mặc định trong bản đang vẽ (cả 3 hình)." });
      },
      /** Chép code vào bộ nhớ tạm; trình duyệt chặn thì trả về code để trang hiện cho người dùng tự chép. */
      async copyCode(): Promise<string | null> {
        try {
          await navigator.clipboard.writeText(characterSource(set));
          setMsg({ text: "Đã chép code nhân vật (cả 3 hình). Dán vào ô Nhập code (ở máy này hay máy khác) để dùng lại." });
          return null;
        } catch {
          setMsg({ text: "Trình duyệt chặn chép tự động: code đã hiện trong hộp Code nhân vật, bôi đen rồi Ctrl+C." });
          return characterSource(set);
        }
      },
      /** Nhập code vào bản đang vẽ; true nếu đọc được. */
      importCode(code: string): boolean {
        const r = parseCharacterCode(code);
        if ("errors" in r) { setCodeErrors(r.errors); setMsg(null); return false; }
        setCodeErrors([]);
        PART_NAMES.forEach((p) => ed.setArtOf(p, r.character[p]));
        setLen(bedLengthOf(r.character));
        setMsg({ text: 'Đã nhập code. Bấm "Dùng cho phòng của tôi" để đưa vào phòng.' });
        return true;
      },
    };
  }
  return { saved, len, setLen, msg, setMsg, codeErrors, setCodeErrors, entries, actions };
}
export type Studio = ReturnType<typeof useStudioCharacter>;
export type StudioActions = ReturnType<Studio["actions"]>;
