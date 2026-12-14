import { describe, expect, it, vi } from "vitest";
import {
  buildStartPreferencesPatch,
  hasStartPreferencesChanges,
  saveStartPreferences,
  startPreferencesErrorMessage,
  startPreferencesFromUser,
  type StartPreferencesValues,
} from "./profilePreferences.js";
import type { UpdateProfileBody, User } from "./types.js";

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    email: "user@example.com",
    name: null,
    theme: "dark",
    defaultSection: "radio",
    defaultView: "explorar",
    defaultPodcastView: "inicio",
    createdAt: 1,
    ...overrides,
  };
}

const SAVED: StartPreferencesValues = {
  defaultSection: "radio",
  defaultView: "explorar",
  defaultPodcastView: "inicio",
};

describe("startPreferencesFromUser", () => {
  it("usa los valores por defecto cuando faltan preferencias", () => {
    expect(startPreferencesFromUser(null)).toEqual(SAVED);
    expect(startPreferencesFromUser(makeUser({ defaultSection: undefined }))).toEqual(SAVED);
  });

  it("lee las preferencias guardadas del perfil", () => {
    expect(
      startPreferencesFromUser(
        makeUser({
          defaultSection: "podcasts",
          defaultView: "mis-emisoras",
          defaultPodcastView: "cola",
        }),
      ),
    ).toEqual({
      defaultSection: "podcasts",
      defaultView: "mis-emisoras",
      defaultPodcastView: "cola",
    });
  });
});

describe("buildStartPreferencesPatch", () => {
  it("devuelve un objeto vacío si no hay cambios", () => {
    const patch = buildStartPreferencesPatch(SAVED, { ...SAVED });
    expect(patch).toEqual({});
    expect(hasStartPreferencesChanges(patch)).toBe(false);
  });

  it("envía solo los campos modificados", () => {
    expect(
      buildStartPreferencesPatch(SAVED, {
        defaultSection: "podcasts",
        defaultView: "estadisticas",
        defaultPodcastView: "cola",
      }),
    ).toEqual({
      defaultSection: "podcasts",
      defaultView: "estadisticas",
      defaultPodcastView: "cola",
    });

    expect(
      buildStartPreferencesPatch(SAVED, {
        ...SAVED,
        defaultView: "mis-emisoras",
      }),
    ).toEqual({ defaultView: "mis-emisoras" });
  });
});

describe("saveStartPreferences", () => {
  it("envía un único PATCH con el conjunto de cambios y devuelve el usuario actualizado", async () => {
    const updated = makeUser({
      defaultSection: "podcasts",
      defaultView: "historial",
      defaultPodcastView: "favoritos",
    });
    const request = vi.fn<(patch: UpdateProfileBody) => Promise<{ user: User }>>(async () => ({
      user: updated,
    }));

    const result = await saveStartPreferences(
      SAVED,
      {
        defaultSection: "podcasts",
        defaultView: "historial",
        defaultPodcastView: "favoritos",
      },
      request,
    );

    expect(result).toBe(updated);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith({
      defaultSection: "podcasts",
      defaultView: "historial",
      defaultPodcastView: "favoritos",
    });
  });

  it("no llama a la API si no hay cambios", async () => {
    const request = vi.fn();
    await expect(saveStartPreferences(SAVED, { ...SAVED }, request)).rejects.toThrow(
      "No hay cambios que guardar",
    );
    expect(request).not.toHaveBeenCalled();
  });

  it("propaga el error de la API y ofrece mensaje por defecto en español", async () => {
    const request = vi.fn(async () => {
      throw new Error("Error de red");
    });
    await expect(
      saveStartPreferences(SAVED, { ...SAVED, defaultView: "favoritos" }, request),
    ).rejects.toThrow("Error de red");
    expect(startPreferencesErrorMessage(new Error("Error de red"))).toBe("Error de red");
    expect(startPreferencesErrorMessage("otro")).toBe(
      "No se pudieron guardar las preferencias de inicio",
    );
  });
});
