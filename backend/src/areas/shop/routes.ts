import { Router } from "express";
import { z } from "zod";
import type { Db } from "../../lib/prisma";
import { a } from "../../lib/http";
import { requireAuth } from "../../middleware/auth";
import { userLimiter } from "../../middleware/rateLimit";
import { shopService } from "./shopService";

/** GET /me/wallet (4.15), POST /me/items (4.16). */
export function shopRoutes(db: Db) {
  const r = Router();
  const shop = shopService(db);
  r.get("/me/wallet", requireAuth, userLimiter, a(async (req, res) => res.json(await shop.layVi(req.userId!))));
  r.post("/me/items", requireAuth, userLimiter, a(async (req, res) => {
    const b = z.object({ code: z.string().min(1).max(16) }).parse(req.body);
    res.status(201).json(await shop.muaDoVat(req.userId!, b.code));
  }));
  return r;
}
