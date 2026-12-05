/**
 * Lớp hoạt hoạ Phòng học (10 FPS): cảnh ngoài cửa sổ theo thời tiết, lửa lò sưởi. Chép nguyên từ engine cũ (Bước 4e).
 * Nhân vật, sách: character.ts; rèm: curtains.ts; mưa / giọt nước trên kính: systems/particles.ts.
 * Đổi hình (Bước 5): viết lại thân hàm, giữ tên và tham số (docs/ENGINE-REFACTOR.md mục 4b).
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
  c.save(); c.beginPath(); c.rect(gx, gy, gw, gh); c.clip();
  if (w === "clear") {
    R(c, gx, gy, gw, 14, "#79b4dc"); R(c, gx, gy + 14, gw, 12, "#98c8e4"); R(c, gx, gy + 26, gw, 26, "#bfe0ec");
    disc(c, gx + 56, gy + 9, 5, 5, "#ffe58a"); disc(c, gx + 56, gy + 9, 3.5, 3.5, "#fff2b8");
    const cx = (f * 0.25) % (gw + 30) - 20;
    [[cx, 12], [cx + 40, 22]].forEach(([x, y]) => { R(c, gx + x, gy + y, 14, 3, "#ffffff"); R(c, gx + x + 3, gy + y - 2, 7, 2, "#ffffff"); R(c, gx + x + 1, gy + y + 3, 12, 1, "#dfeef5"); });
    R(c, gx, gy + 40, gw, 12, "#6fa05a");
    for (let x = 0; x < gw; x += 6) disc(c, gx + x + 3, gy + 40 - (x % 12 ? 1 : 3), 3.5, 3.5, "#4f8a48");
    const bx = (f * 1.2) % (gw + 20) - 10;
    [[bx, 18], [bx - 7, 21]].forEach(([x, y]) => { const up = f % 4 < 2; R(c, gx + x, gy + y + (up ? 0 : 1), 1, 1, "#33302e"); R(c, gx + x + 1, gy + y + 1, 1, 1, "#33302e"); R(c, gx + x + 2, gy + y + (up ? 0 : 1), 1, 1, "#33302e"); });
  } else if (w === "sunset") {
    R(c, gx, gy, gw, 12, "#7a4f94"); R(c, gx, gy + 12, gw, 8, "#b8628f"); R(c, gx, gy + 20, gw, 6, "#e8847f"); R(c, gx, gy + 26, gw, 6, "#ffb98a");
    disc(c, gx + 40, gy + 31, 13, 13, "rgba(255,190,160,.28)"); disc(c, gx + 40, gy + 31, 9, 9, "#ffd7a3"); disc(c, gx + 40, gy + 31, 6, 6, "#fff0c8");
    const cx = (f * 0.2) % (gw + 40) - 20;
    [[cx, 8, 18], [cx + 40, 16, 14], [cx + 14, 22, 12]].forEach(([x, y, wd], i) => {
      R(c, gx + x, gy + y, wd, 3, i % 2 ? "#f59bb8" : "#ff9fc2"); R(c, gx + x + 3, gy + y - 2, wd - 7, 2, "#ffc7dc"); R(c, gx + x + 1, gy + y + 3, wd - 2, 1, "#d97a9e");
    });
    // Biển lúc hoàng hôn — cùng cách vẽ cảnh Bãi biển ở Sân vườn: vệt nắng đứt đoạn lấp lánh, bọt sóng gợn, mép bờ dâng hạ
    R(c, gx, gy + 31, gw, 11, "#c0587f"); R(c, gx, gy + 35, gw, 7, "#9d4a78"); R(c, gx, gy + 31, gw, 1, "#ffc09a");
    for (let i = 0; i < 5; i++) {   // vệt nắng phản chiếu: vạch ngang đứt đoạn, dài và sáng gần mặt trời, ngắn và cam dần xuống dưới
      const y = gy + 32 + i * 2, w = 18 - i * 3, sh = Math.round(Math.sin(f * 0.12 + i * 1.7)), col = i < 2 ? "#ffe08a" : i < 4 ? "#ffc070" : "#f59a58";
      const gap = 1 + ((i * 7 + (f >> 2)) % 3);   // khe hở chạy qua lại tạo lấp lánh
      R(c, gx + 40 - w / 2 + sh, y, gap + 2, 1, col); R(c, gx + 40 - w / 2 + sh + gap + 3, y, Math.max(1, w - gap - 3), 1, col);
    }
    for (let i = 0; i < 8; i++) if (((f >> 1) + i * 3) % 7 < 3) R(c, gx + 4 + ((i * 13) % 64), gy + 33 + ((i * 5) % 6), 2, 1, "#ffe3c8");   // nắng lấp lánh trên sóng
    for (let k = 0; k < 2; k++) {   // bọt sóng
      const y = gy + 38 + k * 2 + Math.round(Math.sin(f * 0.1 + k * 1.3));
      for (let x = (k * 11) % 20; x < gw; x += 20) R(c, gx + x, y, 9 + k * 3, 1, `rgba(255,240,235,${0.7 - k * 0.25})`);
    }
    R(c, gx, gy + 42, gw, 10, "#e8c89a"); R(c, gx, gy + 47, gw, 5, "#d9b585");
    for (let x = 0; x < gw; x += 9) R(c, gx + x, gy + 46 + (x % 18 ? 1 : 0), 5, 1, "#c99d6a");
    const edge = gy + 42 + Math.round(Math.sin(f * 0.1) * 1.5);   // mép bờ dâng hạ theo nhịp sóng
    R(c, gx, edge, gw, 1, "rgba(255,255,255,.8)"); R(c, gx, edge + 1, gw, 1, "rgba(255,255,255,.35)");
  } else {
    const flash = w === "storm" && e.lightning();
    const sky = w === "storm" ? ["#0d111c", "#131a29", "#1a2234"] : ["#1b2335", "#222c43", "#2b3652"];
    if (flash) { R(c, gx, gy, gw, gh, "#cfdcff"); }
    else { R(c, gx, gy, gw, 18, sky[0]); R(c, gx, gy + 18, gw, 16, sky[1]); R(c, gx, gy + 34, gw, 18, sky[2]); }
    if (flash) { let x = gx + 20 + ((f * 7) % 30), y = gy; while (y < gy + 34) { R(c, x, y, 1, 3, "#fffbe6"); x += (Math.random() < 0.5 ? -1 : 1) * 2; y += 3; } }
    const sil = flash ? "#5a6680" : "#10151f";
    [[0, 14, 16], [14, 10, 22], [24, 12, 13], [36, 16, 19], [52, 9, 25], [61, 11, 15]].forEach(([x, w2, h]) => R(c, gx + x, gy + gh - h, w2, h, sil));
    if (!flash) [[3, 40], [17, 34], [19, 38], [27, 44], [40, 37], [43, 41], [55, 32], [64, 42]].forEach(([x, y], i) => R(c, gx + x, gy + y, 1, 1, (i + (f >> 4)) % 5 ? "#f2c46a" : "#7a6a3a"));
    stepWindowRain(c, e.particles, gx, gy, gw, gh, w === "storm");
  }
  R(c, gx + 2, gy + 3, 1, 6, "rgba(255,255,255,.18)"); R(c, gx + 4, gy + 2, 1, 3, "rgba(255,255,255,.12)");
  c.restore();
  R(c, 159, 18, 2, 52, "#8a5a35"); R(c, 124, 43, 72, 2, "#8a5a35"); R(c, 159, 18, 1, 52, "#a8744a");
}

/** Củi + lửa lò sưởi (lửa và tàn lửa ngẫu nhiên mỗi nhịp); toạ độ gốc là lò bên phải, dời theo fireSide */
export function drawFire(c: Ctx, e: { fireSide: FireSide; fireOn: boolean }): void {
  c.save(); c.translate(fireDx(e.fireSide), -FY);
  R(c, 290, 116, 16, 3, "#5a3a22"); R(c, 292, 113, 12, 3, "#6b4429"); R(c, 292, 113, 12, 1, "#86552f");
  if (e.fireOn) {   // tắt lửa: chỉ còn củi, không vẽ than đỏ nhấp nháy
    for (let col = 0; col < 20; col++) {
      const x = 288 + col, base = Math.sin(Math.PI * (col + 0.5) / 20) * 20, h = base * (0.55 + Math.random() * 0.55);
      R(c, x, 116 - h, 1, h, "#d45b3b"); R(c, x, 116 - h * 0.7, 1, h * 0.7, "#e88743"); R(c, x, 116 - h * 0.38, 1, h * 0.38, "#f5b856");
    }
    if (Math.random() < 0.5) R(c, 292 + Math.random() * 12, 90 + Math.random() * 6, 1, 1, "#fff4d6");   // tàn lửa: lõi lửa (ART-STYLE, dải Lửa)
  }
  c.restore();
}
