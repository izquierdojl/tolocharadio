import type { PublicConfig } from "./types.js";

export const SHARE_EXPIRY_DAYS = [1, 7, 30, 90] as const;
export const DEFAULT_SHARE_EXPIRY_DAYS = 30;

/** Compartir solo está disponible si el servidor lo publica en `/config`. */
export function isPodcastSharingEnabled(config: PublicConfig | null | undefined): boolean {
  return Boolean(config?.features?.podcastSharing);
}

/** Enlace completo a partir de la ruta que devuelve la API. */
export function buildShareUrl(origin: string, path: string, startSec: number | null): string {
  const url = new URL(path, origin);
  if (startSec !== null && startSec >= 1) url.searchParams.set("t", String(Math.floor(startSec)));
  return url.toString();
}

/** Segundo de inicio de `?t=`; 0 si falta, no es válido o supera la duración conocida. */
export function parseShareStart(raw: string | null, durationSec: number | null): number {
  if (raw === null || !/^\d{1,6}$/.test(raw)) return 0;
  const start = Number(raw);
  return durationSec !== null && start >= durationSec ? 0 : start;
}

/** Sitúa el audio en el inicio pedido; la duración real puede ser menor que la del feed. */
export function seekToShareStart(
  audio: { currentTime: number; readonly duration: number },
  startSec: number,
): void {
  if (startSec > 0 && startSec < audio.duration) audio.currentTime = startSec;
}

type ShareCapable = { share?: (data: { title: string; url: string }) => Promise<void> };
type ClipboardCapable = { clipboard?: { writeText: (text: string) => Promise<void> } };

export function canShareWithSystem(nav: ShareCapable): boolean {
  return typeof nav.share === "function";
}

/** Abre el menú del sistema. Cerrarlo sin elegir destino (`AbortError`) no es un fallo. */
export async function shareWithSystem(
  nav: ShareCapable,
  data: { title: string; url: string },
): Promise<"shared" | "cancelled" | "failed"> {
  try {
    if (!nav.share) return "failed";
    await nav.share(data);
    return "shared";
  } catch (err) {
    return (err as { name?: string } | null)?.name === "AbortError" ? "cancelled" : "failed";
  }
}

/** Devuelve si se pudo copiar; sin HTTPS el navegador no ofrece portapapeles. */
export async function copyShareUrl(nav: ClipboardCapable, url: string): Promise<boolean> {
  try {
    if (!nav.clipboard) return false;
    await nav.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}
