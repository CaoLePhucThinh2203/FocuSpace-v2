import { Router } from "express";
import { z } from "zod";
import type { Db } from "../../lib/prisma";
import { a } from "../../lib/http";
import { publicLimiter } from "../../middleware/rateLimit";
import { catalogItemsService } from "./catalogItemsService";
import { scenesService } from "./scenesService";

/** GET /catalog/items, GET /catalog/scenes. */
export function catalogRoutes(db: Db) {
  const r = Router();
  const catalog = catalogItemsService(db), scenes = scenesService(db);
  r.get("/catalog/items", publicLimiter, a(async (req, res) => {
    const q = z.object({ room: z.enum(["study", "bed"]).optional(), group: z.enum(["sound", "decor", "desk"]).optional() }).parse(req.query);
    res.set("Cache-Control", "public, max-age=3600").json({ items: await catalog.layDoVat(q.room, q.group) });
  }));
  r.get("/catalog/scenes", publicLimiter, a(async (_req, res) => {
    res.set("Cache-Control", "public, max-age=3600").json({ scenes: await scenes.layKhungCanh() });
  }));
  return r;
}
