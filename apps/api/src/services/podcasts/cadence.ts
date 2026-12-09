export type PodcastUpdateFrequency =
  | "daily"
  | "several-per-week"
  | "weekly"
  | "biweekly"
  | "monthly"
  | "quarterly"
  | "sporadic";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Estima la cadencia habitual a partir de fechas de publicacion (epoch ms).
 * Usa la mediana de los intervalos para que una pausa o un especial aislado
 * no cambie la etiqueta. Devuelve `null` si no hay al menos dos fechas
 * distintas que permitan calcular un intervalo.
 */
export function estimateUpdateFrequency(
  dates: readonly (number | null | undefined)[],
): PodcastUpdateFrequency | null {
  const unique = [
    ...new Set(
      dates.filter(
        (date): date is number =>
          typeof date === "number" && Number.isFinite(date) && date > 0,
      ),
    ),
  ].sort((a, b) => a - b);

  if (unique.length < 2) return null;

  const intervals: number[] = [];
  for (let i = 1; i < unique.length; i += 1) {
    const diff = unique[i]! - unique[i - 1]!;
    if (diff > 0) intervals.push(diff);
  }
  if (intervals.length === 0) return null;

  intervals.sort((a, b) => a - b);
  const middle = Math.floor(intervals.length / 2);
  const median =
    intervals.length % 2 === 0
      ? (intervals[middle - 1]! + intervals[middle]!) / 2
      : intervals[middle]!;

  return bucketFrequency(median / DAY_MS);
}

function bucketFrequency(days: number): PodcastUpdateFrequency {
  if (days < 1.5) return "daily";
  if (days < 4) return "several-per-week";
  if (days < 11) return "weekly";
  if (days < 20) return "biweekly";
  if (days < 50) return "monthly";
  if (days < 130) return "quarterly";
  return "sporadic";
}

/** Fecha ISO del directorio de Apple (`releaseDate`), en epoch ms. */
export function parseAppleReleaseDate(raw: unknown): number | null {
  if (typeof raw !== "string" || raw.trim() === "") return null;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) && ms > 0 ? ms : null;
}

/**
 * Marca de tiempo de Podcast Index (`newestItemPubdate`), que llega en
 * segundos. Tolera valores que ya vengan en milisegundos.
 */
export function parsePodcastIndexTimestamp(raw: unknown): number | null {
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw <= 0) return null;
  const ms = raw > 1e12 ? raw : raw * 1000;
  return Number.isFinite(ms) && ms > 0 ? ms : null;
}

/** Devuelve la fecha valida mas reciente de las recibidas. */
export function latestTimestamp(
  ...values: readonly (number | null | undefined)[]
): number | null {
  let latest: number | null = null;
  for (const value of values) {
    if (
      typeof value === "number" &&
      Number.isFinite(value) &&
      value > 0 &&
      (latest === null || value > latest)
    ) {
      latest = value;
    }
  }
  return latest;
}
