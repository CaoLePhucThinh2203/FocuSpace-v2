/**
 * Hình Sân vườn (Bước 5.8): đồng bộ bảng màu hue-shifted, hướng sáng trên-trái và chiều sâu vật liệu theo docs/ART-STYLE.md.
 * Giữ nguyên toàn bộ chữ ký hàm, hằng số export và tọa độ hợp đồng với engine / lớp hoạt họa.
 * - drawOutStatic: trời + khung cảnh phía sau + mặt đất (lớp tĩnh, vẽ lại khi đổi cảnh)
 * - drawOutForeground: lối đi + nhà gỗ + cây lớn + vật tiền cảnh (engine vẽ vào fgCache)
 * - drawOutLight: lớp ánh sáng 160×90 mỗi nhịp
 * Từng phần: outBack.ts (phông sau), outGround.ts (mặt đất), outHouse.ts (nhà gỗ), outTree.ts (cây lớn), outShapes.ts (khối dùng lại).
 */
import { disc, type Ctx } from "../../core/pixel";
import { paintTreeShadow } from "./treeShadow";
import { palm } from "./outShapes";
import { drawSceneBack, drawSky, type OutScene } from "./outBack";
import { drawGround, drawHillPath, drawSceneFront } from "./outGround";
import { drawHouseFg, drawSandCastle, drawSurfboard } from "./outHouse";
import { drawTreeFg, treeSilhouette } from "./outTree";

export type { OutScene } from "./outBack";

interface OutLightEnv { scene: OutScene; frame: number }

/** Vẽ bóng cây lớn thay cho bóng mặc định treeShadow.ts (vẽ trước nhà gỗ, sau lối đi) — trang /design dùng để so sánh. */
export type TreeShadow = (c: Ctx, sc: OutScene) => void;

/**
 * Tiền cảnh tĩnh: lối đi, nhà gỗ, cây lớn (hoặc dừa, lâu đài cát, ván lướt ở bãi biển).
 * treeShadow, treeArt: thay bóng / hình cây mặc định — chỉ trang /design dùng để so sánh phương án.
 */
export function drawOutForeground(c: Ctx, { scene: sc, treeShadow, treeArt }: { scene: OutScene; treeShadow?: TreeShadow; treeArt?: HTMLCanvasElement }): void {
  if (sc === "beach") {
    palm(c, 24, 131, 74, 1, 1.4, true);
    palm(c, 66, 139, 112, -1, 1.7, true);
    palm(c, 24, 131, 74, 1, 1.4);
    palm(c, 66, 139, 112, -1, 1.7);
    drawSandCastle(c, 112, 151);
  }
  if (sc === "hill") drawHillPath(c);
  else if (sc !== "glacier") {
    const stones =
      sc === "beach"
        ? [[250, 160, 7], [236, 167, 7], [222, 172, 8], [206, 176, 8]]
        : [[272, 160, 8], [250, 170, 8], [220, 176, 8], [188, 175, 8], [160, 168, 7]];
    stones.forEach(([x, y, rx]) => {
      disc(c, x, y + 0.5, rx, 2.5, "#877a66");
      disc(c, x, y, rx, 2.3, "#a8987e");
      disc(c, x - 0.5, y - 0.5, rx - 1.2, 1.8, "#c7b79a");
    });
  }
  if (sc !== "beach") (treeShadow ?? ((cc, s) => paintTreeShadow(cc, s as Exclude<OutScene, "beach">, treeSilhouette())))(c, sc);   // bóng tán cây (PRD v6.17), trước nhà để nhà che
  drawHouseFg(c, sc);
  if (sc !== "beach") drawTreeFg(c, sc, treeArt);
  else drawSurfboard(c);
}

/** Lớp tĩnh: trời, khung cảnh phía sau, mặt đất, vật chạy ngang cuối cảnh (hàng rào rừng). */
export function drawOutStatic(c: Ctx, { scene }: { scene: OutScene }): void {
  drawSky(c, scene);
  drawSceneBack(c, scene);
  drawGround(c, scene);
  drawSceneFront(c, scene);
}

export function drawOutLight(c: Ctx, { scene, frame: f }: OutLightEnv): void {
  const tint = { city: "18,18,58", forest: "36,84,58", beach: "255,172,118", glacier: "255,194,132", hill: "255,244,214" }[scene];
  const tA = { city: 0.30, forest: 0.07, beach: 0.10, glacier: 0.07, hill: 0.04 }[scene];
  c.clearRect(0, 0, 160, 90);
  c.fillStyle = `rgba(${tint},${tA})`;
  c.fillRect(0, 0, 160, 90);
  const g = c.createRadialGradient(80, 48, 30, 80, 48, 100);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(10,12,20,.36)");
  c.fillStyle = g;
  c.fillRect(0, 0, 160, 90);

  if (scene === "city") {   // tối: đục lỗ sáng + thêm quầng ấm quanh cửa sổ nhà và đèn đường
    c.globalCompositeOperation = "destination-out";
    const hole = (x: number, y: number, r: number, a: number) => {
      const g2 = c.createRadialGradient(x, y, 0, x, y, r);
      g2.addColorStop(0, `rgba(0,0,0,${a})`);
      g2.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g2;
      c.fillRect(0, 0, 160, 90);
    };
    hole(123, 54, 22, 0.72);
    hole(148, 54, 22, 0.72);
    hole(136, 32, 15, 0.95);
    [24, 82, 140, 198, 256, 314].forEach(x => hole(x / 2, 43, 15, 0.85));

    c.globalCompositeOperation = "source-over";
    const warm = (x: number, y: number, r: number, a: number) => {
      const g2 = c.createRadialGradient(x, y, 0, x, y, r);
      g2.addColorStop(0, `rgba(242,213,138,${a})`);
      g2.addColorStop(1, "rgba(242,213,138,0)");
      c.fillStyle = g2;
      c.fillRect(0, 0, 160, 90);
    };
    warm(123, 54, 20, 0.12);
    warm(148, 54, 20, 0.12);
    warm(136, 32, 14, 0.16);
    [24, 82, 140, 198, 256, 314].forEach(x => warm(x / 2, 43, 14, 0.10));
  } else {
    if (scene === "beach") {
      const sg = c.createRadialGradient(49, 38, 0, 49, 38, 36);
      sg.addColorStop(0, "rgba(255,232,168,.16)");
      sg.addColorStop(1, "rgba(255,232,168,0)");
      c.fillStyle = sg;
      c.fillRect(0, 0, 160, 90);
    }
    for (let i = 0; i < 8; i++) {
      c.fillStyle = `rgba(255,248,208,${0.05 + 0.04 * Math.sin(f * 0.2 + i)})`;
      c.fillRect(62 + ((i * 7) % 28), 66 + ((i * 5) % 14), 3, 1);
    }
  }
}
