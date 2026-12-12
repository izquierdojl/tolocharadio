import { Router, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";
import type { AppContext } from "../context.js";
import { badRequest, forbidden, unauthorized } from "../errors.js";
import { parseIdParam, parseIdQuery } from "../lib/params.js";
import { parseBody } from "../lib/validation.js";
import { requireAuth } from "../middleware/auth.js";

const createSchema = z.object({
  name: z.string(),
  description: z.string().nullable().optional(),
  kind: z.enum(["manual", "smart"]).optional(),
  // Las reglas se validan en el servicio (error 400, no 422 de zod).
  rules: z.unknown().optional(),
});

const updateSchema = z
  .object({
    name: z.string().optional(),
    description: z.string().nullable().optional(),
    kind: z.enum(["manual", "smart"]).optional(),
    rules: z.unknown().optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.description !== undefined ||
      data.kind !== undefined ||
      data.rules !== undefined,
    {
      message: "Debes indicar name, description o rules",
    },
  );

const previewSchema = z.object({
  rules: z.unknown().optional(),
});

const itemSchema = z.object({
  episodeId: z.number().int().positive(),
});

const orderSchema = z.object({
  baseRevision: z.number().int().min(0),
  episodeIds: z.array(z.number().int().positive()),
});

/// Debe montarse antes que `podcastsRouter`, cuya ruta `/podcasts/:podcastId`
/// capturaría `/podcasts/lists`.
export function podcastListsRouter(ctx: AppContext): Router {
  const router = Router();
  const auth = requireAuth(ctx);

  router.use("/podcasts/lists", (_req: Request, _res: Response, next: NextFunction) => {
    if (!ctx.config.podcastsEnabled) {
      next(forbidden("PODCASTS_DISABLED", "La funcionalidad de podcasts esta deshabilitada"));
      return;
    }
    next();
  });

  const userId = (req: Request): number => {
    if (!req.authUser) throw unauthorized();
    return req.authUser.id;
  };

  router.get("/podcasts/lists", auth, (req, res, next) => {
    try {
      const raw = req.query.episodeId;
      const episodeId = raw === undefined ? undefined : parseIdQuery(raw, "episodeId");
      res.json({ lists: ctx.podcastLists.list(userId(req), episodeId) });
    } catch (err) {
      next(err);
    }
  });

  // Antes de las rutas con :listId para que «preview» nunca se lea como id.
  router.post("/podcasts/lists/preview", auth, (req, res, next) => {
    try {
      const body = parseBody(previewSchema, req.body);
      res.json(ctx.podcastLists.preview(userId(req), body.rules));
    } catch (err) {
      next(err);
    }
  });

  router.post("/podcasts/lists", auth, (req, res, next) => {
    try {
      const body = parseBody(createSchema, req.body);
      res.status(201).json({ list: ctx.podcastLists.create(userId(req), body) });
    } catch (err) {
      next(err);
    }
  });

  router.get("/podcasts/lists/:listId", auth, (req, res, next) => {
    try {
      const listId = parseIdParam(req, "listId");
      res.json({ list: ctx.podcastLists.get(userId(req), listId) });
    } catch (err) {
      next(err);
    }
  });

  router.patch("/podcasts/lists/:listId", auth, (req, res, next) => {
    try {
      const listId = parseIdParam(req, "listId");
      const body = parseBody(updateSchema, req.body);
      res.json({ list: ctx.podcastLists.update(userId(req), listId, body) });
    } catch (err) {
      next(err);
    }
  });

  router.delete("/podcasts/lists/:listId", auth, (req, res, next) => {
    try {
      const listId = parseIdParam(req, "listId");
      res.json(ctx.podcastLists.delete(userId(req), listId));
    } catch (err) {
      next(err);
    }
  });

  router.post("/podcasts/lists/:listId/items", auth, (req, res, next) => {
    try {
      const listId = parseIdParam(req, "listId");
      const body = parseBody(itemSchema, req.body);
      const { added, list } = ctx.podcastLists.addItem(userId(req), listId, body.episodeId);
      res.status(added ? 201 : 200).json({ list });
    } catch (err) {
      next(err);
    }
  });

  router.delete("/podcasts/lists/:listId/items/:episodeId", auth, (req, res, next) => {
    try {
      const listId = parseIdParam(req, "listId");
      const episodeId = parseIdParam(req, "episodeId");
      res.json({ list: ctx.podcastLists.removeItem(userId(req), listId, episodeId) });
    } catch (err) {
      next(err);
    }
  });

  router.put("/podcasts/lists/:listId/order", auth, (req, res, next) => {
    try {
      const listId = parseIdParam(req, "listId");
      const body = parseBody(orderSchema, req.body);
      res.json({
        list: ctx.podcastLists.reorder(userId(req), listId, body.baseRevision, body.episodeIds),
      });
    } catch (err) {
      next(err);
    }
  });

  router.post("/podcasts/lists/:listId/play", auth, (req, res, next) => {
    try {
      const id = userId(req);
      const listId = parseIdParam(req, "listId");
      const episodeIds = ctx.podcastLists.episodeIds(id, listId);
      if (episodeIds.length === 0) {
        throw badRequest("LIST_EMPTY", "La lista no tiene episodios");
      }
      res.json({ queue: ctx.podcastQueue.insertAtFront(id, episodeIds) });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
