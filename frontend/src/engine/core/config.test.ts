import { describe, expect, it } from "vitest";
import * as config from "./config";

/** Khoá giá trị hằng số phòng và danh mục đồ vật mà engine dùng (phần lớn lấy từ shared/): đổi số nào thì bản chụp báo. */
describe("hằng số Căn phòng", () => {
  it("giữ nguyên hằng số phòng và khung cảnh", () => {
    const { W, H, W_HALF, D_MAX, DESK, LISTENERS, STORAGE_KEY, SCENES } = config;
    expect({ W, H, W_HALF, D_MAX, DESK, LISTENERS, STORAGE_KEY, SCENES }).toMatchSnapshot();
  });

  it("giữ nguyên cỡ, âm lượng, kiểu âm thanh của từng đồ vật", () => {
    const rows = Object.entries(config.TYPES).map(([code, t]) =>
      [code, t.group, t.name, t.sub ?? "", `${t.w}×${t.h}`, `vol ${t.vol ?? "-"}`, `gain ${t.gain ?? 1}`,
        t.sound && "sound", t.hp && "hp", t.bg && "bg", t.deskOnly && "deskOnly", t.fixed && "fixed", t.floorOnly && "floorOnly"].filter(Boolean).join(" | "));
    expect(rows.sort()).toMatchSnapshot();
  });

  it("Spatial Audio: gain theo khoảng cách, pan theo vị trí, mặc định nghe ở Phòng học", () => {
    const at = [[160, 100], [0, 0], [320, 180], [286, 92], [40, 170]] as const;
    expect(at.map(([x, y]) => [config.spatial(x, y), config.spatial(x, y, config.LISTENERS.bed)])).toMatchSnapshot();
  });
});
