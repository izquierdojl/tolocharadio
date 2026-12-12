import { describe, expect, it } from "vitest";
import {
  applySmartListPreset,
  buildSmartListRules,
  defaultSmartListRules,
  filterPodcastOptions,
  formStateFromRules,
  smartListSaveBlocker,
  summarizeSmartListRules,
} from "./smartLists.js";

describe("constructor de listas inteligentes", () => {
  it("construye reglas válidas desde el estado por defecto", () => {
    const built = buildSmartListRules(formStateFromRules(null));
    expect(built).toEqual({ rules: defaultSmartListRules(), error: null });
  });

  it("aplica las plantillas de novedades y sin escuchar", () => {
    const novedades = applySmartListPreset("novedades");
    expect(novedades.publishedWithinDays).toBe("7");
    expect(novedades.sort).toBe("recent");

    const sinEscuchar = applySmartListPreset("sin-escuchar");
    expect(sinEscuchar.status).toBe("unplayed");
  });

  it("rechaza reglas inválidas sin construirlas (no se guarda)", () => {
    const base = formStateFromRules(null);
    expect(buildSmartListRules({ ...base, limit: "0" }).error).toContain("límite");
    expect(buildSmartListRules({ ...base, limit: "201" }).error).toContain("límite");
    expect(
      buildSmartListRules({ ...base, minDurationSec: "600", maxDurationSec: "60" }).error,
    ).toContain("duración mínima");
    expect(buildSmartListRules({ ...base, publishedWithinDays: "0" }).error).toContain("ventana");
    expect(buildSmartListRules({ ...base, limit: "0" }).rules).toBeNull();
  });

  it("una vista previa en error bloquea el guardado igual que unas reglas inválidas", () => {
    const valid = buildSmartListRules(formStateFromRules(null));
    expect(smartListSaveBlocker(valid, null)).toBeNull();
    expect(smartListSaveBlocker(valid, "La vista previa falló")).toBe("La vista previa falló");

    const invalid = buildSmartListRules({ ...formStateFromRules(null), limit: "0" });
    expect(smartListSaveBlocker(invalid, null)).toContain("límite");
  });

  it("convierte ida y vuelta entre reglas y formulario", () => {
    const rules = {
      ...defaultSmartListRules(),
      subscribedOnly: false,
      podcastIds: [3, 3, 9],
      categories: ["Historia", "Historia"],
      q: "camión",
      publishedWithinDays: 7,
      seasonNumber: 2,
      limit: 50,
    };
    const built = buildSmartListRules(formStateFromRules(rules));
    expect(built.rules?.podcastIds).toEqual([3, 9]);
    expect(built.rules?.categories).toEqual(["Historia"]);
    expect(built.rules).toMatchObject({ q: "camión", publishedWithinDays: 7, seasonNumber: 2, limit: 50 });
  });
});

describe("selector de podcasts", () => {
  const podcasts = [
    { id: 3, title: "Zeta semanal" },
    { id: 1, title: "Historia semanal" },
    { id: 2, title: "El camión fantasma" },
    { id: 4, title: "Historias de la radio" },
  ];

  it("ordena por título, excluye los elegidos y acota el desplegable", () => {
    const all = filterPodcastOptions(podcasts, "", [2]);
    expect(all.results.map((p) => p.id)).toEqual([1, 4, 3]);

    const limited = filterPodcastOptions(podcasts, "", [], 2);
    expect(limited.results).toHaveLength(2);
    expect(limited.hiddenCount).toBe(2);
  });

  it("filtra sin distinguir acentos ni mayúsculas", () => {
    expect(filterPodcastOptions(podcasts, "camion", []).results.map((p) => p.id)).toEqual([2]);
    expect(filterPodcastOptions(podcasts, "HIST", []).results.map((p) => p.id)).toEqual([1, 4]);
    expect(filterPodcastOptions(podcasts, "inexistente", []).results).toEqual([]);
  });
});

describe("resumen de reglas", () => {
  it("describe el ejemplo de novedades de la semana de determinados podcasts", () => {
    const summary = summarizeSmartListRules(
      {
        ...defaultSmartListRules(),
        podcastIds: [1, 2],
        publishedWithinDays: 7,
      },
      (id) => ({ 1: "Historia semanal", 2: "Tech hoy" })[id],
    );
    expect(summary).toContain("Historia semanal, Tech hoy");
    expect(summary).toContain("últimos 7 días");
  });

  it("describe ámbito, tema, estado y duración", () => {
    const summary = summarizeSmartListRules({
      ...defaultSmartListRules(),
      categories: ["Historia"],
      q: "camion",
      status: "unplayed",
      favoritesOnly: true,
      minDurationSec: 1800,
    });
    expect(summary).toContain("Mis suscripciones");
    expect(summary).toContain("Historia");
    expect(summary).toContain("«camion»");
    expect(summary).toContain("Sin escuchar");
    expect(summary).toContain("Solo favoritos");
    expect(summary).toContain("Desde 30 min");
  });
});
