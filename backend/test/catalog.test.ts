import { describe, expect, it } from "vitest";
import request from "supertest";
import { seedItemTypes, seedScenes } from "../src/areas/catalog/seed";
import { app, db } from "./setup/db";

describe("GET /catalog/items (H6, H11) — integration", () => {
  it("trả đủ 18 đồ vật sau seed, theo thứ tự danh mục (AC-07.1)", async () => {
    const r = await request(app).get("/api/v1/catalog/items");
    expect(r.status).toBe(200);
    expect(r.body.items).toHaveLength(18);
    expect(r.body.items[0]).toEqual({ code: "tv", name: "Tivi cũ", description: "Tiếng rè nhiễu sóng", group: "sound", width: 26, height: 26, rooms: ["study"], defaultVol: 0.35, removable: true, price: 150 });
  });

  it("lọc room=bed&group=sound trả 7 đồ (AC-07.2)", async () => {
    const r = await request(app).get("/api/v1/catalog/items?room=bed&group=sound");
    expect(r.body.items.map((i: { code: string }) => i.code)).toEqual(["cat", "clock", "radio", "diffuser", "vinyl", "musicbox", "fan"]);
  });

  it("tham số sai trả 400", async () => {
    const r = await request(app).get("/api/v1/catalog/items?room=out");
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("có Cache-Control 1 giờ", async () => {
    expect((await request(app).get("/api/v1/catalog/items")).headers["cache-control"]).toBe("public, max-age=3600");
  });

  it("seeder đồ vật chạy lại vẫn 18 dòng (H6)", async () => {
    await seedItemTypes(db);
    expect(await db.itemType.count()).toBe(18);
  });
  it("seeder chạy được trên DB nạp theo thứ tự cũ (chèn đồ vật mới vào giữa danh mục, sort_order duy nhất)", async () => {
    // DB nạp trước v6.6: chưa có catsit, Đèn bàn 16, Cốc 17
    await db.itemType.delete({ where: { code: "catsit" } });
    await db.itemType.update({ where: { code: "lamp" }, data: { sortOrder: 16 } });
    await db.itemType.update({ where: { code: "cup" }, data: { sortOrder: 17 } });
    await seedItemTypes(db);
    const rows = await db.itemType.findMany({ orderBy: { sortOrder: "asc" }, select: { code: true, sortOrder: true } });
    expect(rows.slice(-3)).toEqual([{ code: "catsit", sortOrder: 16 }, { code: "lamp", sortOrder: 17 }, { code: "cup", sortOrder: 18 }]);
    expect(rows.map((r) => r.sortOrder)).toEqual(rows.map((_, i) => i + 1));
  });
});

describe("GET /catalog/scenes (N4, N8) — integration", () => {
  it("GET /catalog/scenes trả 5 khung cảnh, đúng 1 mặc định là Khu rừng, Cache-Control 1 giờ (AC-07.3)", async () => {
    const r = await request(app).get("/api/v1/catalog/scenes");
    expect(r.status).toBe(200);
    expect(r.headers["cache-control"]).toBe("public, max-age=3600");
    expect(r.body.scenes.map((s: { code: string }) => s.code)).toEqual(["city", "forest", "beach", "glacier", "hill"]);
    expect(r.body.scenes.filter((s: { isDefault: boolean }) => s.isDefault).map((s: { code: string }) => s.code)).toEqual(["forest"]);
  });

  it("seeder khung cảnh chạy lại vẫn 5 dòng (N4)", async () => {
    await seedScenes(db);
    expect(await db.scene.count()).toBe(5);
  });
});
