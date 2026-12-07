import { describe, expect, it } from "vitest";
import { BED_LENGTHS } from "../characters/layout";
import { BODY_END, BODY_START, bodyLump } from "./bedBody";

/** Dáng người dưới chăn ở Phòng ngủ theo độ dài thân (FR-PAGE-09, AC-12.10, PRD v6.8). */
describe("bodyLump", () => {
  it("Dài giữ đúng dáng cũ (bảng LUMP × 0,92)", () => {
    expect(bodyLump(94, "long")).toBeCloseTo(4 * 0.92);
    expect(bodyLump(109, "long")).toBeCloseTo(11.5 * 0.92);
    expect(bodyLump(157.4, "long")).toBeCloseTo(3 * 0.92);
    expect(bodyLump(160, "long")).toBe(1);
  });

  it("vai và đầu giữ nguyên, phần thân co về phía vai theo tỉ lệ", () => {
    for (const len of ["short", "medium", "long"] as const) expect(bodyLump(BODY_START, len)).toBeCloseTo(4 * 0.92);
    const k = BED_LENGTHS.medium.scale;
    expect(bodyLump(BODY_START + (109 - BODY_START) * k, "medium")).toBeCloseTo(11.5 * 0.92);
  });

  it("Ngắn < Trung < Dài: bàn chân kết thúc sớm hơn, sau đó chăn phẳng", () => {
    const end = (len: "short" | "medium" | "long") => BODY_START + (BODY_END - BODY_START) * BED_LENGTHS[len].scale;
    expect(end("short")).toBeLessThan(end("medium"));
    expect(end("medium")).toBeLessThan(end("long"));
    expect(bodyLump(end("short") + 0.5, "short")).toBe(1);
    expect(bodyLump(end("short") + 0.5, "long")).toBeGreaterThan(1);
  });
});
