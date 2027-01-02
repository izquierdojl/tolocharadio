import { Router, type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import type { AppContext } from "../context.js";
import { AppError, badRequest, forbidden, unauthorized } from "../errors.js";
import { parseIdParam, routeParam } from "../lib/params.js";
import { parseBody } from "../lib/validation.js";
import { requireAuth } from "../middleware/auth.js";
import { proxyEpisodeAudio } from "../services/podcasts/audioProxy.js";

function parsePage(req: Request, defaultLimit: number): { offset: number; limit: number } {
  const offset = req.query.offset === undefined ? 0 : Number(req.query.offset);
  const limit = req.query.limit === undefined ? defaultLimit : Number(req.query.limit);
  if (!Number.isSafeInteger(offset) || offset < 0) {
    throw badRequest("VALIDATION_ERROR", "Parametro offset invalido");
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw badRequest("VALIDATION_ERROR", "Parametro limit invalido");
  }
  return { offset, limit };
}

/// Gestión de enlaces (`/podcasts/shares`, con sesión) y consumo público
/// (`/shares/:token`, sin ella). Debe montarse antes que `podcastsRouter`, cuya
/// ruta `/podcasts/:podcastId` capturaría `/podcasts/shares`.
export function podcastSharesRouter(ctx: AppContext): Router {
  const router = Router();
  const auth = requireAuth(ctx);

  const createSchema = z
    .object({
      episodeId: z.number().int().positive().optional(),
      podcastId: z.number().int().positive().optional(),
      expiresInDays: z.number().int().min(1).max(ctx.config.podcastShareMaxDays).optional(),
    })
    .refine((data) => (data.episodeId === undefined) !== (data.podcastId === undefined), {
      message: "Debes indicar episodeId o podcastId, pero no ambos",
    });

  router.use(
    ["/podcasts/shares", "/shares"],
    (_req: Request, res: Response, next: NextFunction) => {
      res.setHeader("Cache-Control", "no-store");
      if (!ctx.config.podcastsEnabled) {
        next(forbidden("PODCASTS_DISABLED", "La funcionalidad de podcasts esta deshabilitada"));
        return;
      }
      if (!ctx.config.podcastSharingEnabled) {
        next(forbidden("SHARING_DISABLED", "Los enlaces compartidos estan deshabilitados"));
        return;
      }
      next();
    },
  );

  router.get("/podcasts/shares", auth, (req, res) => {
    if (!req.authUser) throw unauthorized();
    res.json({ items: ctx.podcastShares.list(req.authUser.id) });
  });

  router.post("/podcasts/shares", auth, (req, res) => {
    if (!req.authUser) throw unauthorized();
    const body = parseBody(createSchema, req.body);
    const target =
      body.episodeId !== undefined
        ? { episodeId: body.episodeId }
        : { podcastId: body.podcastId! };
    const { share, token } = ctx.podcastShares.create(req.authUser.id, target, body.expiresInDays);
    res.status(201).json({ share, token, path: `/compartido/${token}` });
  });

  router.delete("/podcasts/shares/:shareId", auth, (req, res) => {
    if (!req.authUser) throw unauthorized();
    ctx.podcastShares.revoke(req.authUser.id, parseIdParam(req, "shareId"));
    res.json({ ok: true });
  });

  router.get("/shares/:token", (req, res) => {
    const share = ctx.podcastShares.resolve(routeParam(req, "token"));
    res.json(ctx.podcastShares.publicView(share));
  });

  router.get("/shares/:token/episodes", (req, res) => {
    const share = ctx.podcastShares.resolve(routeParam(req, "token"));
    const page = parsePage(req, ctx.config.podcastEpisodesPageSize);
    res.json(ctx.podcastShares.listEpisodes(share, page));
  });

  // Express atiende también HEAD con esta ruta.
  router.get("/shares/:token/episodes/:episodeId/stream", async (req, res, next) => {
    try {
      const share = ctx.podcastShares.resolve(routeParam(req, "token"));
      const episode = ctx.podcastShares.episodeInScope(share, parseIdParam(req, "episodeId"));
      // `close` llega siempre: al terminar, al abortar y al responder un error.
      res.on("close", ctx.podcastShares.acquireStream(share.id));
      // El origen decide el Content-Type: si fuera HTML, no debe ejecutarse en este dominio.
      res.setHeader("Content-Security-Policy", "sandbox");
      res.setHeader("X-Content-Type-Options", "nosniff");
      // Siempre por el proxy: un 302 revelaría la URL original.
      await proxyEpisodeAudio(req, res, episode, {
        userAgent: ctx.config.radioBrowserAppName,
        noStore: true,
      });
    } catch (err) {
      if (res.headersSent) {
        res.destroy();
        return;
      }
      if (err instanceof AppError && err.status === 429) res.setHeader("Retry-After", "60");
      next(err);
    }
  });

  return router;
}
