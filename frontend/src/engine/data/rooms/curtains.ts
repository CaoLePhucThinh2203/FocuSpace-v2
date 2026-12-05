/**
 * Hình học rèm cửa của hai phòng trong nhà (chép từ legacy/roomEngine.js). Rèm dùng chung cho lớp hoạt hoạ (vẽ rèm)
 * và lớp ánh sáng (ánh sáng cửa sổ chỉ lọt qua phần kính còn hở giữa hai tấm rèm).
 */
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
