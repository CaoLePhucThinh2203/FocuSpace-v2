import { useRef } from "react";
import { useTitle } from "../../../lib/useTitle";
import { MAX_CHARACTER_COLORS } from "../engine/character";
import { GridCanvas } from "../components/pixel/canvases";
import { usePixelEditor } from "../components/pixel/usePixelEditor";
import { entryGuides, entryRoomView, useStudioCharacter, validateEntry } from "../components/useStudioCharacter";
import { FrameStrip, GuideLegend, StatePicker, Tools, Zoom } from "../components/studio/DrawTools";
import { BedLengthPicker, Palette, Preview } from "../components/studio/SidePanels";
import { Messages, TopBar } from "../components/studio/TopBar";
import { useFitCell, useWide } from "../components/studio/hooks";

/**
 * Xưởng vẽ (FR-PAGE-09, PRD v6.5): người dùng tự vẽ 3 hình nhân vật trong Căn phòng — Phòng học (đầu + thân), Sân vườn
 * (đầu + thân + chân, dùng chung xích đu và ghế bãi biển), Phòng ngủ (đầu ngủ) —, dùng cho phòng của mình
 * (LocalStorage "focuspace.character.v2"), chép / dán code nhân vật. Code dán vào chỉ được đọc như dữ liệu, không chạy.
 *
 * Bố cục ba cột (v6.20): thanh trên dính đầu trang (tab 3 hình, trạng thái lưu, Dùng cho phòng, menu code); cột công cụ bên
 * trái, lưới vẽ tự vừa khung ở giữa, bảng màu và xem trước bên phải. Điện thoại: công cụ thành thanh ở đáy màn hình, bảng màu
 * và xem trước xếp dưới lưới. Logic trình vẽ ở components/pixel/usePixelEditor.ts, phần lưu ở components/useStudioCharacter.ts.
 */
export default function Studio() {
  useTitle("Xưởng vẽ — FocuSpace", "Tự vẽ nhân vật của bạn từng pixel rồi dùng cho căn phòng FocuSpace.");
  const studio = useStudioCharacter();
  const ed = usePixelEditor({
    entries: studio.entries, draftKey: "focuspace.studio.draft", validate: validateEntry,
    maxColors: MAX_CHARACTER_COLORS, guides: entryGuides, roomView: entryRoomView,
  });
  const act = studio.actions(ed);
  const box = useRef<HTMLDivElement>(null);
  const fit = useFitCell(box, ed.entry.width, ed.entry.height);
  const wide = useWide();

  return (
    <main className="pb-16 lg:pb-0">
      <header className="mx-auto flex max-w-7xl flex-wrap items-baseline gap-x-3 gap-y-1 px-4 pt-4 pb-2">
        <h1 className="font-display text-xl font-bold">Xưởng vẽ</h1>
        <p className="text-sm text-muted">Vẽ lại nhân vật trong Căn phòng từng pixel. Bản đang vẽ tự lưu trong trình duyệt này.</p>
      </header>
      <TopBar ed={ed} studio={studio} act={act} compact={!wide} />
      <div className="mx-auto grid max-w-7xl gap-4 px-4 py-4 lg:grid-cols-[auto_minmax(0,1fr)_19rem]">
        <div className={wide ? "card sticky top-32 self-start p-1" : "fixed inset-x-0 bottom-0 z-40 overflow-x-auto border-t border-line bg-panel/95 px-2 py-1.5 backdrop-blur-[6px]"}>
          <Tools ed={ed} vertical={wide} />
        </div>

        <section aria-label="Lưới vẽ" className="card grid min-w-0 content-start gap-3 p-3">
          <Messages studio={studio} act={act} ed={ed} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatePicker ed={ed} />
            <Zoom fit={fit} />
          </div>
          <div ref={box} className="flex max-h-[62dvh] min-h-64 overflow-auto bg-deep lg:h-[calc(100dvh-20rem)] lg:max-h-none"
            style={wide ? undefined : { aspectRatio: `${ed.entry.width} / ${ed.entry.height}` }}>
            <GridCanvas ed={ed} cell={fit.cell} className="m-auto shrink-0" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FrameStrip ed={ed} up />
            <span className="font-digit text-xs text-muted" data-testid="hover">{ed.hover ? `x ${ed.hover[0]}, y ${ed.hover[1]}` : ""}</span>
          </div>
          <GuideLegend ed={ed} />
        </section>

        <aside className="grid content-start gap-4">
          <section aria-label="Bảng màu" className="card grid gap-3 p-4">
            <h2 className="font-display font-bold">Bảng màu</h2>
            <Palette ed={ed} />
          </section>
          <section aria-label="Xem trước" className="card grid gap-3 p-4">
            <h2 className="font-display font-bold">Xem trước</h2>
            <Preview ed={ed} />
            {ed.entry.key === "bed" && <BedLengthPicker studio={studio} />}
            {ed.entry.note && <p className="text-xs text-muted">{ed.entry.note}</p>}
          </section>
        </aside>
      </div>
    </main>
  );
}
