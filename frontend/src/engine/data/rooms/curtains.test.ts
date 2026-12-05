import { describe, expect, it } from "vitest";
import { CURTAIN_GEO, curtainWidth, glassGap } from "./curtains";

const study = CURTAIN_GEO.study, bed = CURTAIN_GEO.bed;

describe("curtainWidth", () => {
  it("mở hết thì mỗi tấm rộng minW, đóng kín thì mỗi tấm che nửa khung", () => {
    expect(curtainWidth(study, 0)).toBe(study.minW);
    expect(curtainWidth(study, 1)).toBe((study.x1 - study.x0) / 2);
    expect(curtainWidth(bed, 0)).toBe(bed.minW);
    expect(curtainWidth(bed, 1)).toBe((bed.x1 - bed.x0) / 2);
  });

  it("che một phần nằm giữa và làm tròn", () => {
    expect(curtainWidth(study, 0.5)).toBe(Math.round(13 + (44 - 13) * 0.5));
  });
});

describe("glassGap", () => {
  it("rèm mở: kính hở cả ô (bị giới hạn trong ô kính)", () => {
    expect(glassGap(study, 0, 120, 80)).toEqual({ gl: 129, gr: 191, open: 62 });
  });

  it("rèm đóng kín: không còn khe hở", () => {
    const g = glassGap(study, 1, 120, 80);
    expect(g.open).toBeLessThanOrEqual(0);
  });

  it("ô kính hẹp hơn khe rèm thì lấy mép ô kính", () => {
    expect(glassGap(bed, 0, 140, 40)).toEqual({ gl: 140, gr: 180, open: 40 });
  });
});
