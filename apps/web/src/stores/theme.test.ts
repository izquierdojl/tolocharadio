import { describe, expect, it } from "vitest";
import indexHtml from "../../index.html?raw";
import { STORAGE_KEY, THEME_COLORS } from "./theme.js";

describe("tema antes del primer pintado", () => {
  it("el script en línea de index.html usa la misma clave que el store", () => {
    expect(indexHtml).toContain(`getItem("${STORAGE_KEY}")`);
  });

  it("el script en línea usa los mismos colores de barra que el store", () => {
    expect(indexHtml).toContain(`"${THEME_COLORS.light}"`);
    expect(indexHtml).toContain(`"${THEME_COLORS.dark}"`);
  });

  it("el script se ejecuta antes de cargar la aplicación", () => {
    expect(indexHtml.indexOf('getItem("tolocha:theme")')).toBeLessThan(indexHtml.indexOf("/src/main.tsx"));
  });
});
