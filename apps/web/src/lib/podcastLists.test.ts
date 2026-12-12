import { beforeEach, describe, expect, it, vi } from "vitest";
import { addEpisodeToList, createPodcastList, removeEpisodeFromList, ApiError } from "./api.js";
import {
  LIST_CONFLICT_MESSAGE,
  createListWithEpisode,
  reorderErrorMessage,
  toggleEpisodeInList,
} from "./podcastLists.js";
import type { PodcastList } from "./types.js";

vi.mock("./api.js", () => ({
  addEpisodeToList: vi.fn(),
  createPodcastList: vi.fn(),
  removeEpisodeFromList: vi.fn(),
  ApiError: class extends Error {
    constructor(
      public readonly status: number,
      public readonly code: string,
      message: string,
    ) {
      super(message);
    }
  },
}));

const list: PodcastList = {
  id: 3,
  name: "Viaje",
  description: null,
  kind: "manual",
  rules: null,
  revision: 0,
  episodeCount: 0,
  createdAt: 1,
  updatedAt: 1,
  items: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(createPodcastList).mockResolvedValue({ list });
});

describe("Añadir a lista", () => {
  it("añade el episodio si no estaba", async () => {
    await expect(toggleEpisodeInList({ ...list, containsEpisode: false }, 7)).resolves.toBe(
      "Añadido a «Viaje»",
    );
    expect(addEpisodeToList).toHaveBeenCalledWith(3, 7);
    expect(removeEpisodeFromList).not.toHaveBeenCalled();
  });

  it("lo quita si ya estaba", async () => {
    await expect(toggleEpisodeInList({ ...list, containsEpisode: true }, 7)).resolves.toBe(
      "Quitado de «Viaje»",
    );
    expect(removeEpisodeFromList).toHaveBeenCalledWith(3, 7);
    expect(addEpisodeToList).not.toHaveBeenCalled();
  });

  it("crea una lista con el episodio", async () => {
    await createListWithEpisode("Viaje", 7);
    expect(createPodcastList).toHaveBeenCalledWith({ name: "Viaje" });
    expect(addEpisodeToList).toHaveBeenCalledWith(3, 7);
  });
});

describe("Errores al reordenar", () => {
  it("explica el conflicto con otra sesión", () => {
    expect(reorderErrorMessage(new ApiError(409, "LIST_CONFLICT", "x"))).toBe(LIST_CONFLICT_MESSAGE);
    expect(reorderErrorMessage(new Error("Sin conexión"))).toBe("Sin conexión");
  });
});
