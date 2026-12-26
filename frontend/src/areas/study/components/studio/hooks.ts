import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { fitCell } from "../../engine/pixelEdit";

/** Cỡ ô lưới vẽ: tự vừa khung `box` (theo dõi đổi cỡ), hoặc cỡ người dùng chọn bằng −/+. */
export function useFitCell(box: RefObject<HTMLElement>, w: number, h: number) {
  const [avail, setAvail] = useState<[number, number]>([600, 600]);
  const [manual, setManual] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAvail([el.clientWidth - 2, el.clientHeight - 2]));
    ro.observe(el);
    return () => ro.disconnect();
  }, [box]);
  const fit = fitCell(w, h, avail[0], avail[1], 4, 40);
  const cell = manual ?? fit;
  return {
    cell, isFit: manual === null,
    zoomIn: () => setManual(Math.min(48, cell + 2)),
    zoomOut: () => setManual(Math.max(4, cell - 2)),
    fit: () => setManual(null),
  };
}
export type Fit = ReturnType<typeof useFitCell>;

/** Màn rộng (từ 1024 px, mốc lg của Tailwind). */
export function useWide(query = "(min-width: 1024px)") {
  const [wide, setWide] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query), on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [query]);
  return wide;
}
