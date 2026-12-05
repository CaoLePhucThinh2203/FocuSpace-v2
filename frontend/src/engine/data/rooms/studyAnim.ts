/**
 * Lớp hoạt hoạ Phòng học (10 FPS — Bước 5.6): cảnh ngoài cửa sổ theo thời tiết, lửa lò sưởi.
 * Nhân vật, sách: character.ts; rèm: curtains.ts; mưa / giọt nước trên kính: systems/particles.ts.
 * Giữ nguyên chữ ký hàm và vùng tọa độ kính (x 124–196, y 18–70).
 */
import { R, disc, type Ctx } from "../../core/pixel";
import { stepWindowRain, type Particles } from "../../systems/particles";
import { FY, fireDx, type FireSide } from "./study";

export interface StudyWindowEnv {
  weather: string;
  /** Có chớp sáng ở nhịp này không (chỉ gọi khi đang sấm giông) */
  lightning: () => boolean;
  particles: Particles;
}

/** Ô kính cửa sổ Phòng học (x 124–196, y 18–70) + song cửa */
export function drawStudyWindow(c: Ctx, f: number, e: StudyWindowEnv): void {
  const gx = 124, gy = 18, gw = 72, gh = 52, w = e.weather;
  c.save();
  c.beginPath();
  c.rect(gx, gy, gw, gh);
  c.clip();

if (w === "clear") {
    // Bầu trời sáng hue-shifted
    R(c, gx, gy, gw, 14, "#5c94c8");
    R(c, gx, gy + 14, gw, 12, "#84b8db");
    R(c, gx, gy + 26, gw, 26, "#bce0eb");
    // Mặt trời ấm có quầng nhẹ
    disc(c, gx + 56, gy + 9, 7, 7, "rgba(255,244,214,.26)");
    disc(c, gx + 56, gy + 9, 5, 5, "#f2d58a");
    disc(c, gx + 56, gy + 9, 3.5, 3.5, "#fff4d6");
    // Mây trôi (đỉnh kem sáng, đáy bóng lam nhạt)
    const cx = (f * 0.25) % (gw + 30) - 20;
    [[cx, 12], [cx + 40, 22]].forEach(([x, y]) => {
      R(c, gx + x, gy + y, 14, 3, "#fff4d6");
      R(c, gx + x + 3, gy + y - 2, 7, 2, "#fff4d6");
      R(c, gx + x + 1, gy + y + 3, 12, 1, "#c2c6de");
    });

    // 1. Đồi xa uốn lượn mềm (ngả lam tạo độ sâu khí quyển)
    for (let dx = 0; dx < gw; dx++) {
      const hy = Math.round(35 + Math.sin(dx * 0.08 + 0.5) * 2.5 + Math.cos(dx * 0.17) * 1);
      R(c, gx + dx, gy + hy, 1, gh - hy, "#6c9aa3");
    }

    // 2. Lớp tán cây trung cảnh (kích thước bất đối xứng, không lặp đều)
    const midTrees: [number, number, number, number][] = [
      [3, 39, 7, 5], [15, 37, 8, 6], [28, 40, 7, 5],
      [42, 38, 9, 6], [56, 39, 8, 5], [68, 37, 7, 6],
    ];
    midTrees.forEach(([tx, ty, rx, ry]) => disc(c, gx + tx, gy + ty, rx, ry, "#3f7360"));
    R(c, gx, gy + 41, gw, 11, "#3f7360");

    // 3. Lớp tán cây cận cảnh (phân khối to–nhỏ + bóng sâu ở đáy)
    const frontTrees: [number, number, number, number][] = [
      [7, 42, 9, 6], [21, 44, 7, 5], [33, 41, 8, 6],
      [48, 44, 8, 5], [61, 41, 9, 6], [71, 44, 6, 5],
    ];
    // Bóng nền tán chính
    R(c, gx, gy + 45, gw, 7, "#2f634d");
    frontTrees.forEach(([tx, ty, rx, ry]) => disc(c, gx + tx, gy + ty, rx, ry, "#2f634d"));
    // Khối lá giữa sáng hơn (lệch nhẹ lên trên-phải về phía mặt trời)
    frontTrees.forEach(([tx, ty, rx, ry]) =>
      disc(c, gx + tx + 1, gy + ty - 1, rx - 2, Math.max(2, ry - 2), "#4e8a5c")
    );
    // Mảng lá đón nắng bất đối xứng trên đỉnh tán
    [
      [5, 37, 4], [9, 38, 3], [20, 40, 4], [31, 36, 5],
      [35, 38, 3], [47, 40, 4], [59, 36, 5], [63, 38, 4], [69, 40, 3],
    ].forEach(([lx, ly, lw]) => R(c, gx + lx, gy + ly, lw, 1, "#8cc26e"));

    // Bóng rậm sát đáy khung cửa + vài thân cây thấp thoáng tạo chiều sâu
    R(c, gx, gy + 48, gw, 4, "#1e3b38");
    [[2, 47, 9], [16, 47, 11], [31, 47, 8], [45, 47, 12], [62, 47, 10]].forEach(([sx, sy, sw]) =>
      R(c, gx + sx, gy + sy, sw, 1, "#1e3b38")
    );
    [[8, 46], [33, 46], [61, 46]].forEach(([tx, ty]) => {
      R(c, gx + tx, gy + ty, 2, 6, "#422823");
      R(c, gx + tx + 1, gy + ty, 1, 6, "#6b4031");
    });

    // Chim bay
    const bx = (f * 1.2) % (gw + 20) - 10;
    [[bx, 18], [bx - 7, 21]].forEach(([x, y]) => {
      const up = f % 4 < 2;
      R(c, gx + x, gy + y + (up ? 0 : 1), 1, 1, "#272442");
      R(c, gx + x + 1, gy + y + 1, 1, 1, "#272442");
      R(c, gx + x + 2, gy + y + (up ? 0 : 1), 1, 1, "#272442");
    });
  } else if (w === "sunset") {
    // Bầu trời hoàng hôn 4 dải đồng bộ tranh phòng học
    R(c, gx, gy, gw, 11, "#48446b");
    R(c, gx, gy + 11, gw, 8, "#8a4f7d");
    R(c, gx, gy + 19, gw, 7, "#d46e78");
    R(c, gx, gy + 26, gw, 6, "#f2a878");
    // Mặt trời lặn sát đường chân trời
    disc(c, gx + 40, gy + 31, 13, 13, "rgba(245,184,86,.26)");
    disc(c, gx + 40, gy + 31, 9, 9, "#f2d58a");
    disc(c, gx + 40, gy + 31, 6, 6, "#fff4d6");
    // Mây hoàng hôn (viền dưới bắt sáng vàng cam)
    const cx = (f * 0.2) % (gw + 40) - 20;
    [[cx, 8, 18], [cx + 40, 16, 14], [cx + 14, 22, 12]].forEach(([x, y, wd], i) => {
      R(c, gx + x, gy + y, wd, 3, i % 2 ? "#c76a85" : "#d97b8c");
      R(c, gx + x + 3, gy + y - 2, wd - 7, 2, "#8a4f7d");
      R(c, gx + x + 1, gy + y + 3, wd - 2, 1, "#f2c48d");
    });
    // Biển hoàng hôn + vệt nắng phản chiếu đứt đoạn
    R(c, gx, gy + 31, gw, 11, "#a84e78");
    R(c, gx, gy + 35, gw, 7, "#7c3e68");
    R(c, gx, gy + 31, gw, 1, "#f5b856");
    for (let i = 0; i < 5; i++) {
      const y = gy + 32 + i * 2;
      const rw = 18 - i * 3;
      const sh = Math.round(Math.sin(f * 0.12 + i * 1.7));
      const col = i < 2 ? "#fff4d6" : i < 4 ? "#f2d58a" : "#e88743";
      const gap = 1 + ((i * 7 + (f >> 2)) % 3);
      R(c, gx + 40 - rw / 2 + sh, y, gap + 2, 1, col);
      R(c, gx + 40 - rw / 2 + sh + gap + 3, y, Math.max(1, rw - gap - 3), 1, col);
    }
    for (let i = 0; i < 8; i++) {
      if (((f >> 1) + i * 3) % 7 < 3) R(c, gx + 4 + ((i * 13) % 64), gy + 33 + ((i * 5) % 6), 2, 1, "#fff4d6");
    }
    for (let k = 0; k < 2; k++) {
      const y = gy + 38 + k * 2 + Math.round(Math.sin(f * 0.1 + k * 1.3));
      for (let x = (k * 11) % 20; x < gw; x += 20) R(c, gx + x, y, 9 + k * 3, 1, `rgba(255,244,214,${0.65 - k * 0.25})`);
    }
    // Bờ cát ấm & mép sóng
    R(c, gx, gy + 42, gw, 10, "#e8c89a");
    R(c, gx, gy + 47, gw, 5, "#c49a6c");
    for (let x = 0; x < gw; x += 9) R(c, gx + x, gy + 46 + (x % 18 ? 1 : 0), 5, 1, "#966144");
    const edge = gy + 42 + Math.round(Math.sin(f * 0.1) * 1.5);
    R(c, gx, edge, gw, 1, "rgba(255,244,214,.80)");
    R(c, gx, edge + 1, gw, 1, "rgba(255,244,214,.32)");
  } else {
    // Mưa / Giông (tím than sâu hue-shifted)
    const flash = w === "storm" && e.lightning();
    const sky = w === "storm" ? ["#101020", "#17182e", "#22243e"] : ["#181a30", "#222542", "#2e3254"];
    if (flash) {
      R(c, gx, gy, gw, gh, "#c2c6de");
    } else {
      R(c, gx, gy, gw, 18, sky[0]);
      R(c, gx, gy + 18, gw, 16, sky[1]);
      R(c, gx, gy + 34, gw, 18, sky[2]);
    }
    // Tia sét lúc chớp
    if (flash) {
      let x = gx + 20 + ((f * 7) % 30), y = gy;
      while (y < gy + 34) {
        R(c, x - 1, y, 3, 3, "rgba(255,244,214,.32)");
        R(c, x, y, 1, 3, "#fff4d6");
        x += (Math.random() < 0.5 ? -1 : 1) * 2;
        y += 3;
      }
    }
    // Dãy nhà xa mờ tạo lớp chiều sâu
    const farSil = flash ? "#7c7a9e" : "#1f2038";
    [[4, 12, 24], [20, 14, 21], [44, 12, 28], [60, 12, 20]].forEach(([x, w2, h]) =>
      R(c, gx + x, gy + gh - h, w2, h, farSil)
    );
    // Dãy nhà gần
    const sil = flash ? "#48446b" : "#141224";
    [[0, 14, 16], [14, 10, 22], [24, 12, 13], [36, 16, 19], [52, 9, 25], [61, 11, 15]].forEach(([x, w2, h]) =>
      R(c, gx + x, gy + gh - h, w2, h, sil)
    );
    // Đèn cửa sổ thành phố
    if (!flash) {
      [[3, 40], [17, 34], [19, 38], [27, 44], [40, 37], [43, 41], [55, 32], [64, 42]].forEach(([x, y], i) =>
        R(c, gx + x, gy + y, 1, 1, (i + (f >> 4)) % 5 ? "#f2d58a" : "#966144")
      );
    }
    stepWindowRain(c, e.particles, gx, gy, gw, gh, w === "storm");
  }

  // Vệt bóng kính phản chiếu chéo nhẹ góc trên-trái
  R(c, gx + 2, gy + 3, 1, 6, "rgba(255,244,214,.20)");
  R(c, gx + 4, gy + 2, 1, 4, "rgba(255,244,214,.14)");
  R(c, gx + 6, gy + 2, 1, 2, "rgba(255,244,214,.09)");
  c.restore();

  // Song cửa gỗ (đồng bộ bảng màu study.ts + bóng đổ nhẹ)
  R(c, 161, 18, 1, 52, "rgba(20,18,36,.28)");
  R(c, 124, 45, 72, 1, "rgba(20,18,36,.28)");
  R(c, 159, 18, 2, 52, "#966144");
  R(c, 124, 43, 72, 2, "#966144");
  R(c, 159, 18, 1, 52, "#c4895d");
  R(c, 124, 43, 72, 1, "#c4895d");
  R(c, 160, 18, 1, 52, "#6b4031");
  R(c, 124, 44, 72, 1, "#6b4031");
}

/** Củi + lửa lò sưởi (dải Lửa 4 bậc ART-STYLE); toạ độ gốc là lò bên phải, dời theo fireSide */
export function drawFire(c: Ctx, e: { fireSide: FireSide; fireOn: boolean }): void {
  c.save();
  c.translate(fireDx(e.fireSide), -FY);
  // 2 thanh củi xếp chồng (gỗ hue-shifted)
  R(c, 290, 116, 16, 3, "#422823");
  R(c, 291, 116, 14, 1, "#6b4031");
  R(c, 292, 113, 12, 3, "#6b4031");
  R(c, 292, 113, 12, 1, "#966144");
  R(c, 290, 117, 2, 2, "#231718");
  R(c, 304, 117, 2, 2, "#231718");

  if (e.fireOn) {
    // Đáy than hồng hắt lên củi
    R(c, 290, 118, 16, 1, "#d45b3b");
    R(c, 293, 117, 10, 1, "#e88743");
    // Ngọn lửa 4 bậc màu (đỏ cam → cam cháy → vàng cam → lõi kem sáng)
    for (let col = 0; col < 20; col++) {
      const x = 288 + col;
      const base = Math.sin((Math.PI * (col + 0.5)) / 20) * 20;
      const h = base * (0.55 + Math.random() * 0.55);
      R(c, x, 116 - h, 1, h, "#d45b3b");
      R(c, x, 116 - h * 0.72, 1, h * 0.72, "#e88743");
      R(c, x, 116 - h * 0.42, 1, h * 0.42, "#f5b856");
      if (col >= 5 && col <= 14 && h > 9) {
        R(c, x, 116 - h * 0.18, 1, h * 0.18, "#fff4d6");
      }
    }
    // Tàn lửa bay lên
    if (Math.random() < 0.55) {
      R(c, 292 + Math.floor(Math.random() * 12), 90 + Math.floor(Math.random() * 6), 1, 1, "#fff4d6");
    }
  }
  c.restore();
}