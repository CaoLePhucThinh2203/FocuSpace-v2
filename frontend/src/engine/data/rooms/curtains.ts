/**
 * Rèm cửa của hai phòng trong nhà: hình học và hàm vẽ (chép nguyên từ engine cũ). Rèm dùng chung cho lớp hoạt hoạ (vẽ rèm)
 * và lớp ánh sáng (ánh sáng cửa sổ chỉ lọt qua phần kính còn hở giữa hai tấm rèm).
 */
import { R, type Ctx } from "../../core/pixel";

export interface CurtainGeo {
  rod: [number, number, number];   // thanh treo: x đầu, x cuối, y
  x0: number; x1: number;          // mép trái tấm trái, mép phải tấm phải
  top: number; bottom: number;
  minW: number;                    // bề rộng mỗi tấm khi mở hết
  tie: number;                     // y dây buộc rèm
  cols: [string, string, string, string, string];
}

export const CURTAIN_GEO: Record<"study" | "bed", CurtainGeo> = {
  study: { rod: [112, 208, 8], x0: 116, x1: 204, top: 10, bottom: 76, minW: 13, tie: 44, cols: ["#5a7a64", "#6f8f78", "#86a890", "#4a6654", "#7fa08a"] },
  bed:   { rod: [118, 202, 9], x0: 122, x1: 198, top: 12, bottom: 74, minW: 12, tie: 42, cols: ["#2c2257", "#3b2f6b", "#5a4a9a", "#241b45", "#6a58b0"] },
};

/** Bề rộng mỗi tấm rèm ở độ kéo `closed` (0 mở · 0,5 che một phần · 1 đóng kín). Hàm thuần. */
export function curtainWidth(g: CurtainGeo, closed: number): number {
  return Math.round(g.minW + ((g.x1 - g.x0) / 2 - g.minW) * closed);
}

/** Phần kính còn hở giữa hai tấm rèm, giới hạn trong ô kính [gx, gx + gw]: mép trái, mép phải, bề rộng (có thể âm). Hàm thuần. */
export function glassGap(g: CurtainGeo, closed: number, gx: number, gw: number): { gl: number; gr: number; open: number } {
  const pw = curtainWidth(g, closed), gl = Math.max(gx, g.x0 + pw), gr = Math.min(gx + gw, g.x1 - pw);
  return { gl, gr, open: gr - gl };
}

function curtainPanel(c: Ctx, x: number, w: number, g: CurtainGeo): void {
  for (let i = 0; i < w; i++) {
    const k = (i + x) % 6;
    R(c, x + i, g.top, 1, g.bottom - g.top + (i % 6 < 3 ? 0 : 1), k === 0 ? g.cols[0] : k === 3 ? g.cols[2] : g.cols[1]);
  }
  R(c, x, g.top, w, 1, g.cols[3]); R(c, x, g.top + 1, w, 1, g.cols[4]); R(c, x, g.bottom - 1, w, 1, g.cols[3]);
}
/** Vẽ thanh treo + hai tấm rèm (lớp hoạt hoạ); closed: 0 mở (gom về hai bên) · 0,5 che một phần · 1 đóng kín */
export function drawCurtains(c: Ctx, closed: number, room: "study" | "bed"): void {
  const g = CURTAIN_GEO[room], [r0, r1, ry] = g.rod;
  R(c, r0, ry, r1 - r0, 2, "#c9a24a"); R(c, r0, ry, r1 - r0, 1, "#e0c070"); R(c, r0 - 2, ry - 1, 3, 4, "#c9a24a"); R(c, r1 - 1, ry - 1, 3, 4, "#c9a24a");
  const pw = curtainWidth(g, closed);
  curtainPanel(c, g.x0, pw, g); curtainPanel(c, g.x1 - pw, pw, g);
  if (closed < 0.4) {
    R(c, g.x0, g.tie, pw, 2, "#c9a24a"); R(c, g.x0, g.tie, pw, 1, "#e0c070");
    R(c, g.x1 - pw, g.tie, pw, 2, "#c9a24a"); R(c, g.x1 - pw, g.tie, pw, 1, "#e0c070");
  }
}
