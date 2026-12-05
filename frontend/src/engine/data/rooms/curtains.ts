/**
 * Rèm cửa của hai phòng trong nhà (Bước 5.7): hình học và hàm vẽ.
 * Dùng chung cho lớp hoạt hoạ (vẽ rèm) và lớp ánh sáng (kính hở giữa hai tấm rèm).
 * Giữ nguyên toàn bộ tọa độ hình học trong CURTAIN_GEO, curtainWidth và glassGap.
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
  study: {
    rod: [112, 208, 8],
    x0: 116,
    x1: 204,
    top: 10,
    bottom: 76,
    minW: 13,
    tie: 44,
    cols: ["#3d594c", "#547864", "#749c80", "#2a4239", "#688f76"],
  },
  bed: {
    rod: [118, 202, 9],
    x0: 122,
    x1: 198,
    top: 12,
    bottom: 74,
    minW: 12,
    tie: 42,
    cols: ["#27204a", "#3b316b", "#5a4e96", "#1b1536", "#6e62ad"],
  },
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
  const h = g.bottom - g.top;
  // Bóng đổ mảnh bên phải và dưới gấu rèm (hướng sáng trên-trái)
  R(c, x + w, g.top + 1, 1, h, "rgba(14,12,28,.28)");
  R(c, x + 1, g.bottom, w, 1, "rgba(14,12,28,.22)");

  // Nếp gấp dọc + mép gấu dưới lượn theo từng nếp vải
  for (let i = 0; i < w; i++) {
    const k = (i + x) % 6;
    const wave = i % 6 < 3 ? 0 : 1;
    const col = k === 0 ? g.cols[0] : k === 2 ? g.cols[2] : g.cols[1];
    R(c, x + i, g.top, 1, h + wave, col);
    R(c, x + i, g.bottom + wave - 1, 1, 1, g.cols[3]);
    // Móc treo nhỏ nối mép rèm lên thanh treo
    if (i % 4 === 1) R(c, x + i, g.top - 1, 1, 1, "#d9a452");
  }
  // Nẹp đỉnh rèm
  R(c, x, g.top, w, 1, g.cols[3]);
  R(c, x, g.top + 1, w, 1, g.cols[4]);
}

/** Vẽ thanh treo + hai tấm rèm (lớp hoạt hoạ); closed: 0 mở (gom về hai bên) · 0,5 che một phần · 1 đóng kín */
export function drawCurtains(c: Ctx, closed: number, room: "study" | "bed"): void {
  const g = CURTAIN_GEO[room], [r0, r1, ry] = g.rod;
  // Bóng thanh treo
  R(c, r0 - 1, ry + 2, r1 - r0 + 3, 1, "rgba(14,12,28,.28)");
  // Thanh treo đồng vàng vát sáng phía trên
  R(c, r0, ry, r1 - r0, 2, "#d9a452");
  R(c, r0, ry, r1 - r0, 1, "#f2d58a");
  // Hai đầu chụp thanh treo có khối sáng-tối
  R(c, r0 - 2, ry - 1, 3, 4, "#d9a452");
  R(c, r0 - 2, ry - 1, 2, 1, "#f2d58a");
  R(c, r0, ry, 1, 3, "#6b4031");
  R(c, r1 - 1, ry - 1, 3, 4, "#d9a452");
  R(c, r1 - 1, ry - 1, 2, 1, "#f2d58a");
  R(c, r1 + 1, ry, 1, 3, "#6b4031");

  const pw = curtainWidth(g, closed);
  curtainPanel(c, g.x0, pw, g);
  curtainPanel(c, g.x1 - pw, pw, g);

  // Dây buộc rèm khi mở (có bóng thắt nhẹ ngay bên dưới)
  if (closed < 0.4) {
    R(c, g.x0, g.tie + 2, pw, 1, "rgba(14,12,28,.26)");
    R(c, g.x0, g.tie, pw, 2, "#d9a452");
    R(c, g.x0, g.tie, pw, 1, "#f2d58a");
    R(c, g.x1 - pw, g.tie + 2, pw, 1, "rgba(14,12,28,.26)");
    R(c, g.x1 - pw, g.tie, pw, 2, "#d9a452");
    R(c, g.x1 - pw, g.tie, pw, 1, "#f2d58a");
  }
}