import { describe, expect, it } from "vitest";
import { keepSet } from "./cacheKeep";

describe("keepSet — giữ âm nào trong bộ nhớ", () => {
  it("giữ mọi âm đang dùng + 1 âm vừa nghe gần nhất đã dựng xong", () => {
    const cached = new Set(["rain", "storm", "sunset", "clear"]);
    expect(keepSet(["clear"], ["clear", "storm", "sunset", "rain"], k => cached.has(k))).toEqual(new Set(["clear", "storm"]));
  });
  it("bỏ qua âm vừa nghe nhưng chưa dựng xong", () => {
    expect(keepSet(["fire"], ["wind", "rain"], k => k === "rain")).toEqual(new Set(["fire", "rain"]));
  });
  it("extra = 0: chỉ giữ âm đang dùng; extra = 2: thêm 2 âm", () => {
    const all = () => true;
    expect(keepSet(["a"], ["b", "c", "d"], all, 0)).toEqual(new Set(["a"]));
    expect(keepSet(["a"], ["a", "b", "c", "d"], all, 2)).toEqual(new Set(["a", "b", "c"]));
  });
});
