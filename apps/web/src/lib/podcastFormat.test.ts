import { describe, expect, it } from "vitest";
import {
  formatEstimatedFrequency,
  formatRelativeAge,
  isPodcastActivityStale,
} from "./podcastFormat.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 9, 12, 0, 0);

describe("formatEstimatedFrequency", () => {
  it("traduce todas las etiquetas", () => {
    expect(formatEstimatedFrequency("daily")).toBe("~diario");
    expect(formatEstimatedFrequency("several-per-week")).toBe("~varias veces por semana");
    expect(formatEstimatedFrequency("weekly")).toBe("~semanal");
    expect(formatEstimatedFrequency("biweekly")).toBe("~quincenal");
    expect(formatEstimatedFrequency("monthly")).toBe("~mensual");
    expect(formatEstimatedFrequency("quarterly")).toBe("~trimestral");
    expect(formatEstimatedFrequency("sporadic")).toBe("~esporádico");
  });

  it("devuelve null sin frecuencia", () => {
    expect(formatEstimatedFrequency(null)).toBeNull();
    expect(formatEstimatedFrequency(undefined)).toBeNull();
  });
});

describe("formatRelativeAge", () => {
  it("muestra hoy para fechas de hoy o futuras", () => {
    expect(formatRelativeAge(NOW - 60 * 60 * 1000, NOW)).toBe("hoy");
    expect(formatRelativeAge(NOW + DAY_MS, NOW)).toBe("hoy");
  });

  it("usa ayer para un día", () => {
    expect(formatRelativeAge(NOW - DAY_MS, NOW)).toBe("ayer");
  });

  it("usa días para menos de una semana", () => {
    expect(formatRelativeAge(NOW - 3 * DAY_MS, NOW)).toBe("hace 3 días");
  });

  it("usa semanas para menos de un mes", () => {
    expect(formatRelativeAge(NOW - 10 * DAY_MS, NOW)).toBe("hace 1 semana");
    expect(formatRelativeAge(NOW - 21 * DAY_MS, NOW)).toBe("hace 3 semanas");
  });

  it("usa meses para menos de un año", () => {
    expect(formatRelativeAge(NOW - 45 * DAY_MS, NOW)).toBe("hace 1 mes");
    expect(formatRelativeAge(NOW - 200 * DAY_MS, NOW)).toBe("hace 6 meses");
  });

  it("usa años a partir de un año", () => {
    expect(formatRelativeAge(NOW - 400 * DAY_MS, NOW)).toBe("hace 1 año");
    expect(formatRelativeAge(NOW - 800 * DAY_MS, NOW)).toBe("hace 2 años");
  });

  it("devuelve null sin fecha válida", () => {
    expect(formatRelativeAge(null, NOW)).toBeNull();
    expect(formatRelativeAge(undefined, NOW)).toBeNull();
    expect(formatRelativeAge(0, NOW)).toBeNull();
    expect(formatRelativeAge(Number.NaN, NOW)).toBeNull();
  });
});

describe("isPodcastActivityStale", () => {
  it("marca como inactivo pasado un año", () => {
    expect(isPodcastActivityStale(NOW - 364 * DAY_MS, NOW)).toBe(false);
    expect(isPodcastActivityStale(NOW - 366 * DAY_MS, NOW)).toBe(true);
  });

  it("no marca sin fecha o con fecha futura", () => {
    expect(isPodcastActivityStale(null, NOW)).toBe(false);
    expect(isPodcastActivityStale(undefined, NOW)).toBe(false);
    expect(isPodcastActivityStale(NOW + DAY_MS, NOW)).toBe(false);
  });
});
