import { Router } from "express";
import { z } from "zod";
import type { Db } from "../../lib/prisma";
import { a } from "../../lib/http";
import { requireAuth } from "../../middleware/auth";
import * as rl from "../../middleware/rateLimit";
import { statsService } from "./statsService";

/** GET /me/stats. */
export function statsRoutes(db: Db) {
  const r = Router();
  const stats = statsService(db);
  r.get(
    "/me/stats",
    requireAuth,
    rl.userLimiter,
    a(async (req, res) => {
      const q = z
        .object({
          range: z.enum(["7d", "30d", "all"]).default("7d"),
          tz: z
            .string()
            .default("Asia/Ho_Chi_Minh")
            .refine((tz) => {
              try {
                new Intl.DateTimeFormat("en", { timeZone: tz });
                return true;
              } catch {
                return false;
              }
            }, "Múi giờ không hợp lệ."),
        })
        .parse(req.query);
      res.json(await stats.layThongKe(req.userId!, q.range, q.tz));
    }),
  );
  return r;
}
