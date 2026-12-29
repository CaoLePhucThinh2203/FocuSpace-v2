import { beforeEach, describe, expect, it, vi } from "vitest";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k),
});
const reply = (body: unknown, status = 200) => vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));
const { buyItem, clearOwned, fetchWallet, readOwned } = await import("./wallet");

describe("ví coin phía trình duyệt", () => {
  beforeEach(() => store.clear());

  it("nhớ đồ đã mua sau khi tải ví và sau khi mua; đăng xuất thì quên", async () => {
    reply({ balance: 10, owned: ["tv"] });
    await fetchWallet();
    expect(readOwned()).toEqual(["tv"]);
    reply({ balance: 0, owned: ["fan", "tv"] }, 201);
    await buyItem("fan");
    expect(readOwned()).toEqual(["fan", "tv"]);
    clearOwned();
    expect(readOwned()).toEqual([]);
  });
  it("mua lỗi thì giữ nguyên danh sách; dữ liệu hỏng thì coi như chưa mua gì", async () => {
    store.set("focuspace.owned", '["tv"]');
    reply({ error: { code: "NOT_ENOUGH_COINS", message: "Bạn chưa đủ coin để mua món này." } }, 409);
    await expect(buyItem("fan")).rejects.toMatchObject({ code: "NOT_ENOUGH_COINS" });
    expect(readOwned()).toEqual(["tv"]);
    store.set("focuspace.owned", "{hỏng");
    expect(readOwned()).toEqual([]);
  });
});
