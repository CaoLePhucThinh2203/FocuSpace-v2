import { describe, expect, it } from "vitest";
import { CAT_WAKE_END, catPose } from "./catPose";

describe("catPose — dáng mèo theo nhịp", () => {
  it("đang ngủ: bật tiếng thì 'z z' 18/30 nhịp, tắt tiếng thì không", () => {
    expect(catPose(0, -1, true)).toBe("sleepZzz");
    expect(catPose(17, -1, true)).toBe("sleepZzz");
    expect(catPose(18, -1, true)).toBe("sleep");
    expect(catPose(29, -1, true)).toBe("sleep");
    expect(catPose(30, -1, true)).toBe("sleepZzz");
    expect(catPose(0, -1, false)).toBe("sleep");
  });

  it("bấm mèo: hé mắt → mở mắt → 'meo' → mở mắt → hé mắt → ngủ", () => {
    const seq = Array.from({ length: CAT_WAKE_END + 3 }, (_, w) => catPose(100, w, false));
    expect(seq.slice(0, 2)).toEqual(["wakeHalf", "wakeHalf"]);
    expect(seq.slice(2, 5)).toEqual(Array(3).fill("wakeOpen"));
    expect(seq.slice(5, 13)).toEqual(Array(8).fill("wakeMeow"));
    expect(seq.slice(13, 31)).toEqual(Array(18).fill("wakeOpen"));
    expect(seq.slice(31, 35)).toEqual(Array(4).fill("wakeHalf"));
    expect(seq.slice(35)).toEqual(["sleep", "sleep"]);
  });

  it("đang thức thì không hiện 'z z' dù bật tiếng", () => {
    expect(catPose(0, 10, true)).toBe("wakeMeow");
  });
});
