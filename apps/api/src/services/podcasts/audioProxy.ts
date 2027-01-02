import { Readable } from "node:stream";
import type { Request, Response } from "express";
import { AppError, serviceUnavailable } from "../../errors.js";
import { fetchFollowingRedirects } from "../../lib/upstream.js";
import { resolveDownloadFilename } from "./downloadFilename.js";

const STREAM_COPY_HEADERS = [
  "content-type",
  "content-length",
  "accept-ranges",
  "content-range",
  "cache-control",
  "etag",
  "last-modified",
] as const;

export interface EpisodeAudioProxyOptions {
  userAgent: string;
  download?: boolean;
  /** Impide que una caché intermedia conserve el audio. */
  noStore?: boolean;
}

/// Sirve el audio original de un episodio a través de la API, con soporte de Range.
/// La autorización corresponde a quien llama; los errores previos a la respuesta se lanzan.
export async function proxyEpisodeAudio(
  req: Request,
  res: Response,
  episode: { id: number; title: string; audioUrl: string },
  options: EpisodeAudioProxyOptions,
): Promise<void> {
  const download = options.download ?? false;
  const controller = new AbortController();
  const abort = () => {
    controller.abort();
    if (!res.writableEnded) res.destroy();
  };
  req.on("close", abort);
  res.on("close", abort);

  const headers: Record<string, string> = {
    "User-Agent": options.userAgent,
    Accept: "audio/*, */*",
    "Accept-Encoding": "identity",
  };
  const rangeHeader = req.headers.range;
  if (typeof rangeHeader === "string" && rangeHeader.trim().length > 0) {
    headers.Range = rangeHeader;
  }

  let origin: globalThis.Response;
  let finalUrl: string;
  try {
    ({ response: origin, finalUrl } = await fetchFollowingRedirects(episode.audioUrl, headers, {
      signal: controller.signal,
    }));
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw serviceUnavailable(
      download ? "DOWNLOAD_UNAVAILABLE" : "STREAM_UNAVAILABLE",
      "No se pudo conectar con el servidor de audio del episodio",
    );
  }

  const resolvedFilename = download
    ? resolveDownloadFilename({
        episodeId: episode.id,
        episodeTitle: episode.title,
        finalUrl,
        contentType: origin.headers.get("content-type"),
        originContentDisposition: origin.headers.get("content-disposition"),
      })
    : null;

  if (origin.status === 416) {
    for (const name of ["content-range", "accept-ranges"] as const) {
      const val = origin.headers.get(name);
      if (val) res.setHeader(name, val);
    }
    if (resolvedFilename) {
      res.setHeader("Content-Disposition", resolvedFilename.contentDisposition);
      res.setHeader("Cache-Control", "private, no-store");
    }
    origin.body?.cancel().catch(() => {});
    res.status(416).end();
    return;
  }

  if (!origin.ok) {
    origin.body?.cancel().catch(() => {});
    throw serviceUnavailable(
      download ? "DOWNLOAD_UNAVAILABLE" : "STREAM_UNAVAILABLE",
      download
        ? "El archivo del episodio no esta disponible en este momento"
        : "El audio del episodio no esta disponible en este momento",
    );
  }

  for (const name of STREAM_COPY_HEADERS) {
    const value = origin.headers.get(name);
    if (value) res.setHeader(name, value);
  }
  if (resolvedFilename) {
    res.setHeader("Content-Disposition", resolvedFilename.contentDisposition);
    res.setHeader("Cache-Control", "private, no-store");
  }
  if (options.noStore) {
    res.setHeader("Cache-Control", "private, no-store");
  }
  if (!res.getHeader("accept-ranges")) {
    res.setHeader("accept-ranges", "bytes");
  }

  res.status(origin.status);

  if (req.method === "HEAD" || !origin.body) {
    origin.body?.cancel().catch(() => {});
    res.end();
    return;
  }

  const stream = Readable.fromWeb(origin.body);
  stream.on("error", abort);
  stream.pipe(res);
}
