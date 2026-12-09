/**
 * Web Worker dựng âm nền (PRD v6.16): nhận tên âm, dựng bằng bedRender.ts ở luồng phụ rồi chuyển quyền sở hữu các mảng mẫu
 * về luồng chính (không chép), nên dựng âm 0,2–1,6 giây không còn làm đứng hình. Hàng đợi, ưu tiên ở bedBuilder.ts.
 */
import { renderBed, transferList, type BedId, type RenderedBed } from "./bedRender";

export interface BedJob { id: number; bed: BedId; SR: number }
export type BedReply = { id: number; ok: true; r: RenderedBed } | { id: number; ok: false; err: string };

const port = self as unknown as Worker;
port.onmessage = async (e: MessageEvent<BedJob>) => {
  const { id, bed, SR } = e.data;
  try {
    const r = await renderBed(bed, SR);
    port.postMessage({ id, ok: true, r } satisfies BedReply, transferList(r));
  } catch (err) {
    port.postMessage({ id, ok: false, err: String(err) } satisfies BedReply);
  }
};
