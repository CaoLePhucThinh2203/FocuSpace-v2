import { Router } from "express";
import type { Db } from "../../lib/prisma";
import { a } from "../../lib/http";
import { optionalAuth } from "../../middleware/auth";
import { telemetryLimiter } from "../../middleware/rateLimit";
import { batchSchema, telemetryService } from "./telemetryService";

/** POST /telemetry/batch. */
export function telemetryRoutes(db: Db) {
  const r = Router();
  const telemetry = telemetryService(db);
  r.post("/telemetry/batch", optionalAuth, telemetryLimiter, a(async (req, res) => {
    const b = batchSchema.parse(req.body);
    res.status(202).json({ accepted: await telemetry.nhanLo(b, req.userId) });
  }));
  return r;
}
