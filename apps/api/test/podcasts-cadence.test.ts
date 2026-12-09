import { describe, expect, it } from "vitest";
import {
  estimateUpdateFrequency,
  latestTimestamp,
  parseAppleReleaseDate,
  parsePodcastIndexTimestamp,
} from "../src/services/podcasts/cadence.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const BASE = Date.UTC(2026, 0, 1);

function days(values: number[]): number[] {
  return values.map((value) => BASE + value * DAY_MS);
}

describe("estimateUpdateFrequency", () => {
  it("clasifica una cadencia diaria", () => {
    expect(estimateUpdateFrequency(days([0, 1, 2, 3]))).toBe("daily");
  });

  it("clasifica varias publicaciones por semana", () => {
    expect(estimateUpdateFrequency(days([0, 2, 4, 6]))).toBe("several-per-week");
  });

  it("clasifica una cadencia semanal", () => {
    expect(estimateUpdateFrequency(days([0, 7, 14, 21]))).toBe("weekly");
  });

  it("clasifica una cadencia quincenal", () => {
    expect(estimateUpdateFrequency(days([0, 14, 28, 42]))).toBe("biweekly");
  });

  it("clasifica una cadencia mensual", () => {
    expect(estimateUpdateFrequency(days([0, 30, 60, 90]))).toBe("monthly");
  });

  it("clasifica una cadencia trimestral", () => {
    expect(estimateUpdateFrequency(days([0, 90, 180, 270]))).toBe("quarterly");
  });

  it("clasifica una cadencia esporadica", () => {
    expect(estimateUpdateFrequency(days([0, 200, 400, 600]))).toBe("sporadic");
  });

  it("mantiene la cadencia semanal ante una pausa aislada", () => {
    expect(estimateUpdateFrequency(days([0, 7, 14, 84]))).toBe("weekly");
  });

  it("ignora timestamps duplicados", () => {
    expect(estimateUpdateFrequency(days([0, 0, 7, 14]))).toBe("weekly");
  });

  it("devuelve null sin al menos dos fechas distintas", () => {
    expect(estimateUpdateFrequency([])).toBeNull();
    expect(estimateUpdateFrequency([BASE])).toBeNull();
    expect(estimateUpdateFrequency([BASE, BASE])).toBeNull();
    expect(estimateUpdateFrequency([BASE, Number.NaN, Number.POSITIVE_INFINITY])).toBeNull();
  });

  it("acepta fechas desordenadas", () => {
    expect(estimateUpdateFrequency(days([21, 0, 14, 7]))).toBe("weekly");
  });

  it("respeta los limites de cada tramo", () => {
    expect(estimateUpdateFrequency(days([0, 1.4, 2.8]))).toBe("daily");
    expect(estimateUpdateFrequency(days([0, 1.5, 3]))).toBe("several-per-week");
    expect(estimateUpdateFrequency(days([0, 3.9, 7.8]))).toBe("several-per-week");
    expect(estimateUpdateFrequency(days([0, 4, 8]))).toBe("weekly");
    expect(estimateUpdateFrequency(days([0, 10.9, 21.8]))).toBe("weekly");
    expect(estimateUpdateFrequency(days([0, 11, 22]))).toBe("biweekly");
    expect(estimateUpdateFrequency(days([0, 19.9, 39.8]))).toBe("biweekly");
    expect(estimateUpdateFrequency(days([0, 20, 40]))).toBe("monthly");
    expect(estimateUpdateFrequency(days([0, 49.9, 99.8]))).toBe("monthly");
    expect(estimateUpdateFrequency(days([0, 50, 100]))).toBe("quarterly");
    expect(estimateUpdateFrequency(days([0, 129.9, 259.8]))).toBe("quarterly");
    expect(estimateUpdateFrequency(days([0, 130, 260]))).toBe("sporadic");
  });
});

describe("parseAppleReleaseDate", () => {
  it("convierte una fecha ISO a milisegundos", () => {
    expect(parseAppleReleaseDate("2026-11-18T10:30:00Z")).toBe(
      Date.parse("2026-11-18T10:30:00Z"),
    );
  });

  it("acepta fechas futuras", () => {
    const future = "2099-01-01T00:00:00Z";
    expect(parseAppleReleaseDate(future)).toBe(Date.parse(future));
  });

  it("devuelve null para valores ausentes o invalidos", () => {
    expect(parseAppleReleaseDate(undefined)).toBeNull();
    expect(parseAppleReleaseDate(null)).toBeNull();
    expect(parseAppleReleaseDate("")).toBeNull();
    expect(parseAppleReleaseDate("no es una fecha")).toBeNull();
    expect(parseAppleReleaseDate(1700000000)).toBeNull();
  });
});

describe("parsePodcastIndexTimestamp", () => {
  it("convierte segundos a milisegundos", () => {
    expect(parsePodcastIndexTimestamp(1_700_000_000)).toBe(1_700_000_000_000);
  });

  it("tolera marcas ya expresadas en milisegundos", () => {
    expect(parsePodcastIndexTimestamp(1_700_000_000_000)).toBe(1_700_000_000_000);
  });

  it("devuelve null para valores invalidos", () => {
    expect(parsePodcastIndexTimestamp(0)).toBeNull();
    expect(parsePodcastIndexTimestamp(-1)).toBeNull();
    expect(parsePodcastIndexTimestamp("1700000000")).toBeNull();
    expect(parsePodcastIndexTimestamp(Number.NaN)).toBeNull();
    expect(parsePodcastIndexTimestamp(null)).toBeNull();
  });
});

describe("latestTimestamp", () => {
  it("elige la fecha valida mas reciente", () => {
    expect(latestTimestamp(BASE, BASE + 5 * DAY_MS, BASE + 2 * DAY_MS)).toBe(
      BASE + 5 * DAY_MS,
    );
  });

  it("ignora valores ausentes o invalidos", () => {
    expect(latestTimestamp(null, undefined, 0, Number.NaN, BASE)).toBe(BASE);
    expect(latestTimestamp()).toBeNull();
  });
});
