import type { PodcastUpdateFrequency } from "./types.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const STALE_ACTIVITY_MS = 365 * DAY_MS;

const FREQUENCY_LABELS: Record<PodcastUpdateFrequency, string> = {
  daily: "~diario",
  "several-per-week": "~varias veces por semana",
  weekly: "~semanal",
  biweekly: "~quincenal",
  monthly: "~mensual",
  quarterly: "~trimestral",
  sporadic: "~esporádico",
};

export function formatEstimatedFrequency(
  frequency: PodcastUpdateFrequency | null | undefined,
): string | null {
  if (!frequency) return null;
  return FREQUENCY_LABELS[frequency] ?? null;
}

/** Antigüedad relativa en días, semanas, meses o años; las fechas futuras son «hoy». */
export function formatRelativeAge(
  ts: number | null | undefined,
  now = Date.now(),
): string | null {
  if (typeof ts !== "number" || !Number.isFinite(ts) || ts <= 0) return null;
  const diff = now - ts;
  if (diff <= 0) return "hoy";

  const days = Math.floor(diff / DAY_MS);
  if (days === 0) return "hoy";
  if (days === 1) return "ayer";
  if (days < 7) return `hace ${days} días`;

  const weeks = Math.floor(days / 7);
  if (days < 30) return weeks === 1 ? "hace 1 semana" : `hace ${weeks} semanas`;

  const months = Math.floor(days / 30);
  if (days < 365) return months === 1 ? "hace 1 mes" : `hace ${months} meses`;

  const years = Math.floor(days / 365);
  return years === 1 ? "hace 1 año" : `hace ${years} años`;
}

/** Indica si el último episodio supera un año de antigüedad. */
export function isPodcastActivityStale(
  ts: number | null | undefined,
  now = Date.now(),
): boolean {
  if (typeof ts !== "number" || !Number.isFinite(ts) || ts <= 0) return false;
  return now - ts > STALE_ACTIVITY_MS;
}

export function formatEpisodeDuration(rawSec: number | null | undefined): string | null {
  if (rawSec === null || rawSec === undefined || !Number.isFinite(rawSec) || rawSec <= 0) {
    return null;
  }
  const total = Math.round(rawSec);
  const hh = Math.floor(total / 3600);
  const mm = Math.floor((total % 3600) / 60);
  const ss = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hh > 0 ? `${hh}:${pad(mm)}:${pad(ss)}` : `${mm}:${pad(ss)}`;
}

export function formatEpisodeDate(ts: number | null | undefined): string | null {
  if (!ts) return null;
  return new Date(ts).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
