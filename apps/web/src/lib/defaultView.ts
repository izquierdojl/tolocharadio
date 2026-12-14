import type { UserDefaultPodcastView, UserDefaultView } from "./types.js";

export const DEFAULT_VIEW_OPTIONS: Array<{ value: UserDefaultView; label: string; path: string }> = [
  { value: "explorar", label: "Explorar", path: "/explorar" },
  { value: "favoritos", label: "Favoritos", path: "/favoritos" },
  { value: "historial", label: "Historial", path: "/historial" },
  { value: "estadisticas", label: "Estadísticas", path: "/estadisticas" },
  { value: "mis-emisoras", label: "Mis emisoras", path: "/mis-emisoras" },
];

export const DEFAULT_PODCAST_VIEW_OPTIONS: Array<{
  value: UserDefaultPodcastView;
  label: string;
  path: string;
}> = [
  { value: "inicio", label: "Inicio", path: "/podcasts" },
  { value: "descubrir", label: "Descubrir", path: "/podcasts/descubrir" },
  { value: "suscripciones", label: "Suscripciones", path: "/podcasts/suscripciones" },
  { value: "cola", label: "Cola", path: "/podcasts/cola" },
  { value: "listas", label: "Listas", path: "/podcasts/listas" },
  { value: "favoritos", label: "Favoritos", path: "/podcasts/favoritos" },
  { value: "estadisticas", label: "Estadísticas", path: "/podcasts/estadisticas" },
];

export function defaultViewPath(view: UserDefaultView | string | null | undefined): string {
  const found = DEFAULT_VIEW_OPTIONS.find((o) => o.value === view);
  return found ? found.path : "/explorar";
}

export function defaultPodcastViewPath(
  view: UserDefaultPodcastView | string | null | undefined,
): string {
  const found = DEFAULT_PODCAST_VIEW_OPTIONS.find((o) => o.value === view);
  return found ? found.path : "/podcasts";
}

/// Ruta inicial preferida de una sección concreta (Radio o Podcasts).
export function defaultPathForSection(
  section: string | null | undefined,
  user:
    | {
        defaultView?: string | null;
        defaultPodcastView?: string | null;
      }
    | null
    | undefined,
): string {
  if (section === "podcasts") return defaultPodcastViewPath(user?.defaultPodcastView);
  return defaultViewPath(user?.defaultView);
}

/// Ruta de entrada tras iniciar sesión o abrir la raíz, según la sección inicial.
export function defaultEntryPath(
  user:
    | {
        defaultSection?: string | null;
        defaultView?: string | null;
        defaultPodcastView?: string | null;
      }
    | null
    | undefined,
): string {
  return defaultPathForSection(user?.defaultSection, user);
}
