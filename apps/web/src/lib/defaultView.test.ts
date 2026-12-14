import { describe, expect, it } from "vitest";
import {
  DEFAULT_PODCAST_VIEW_OPTIONS,
  DEFAULT_VIEW_OPTIONS,
  defaultEntryPath,
  defaultPathForSection,
  defaultPodcastViewPath,
  defaultViewPath,
} from "./defaultView.js";

describe("defaultViewPath", () => {
  it("mapea las vistas de radio a sus rutas canónicas", () => {
    expect(defaultViewPath("explorar")).toBe("/explorar");
    expect(defaultViewPath("favoritos")).toBe("/favoritos");
    expect(defaultViewPath("historial")).toBe("/historial");
    expect(defaultViewPath("estadisticas")).toBe("/estadisticas");
    expect(defaultViewPath("mis-emisoras")).toBe("/mis-emisoras");
  });

  it("cae en explorar para valores desconocidos", () => {
    expect(defaultViewPath(null)).toBe("/explorar");
    expect(defaultViewPath("otra")).toBe("/explorar");
  });

  it("expone las cinco opciones de radio en español", () => {
    expect(DEFAULT_VIEW_OPTIONS.map((o) => o.label)).toEqual([
      "Explorar",
      "Favoritos",
      "Historial",
      "Estadísticas",
      "Mis emisoras",
    ]);
  });
});

describe("defaultPodcastViewPath", () => {
  it("mapea las vistas de podcasts a sus rutas canónicas", () => {
    expect(defaultPodcastViewPath("inicio")).toBe("/podcasts");
    expect(defaultPodcastViewPath("descubrir")).toBe("/podcasts/descubrir");
    expect(defaultPodcastViewPath("suscripciones")).toBe("/podcasts/suscripciones");
    expect(defaultPodcastViewPath("cola")).toBe("/podcasts/cola");
    expect(defaultPodcastViewPath("listas")).toBe("/podcasts/listas");
    expect(defaultPodcastViewPath("favoritos")).toBe("/podcasts/favoritos");
    expect(defaultPodcastViewPath("estadisticas")).toBe("/podcasts/estadisticas");
  });

  it("cae en inicio para valores desconocidos", () => {
    expect(defaultPodcastViewPath(null)).toBe("/podcasts");
    expect(defaultPodcastViewPath("otra")).toBe("/podcasts");
  });

  it("expone las siete opciones de podcasts en español", () => {
    expect(DEFAULT_PODCAST_VIEW_OPTIONS.map((o) => o.label)).toEqual([
      "Inicio",
      "Descubrir",
      "Suscripciones",
      "Cola",
      "Listas",
      "Favoritos",
      "Estadísticas",
    ]);
  });
});

describe("defaultEntryPath", () => {
  it("lleva a la vista de podcasts elegida cuando la sección inicial es podcasts", () => {
    expect(
      defaultEntryPath({
        defaultSection: "podcasts",
        defaultView: "favoritos",
        defaultPodcastView: "cola",
      }),
    ).toBe("/podcasts/cola");
  });

  it("cae en /podcasts si la sección es podcasts sin vista guardada", () => {
    expect(defaultEntryPath({ defaultSection: "podcasts", defaultView: "favoritos" })).toBe(
      "/podcasts",
    );
    expect(defaultEntryPath({ defaultSection: "podcasts", defaultPodcastView: "otra" })).toBe(
      "/podcasts",
    );
  });

  it("respeta la vista de radio cuando la sección inicial es radio", () => {
    expect(
      defaultEntryPath({
        defaultSection: "radio",
        defaultView: "historial",
        defaultPodcastView: "cola",
      }),
    ).toBe("/historial");
    expect(defaultEntryPath({ defaultView: "mis-emisoras" })).toBe("/mis-emisoras");
    expect(defaultEntryPath({ defaultView: "favoritos" })).toBe("/favoritos");
    expect(defaultEntryPath({ defaultSection: "radio", defaultView: "estadisticas" })).toBe(
      "/estadisticas",
    );
  });

  it("cae en /explorar sin sección ni vista guardada", () => {
    expect(defaultEntryPath(null)).toBe("/explorar");
    expect(defaultEntryPath({})).toBe("/explorar");
  });
});

describe("defaultPathForSection", () => {
  it("usa la vista preferida de cada sección al cambiar en el selector", () => {
    const user = { defaultView: "mis-emisoras", defaultPodcastView: "suscripciones" };

    expect(defaultPathForSection("radio", user)).toBe("/mis-emisoras");
    expect(defaultPathForSection("podcasts", user)).toBe("/podcasts/suscripciones");
  });

  it("cae en las vistas por defecto si no hay preferencias guardadas", () => {
    expect(defaultPathForSection("radio", null)).toBe("/explorar");
    expect(defaultPathForSection("podcasts", null)).toBe("/podcasts");
    expect(defaultPathForSection("podcasts", { defaultPodcastView: "otra" })).toBe("/podcasts");
  });
});
