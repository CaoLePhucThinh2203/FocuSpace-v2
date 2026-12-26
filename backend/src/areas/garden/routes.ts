import { Router } from "express";
import type { Db } from "../../lib/prisma";
import { a } from "../../lib/http";
import { optionalAuth } from "../../middleware/auth";
import { publicLimiter, telemetryLimiter } from "../../middleware/rateLimit";
import { scenesService } from "./scenesService";
import { batchSchema, telemetryService } from "./telemetryService";

/** Đình Nhiên — GET /catalog/scenes (N8), POST /telemetry/batch (N9). */
export function gardenRoutes(db: Db) {
  const r = Router();
  const scenes = scenesService(db), telemetry = telemetryService(db);
  r.get("/catalog/scenes", publicLimiter, a(async (_req, res) => {
    res.set("Cache-Control", "public, max-age=3600").json({ scenes: await scenes.layKhungCanh() });
  }));
  r.post("/telemetry/batch", optionalAuth, telemetryLimiter, a(async (req, res) => {
    const b = batchSchema.parse(req.body);
    res.status(202).json({ accepted: await telemetry.nhanLo(b, req.userId) });
  }));
  return r;
}
