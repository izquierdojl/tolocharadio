import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { RequestHandler } from "express";
import type { AppContext } from "../context.js";
import { AppError } from "../errors.js";
import { routeParam } from "../lib/params.js";
import type { PublicShareView } from "../services/podcasts/shares.js";

const DESCRIPTION_MAX = 200;

const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]!);
}

function previewTags(view: PublicShareView): string {
  const title = view.episode?.title ?? view.podcast.title;
  const summary = (view.episode ?? view.podcast).description?.replace(/\s+/g, " ").trim();
  const text = [view.episode ? view.podcast.title : view.podcast.author, summary]
    .filter(Boolean)
    .join(" · ");
  const description =
    text.length > DESCRIPTION_MAX ? `${text.slice(0, DESCRIPTION_MAX - 1).trimEnd()}…` : text;
  const image = view.episode?.imageUrl ?? view.podcast.imageUrl;

  const tags: Array<[string, string]> = [
    ["og:site_name", "TolochaRadio"],
    ["og:type", "website"],
    ["og:title", title],
    ["og:description", description],
  ];
  if (image && /^https?:\/\//i.test(image)) tags.push(["og:image", image]);
  return tags
    .map(([property, content]) => `<meta property="${property}" content="${escapeHtml(content)}" />`)
    .join("\n    ");
}

/// HTML de un enlace compartido: la SPA con cabeceras que evitan fugas del enlace
/// y, si está vigente, los metadatos para la vista previa en mensajería.
export function sharedPageHandler(ctx: AppContext, staticDir: string): RequestHandler {
  const indexHtml = resolve(staticDir, "index.html");

  return async (req, res) => {
    const html = await readFile(indexHtml, "utf8");

    let tags: string | null = null;
    if (ctx.config.podcastSharingEnabled) {
      try {
        const share = ctx.podcastShares.resolve(routeParam(req, "token"));
        tags = previewTags(ctx.podcastShares.publicView(share));
      } catch (err) {
        if (!(err instanceof AppError)) throw err;
      }
    }

    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Cache-Control", "no-store");
    res
      .status(tags ? 200 : 404)
      .type("html")
      // Función de reemplazo: un título con «$&» no debe interpretarse como patrón.
      .send(tags ? html.replace("</head>", () => `  ${tags}\n  </head>`) : html);
  };
}
