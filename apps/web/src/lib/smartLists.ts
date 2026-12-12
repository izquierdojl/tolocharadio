import { textMatches } from "./textMatch.js";
import type { SmartListRules, SmartListSort, SmartListStatus } from "./types.js";

export function defaultSmartListRules(): SmartListRules {
  return {
    version: 1,
    subscribedOnly: true,
    podcastIds: [],
    categories: [],
    q: null,
    publishedWithinDays: null,
    status: "all",
    favoritesOnly: false,
    minDurationSec: null,
    maxDurationSec: null,
    seasonNumber: null,
    sort: "recent",
    limit: 200,
  };
}

/// Estado editable del constructor: los números y las listas van como texto.
export interface SmartListFormState {
  subscribedOnly: boolean;
  podcastIds: number[];
  categories: string;
  q: string;
  publishedWithinDays: string;
  status: SmartListStatus;
  favoritesOnly: boolean;
  minDurationSec: string;
  maxDurationSec: string;
  seasonNumber: string;
  sort: SmartListSort;
  limit: string;
}

export function formStateFromRules(rules: SmartListRules | null): SmartListFormState {
  const base = rules ?? defaultSmartListRules();
  return {
    subscribedOnly: base.subscribedOnly,
    podcastIds: [...base.podcastIds],
    categories: base.categories.join(", "),
    q: base.q ?? "",
    publishedWithinDays: base.publishedWithinDays === null ? "" : String(base.publishedWithinDays),
    status: base.status,
    favoritesOnly: base.favoritesOnly,
    minDurationSec: base.minDurationSec === null ? "" : String(base.minDurationSec),
    maxDurationSec: base.maxDurationSec === null ? "" : String(base.maxDurationSec),
    seasonNumber: base.seasonNumber === null ? "" : String(base.seasonNumber),
    sort: base.sort,
    limit: String(base.limit),
  };
}

export type SmartListPreset = "novedades" | "sin-escuchar";

/// Plantillas del constructor: parten de los valores por defecto y ajustan el estado.
export function applySmartListPreset(
  preset: SmartListPreset,
  current: SmartListFormState = formStateFromRules(null),
): SmartListFormState {
  if (preset === "novedades") {
    return { ...current, publishedWithinDays: "7", sort: "recent", status: "all" };
  }
  return { ...current, status: "unplayed" };
}

export type SmartListBuild =
  | { rules: SmartListRules; error: null }
  | { rules: null; error: string };

function parseOptionalInt(
  raw: string,
  label: string,
  min: number,
  max: number,
): { value: number | null; error: string | null } {
  const text = raw.trim();
  if (!text) return { value: null, error: null };
  const value = Number(text);
  if (!Number.isInteger(value) || value < min || value > max) {
    return { value: null, error: `${label} debe ser un entero entre ${min} y ${max}` };
  }
  return { value, error: null };
}

/// Convierte el estado del formulario en reglas, o en el error a mostrar sin guardar.
export function buildSmartListRules(state: SmartListFormState): SmartListBuild {
  const fail = (error: string): SmartListBuild => ({ rules: null, error });

  const categories = state.categories
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
  if (categories.length > 20) return fail("Indica como máximo 20 categorías");
  if (categories.some((c) => c.length > 80)) return fail("Cada categoría debe tener como máximo 80 caracteres");

  const q = state.q.trim();
  if (q.length > 200) return fail("El texto de búsqueda debe tener como máximo 200 caracteres");

  const window = parseOptionalInt(state.publishedWithinDays, "La ventana en días", 1, 365);
  if (window.error) return fail(window.error);
  const minDuration = parseOptionalInt(state.minDurationSec, "La duración mínima", 0, Number.MAX_SAFE_INTEGER);
  if (minDuration.error) return fail(minDuration.error);
  const maxDuration = parseOptionalInt(state.maxDurationSec, "La duración máxima", 0, Number.MAX_SAFE_INTEGER);
  if (maxDuration.error) return fail(maxDuration.error);
  if (
    minDuration.value !== null &&
    maxDuration.value !== null &&
    minDuration.value > maxDuration.value
  ) {
    return fail("La duración mínima no puede ser mayor que la máxima");
  }
  const season = parseOptionalInt(state.seasonNumber, "La temporada", 1, 10_000);
  if (season.error) return fail(season.error);
  const limit = parseOptionalInt(state.limit, "El límite de episodios", 1, 200);
  if (limit.error) return fail(limit.error);

  return {
    error: null,
    rules: {
      version: 1,
      subscribedOnly: state.subscribedOnly,
      podcastIds: [...new Set(state.podcastIds)],
      categories: [...new Set(categories)],
      q: q || null,
      publishedWithinDays: window.value,
      status: state.status,
      favoritesOnly: state.favoritesOnly,
      minDurationSec: minDuration.value,
      maxDurationSec: maxDuration.value,
      seasonNumber: season.value,
      sort: state.sort,
      limit: limit.value ?? 200,
    },
  };
}

export const SMART_LIST_PODCAST_RESULTS_MAX = 8;

export interface PodcastOptionLike {
  id: number;
  title: string;
}

/// Opciones del selector de podcasts: sin los ya elegidos, ordenadas por título,
/// filtradas sin acentos si hay texto, y acotadas para el desplegable.
export function filterPodcastOptions<T extends PodcastOptionLike>(
  podcasts: readonly T[],
  query: string,
  excludedIds: readonly number[],
  limit: number = SMART_LIST_PODCAST_RESULTS_MAX,
): { results: T[]; hiddenCount: number } {
  const excluded = new Set(excludedIds);
  const term = query.trim();
  const matches = podcasts
    .filter((podcast) => !excluded.has(podcast.id))
    .filter((podcast) => !term || textMatches(term, podcast.title))
    .sort((a, b) => a.title.localeCompare(b.title, "es", { sensitivity: "base" }) || a.id - b.id);
  return { results: matches.slice(0, limit), hiddenCount: Math.max(0, matches.length - limit) };
}

/// Motivo por el que no se puede guardar: reglas inválidas o vista previa en error.
export function smartListSaveBlocker(
  built: SmartListBuild,
  previewError: string | null,
): string | null {
  return built.error ?? previewError;
}

const STATUS_LABELS: Record<SmartListStatus, string> = {
  all: "Todos los estados",
  unplayed: "Sin escuchar",
  in_progress: "A medias",
  completed: "Terminados",
};

const SORT_LABELS: Record<SmartListSort, string> = {
  recent: "Más recientes primero",
  oldest: "Más antiguos primero",
  title: "Título (A-Z)",
  duration_desc: "Más largos primero",
  duration_asc: "Más cortos primero",
};

function formatMinutes(sec: number): string {
  return `${Math.round(sec / 60)} min`;
}

/// Resumen legible de las reglas para tarjetas y detalle. `podcastTitle` resuelve nombres si se conocen.
export function summarizeSmartListRules(
  rules: SmartListRules,
  podcastTitle?: (podcastId: number) => string | undefined,
): string {
  const parts: string[] = [];

  if (rules.podcastIds.length > 0) {
    const names = rules.podcastIds
      .map((id) => podcastTitle?.(id))
      .filter((name): name is string => Boolean(name));
    parts.push(
      names.length === rules.podcastIds.length
        ? names.join(", ")
        : `${rules.podcastIds.length} podcasts concretos`,
    );
  } else if (rules.subscribedOnly) {
    parts.push("Mis suscripciones");
  } else {
    parts.push("Todos los podcasts");
  }

  if (rules.categories.length > 0) parts.push(rules.categories.join(", "));
  if (rules.q) parts.push(`«${rules.q}»`);
  if (rules.publishedWithinDays !== null) {
    parts.push(
      rules.publishedWithinDays === 1
        ? "Publicado en el último día"
        : `Publicados en los últimos ${rules.publishedWithinDays} días`,
    );
  }
  if (rules.status !== "all") parts.push(STATUS_LABELS[rules.status]);
  if (rules.favoritesOnly) parts.push("Solo favoritos");
  if (rules.minDurationSec !== null && rules.maxDurationSec !== null) {
    parts.push(`De ${formatMinutes(rules.minDurationSec)} a ${formatMinutes(rules.maxDurationSec)}`);
  } else if (rules.minDurationSec !== null) {
    parts.push(`Desde ${formatMinutes(rules.minDurationSec)}`);
  } else if (rules.maxDurationSec !== null) {
    parts.push(`Hasta ${formatMinutes(rules.maxDurationSec)}`);
  }
  if (rules.seasonNumber !== null) parts.push(`Temporada ${rules.seasonNumber}`);
  parts.push(SORT_LABELS[rules.sort]);
  if (rules.limit !== 200) parts.push(`Máx. ${rules.limit} episodios`);

  return parts.join(" · ");
}
