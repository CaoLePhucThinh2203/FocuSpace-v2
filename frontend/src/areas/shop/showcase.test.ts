import { describe, expect, it } from "vitest";
import { BED_GEOMETRY, clampPos, studyGeometry } from "../items-audio/engine/placement";
import { TYPES } from "../../engine/core/config";
import { GOODS, SHOW_SPOT, roomsOf } from "./showcase";

describe("chỗ bày thử ở cửa hàng", () => {
  it("đủ mọi món có giá ở mọi phòng dùng được, đúng vị trí đặt đồ hợp lệ (BR-04)", () => {
    for (const t of GOODS) {
      expect(Object.keys(SHOW_SPOT[t.code]).sort(), t.code).toEqual(roomsOf(t).sort());
      for (const room of roomsOf(t)) {
        const [x, y] = SHOW_SPOT[t.code][room]!;
        const geo = room === "study" ? studyGeometry("right") : BED_GEOMETRY;
        expect(clampPos({ type: t.code, x, y }, TYPES[t.code], room, geo, [], TYPES.catbed), `${t.code} ở ${room}`).toMatchObject({ x, y });
      }
    }
  });
});
