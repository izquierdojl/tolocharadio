import { describe, expect, it } from "vitest";
import { MONOGRAM_TONES, monogramInitials, monogramTone } from "./monogram.js";

describe("monogramTone", () => {
  it("es determinista y está en el rango de tonos", () => {
    const names = ["Cadena SER", "Radio Nacional de España", "Los 40", "x", "", "Ñandú FM"];
    for (const name of names) {
      const tone = monogramTone(name);
      expect(tone).toBe(monogramTone(name));
      expect(Number.isInteger(tone)).toBe(true);
      expect(tone).toBeGreaterThanOrEqual(0);
      expect(tone).toBeLessThan(MONOGRAM_TONES);
    }
  });

  it("ignora mayúsculas y espacios sobrantes", () => {
    expect(monogramTone("  Cadena   SER ")).toBe(monogramTone("cadena ser"));
  });

  it("reparte nombres distintos entre varios tonos", () => {
    const tones = new Set(
      ["Cadena SER", "COPE", "Onda Cero", "RNE", "Kiss FM", "Europa FM", "Rock FM", "Radio Clásica", "Catalunya Ràdio", "Canal Sur"].map(monogramTone),
    );
    expect(tones.size).toBeGreaterThan(3);
  });
});

describe("monogramInitials", () => {
  it("toma la inicial de las dos primeras palabras significativas", () => {
    expect(monogramInitials("Cadena SER")).toBe("CS");
    expect(monogramInitials("Radio Nacional de España")).toBe("RN");
    expect(monogramInitials("The Daily")).toBe("D");
  });

  it("usa una sola letra con una sola palabra", () => {
    expect(monogramInitials("cope")).toBe("C");
  });

  it("conserva letras con tilde y la eñe en mayúscula", () => {
    expect(monogramInitials("ñandú radio")).toBe("ÑR");
    expect(monogramInitials("Ágora")).toBe("Á");
  });

  it("acepta dígitos e ignora signos", () => {
    expect(monogramInitials("Los 40 Classic")).toBe("4C");
    expect(monogramInitials("(Radio) - Marca")).toBe("RM");
  });

  it("devuelve cadena vacía sin letras ni dígitos", () => {
    expect(monogramInitials("")).toBe("");
    expect(monogramInitials("  ··· ")).toBe("");
  });

  it("si todo son palabras vacías, las usa igualmente", () => {
    expect(monogramInitials("De la")).toBe("DL");
  });
});
