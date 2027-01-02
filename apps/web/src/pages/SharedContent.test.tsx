import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SharedContent as SharedContentData, SharedEpisode } from "../lib/types.js";

const state = vi.hoisted(() => ({
  content: null as unknown,
  error: null as unknown,
  status: "guest",
  hasNextPage: false,
  episodes: [] as unknown[],
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({
    data: state.content ?? undefined,
    error: state.error,
    isError: state.error !== null,
    refetch: vi.fn(),
  }),
  useInfiniteQuery: () => ({
    data: { pages: [{ items: state.episodes }] },
    isPending: false,
    isError: false,
    hasNextPage: state.hasNextPage,
    isFetchingNextPage: false,
  }),
}));
vi.mock("../stores/auth.js", () => ({
  useAuthStore: (selector: (s: { status: string }) => unknown) =>
    selector({ status: state.status }),
}));

import { ApiError } from "../lib/api.js";
import { SharedContent } from "./SharedContent.js";

const episode = (id: number): SharedEpisode => ({
  id,
  title: `Episodio ${id}`,
  description: "Una descripción",
  publishedAt: 1_700_000_000_000,
  durationSec: 1800,
  imageUrl: null,
  episodeNumber: id,
  seasonNumber: 1,
  explicit: false,
});

const podcast: SharedContentData["podcast"] = {
  id: 7,
  title: "Historias",
  author: "Autora",
  description: "Sobre el podcast",
  imageUrl: null,
  categories: [],
  episodeCount: 2,
};

const render = () =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={["/compartido/abc"]}>
      <Routes>
        <Route path="/compartido/:token" element={<SharedContent />} />
      </Routes>
    </MemoryRouter>,
  );

describe("página de un enlace compartido", () => {
  beforeEach(() => {
    state.content = { kind: "episode", expiresAt: 1, podcast, episode: episode(3) };
    state.error = null;
    state.status = "guest";
    state.hasNextPage = false;
    state.episodes = [];
  });

  it("muestra el episodio y su reproductor sin pedir sesión", () => {
    const html = render();
    expect(html).toContain("Episodio 3");
    expect(html).toContain("Historias");
    expect(html).toContain("Una descripción");
    expect(html).toContain('src="/api/v1/shares/abc/episodes/3/stream"');
    expect(html).not.toContain("Iniciar sesión");
    expect(html).not.toContain("Abrir en TolochaRadio");
  });

  it("lista los episodios de un podcast y permite cargar más", () => {
    state.content = { kind: "podcast", expiresAt: 1, podcast, episode: null };
    state.episodes = [episode(1), episode(2)];
    state.hasNextPage = true;
    const html = render();
    expect(html).toContain("Sobre el podcast");
    expect(html).toContain('aria-label="Reproducir Episodio 1"');
    expect(html).toContain('aria-label="Reproducir Episodio 2"');
    expect(html).toContain("Cargar más");
  });

  it("ofrece abrir la aplicación a quien tiene sesión", () => {
    state.status = "authenticated";
    const html = render();
    expect(html).toContain('href="/podcasts/7"');
    expect(html).toContain("Abrir en TolochaRadio");
  });

  it("explica que el enlace no está disponible y qué hacer", () => {
    state.content = null;
    state.error = new ApiError(404, "SHARE_NOT_FOUND", "No existe");
    const html = render();
    expect(html).toContain("Este enlace no está disponible");
    expect(html).toContain("Pide uno nuevo");
  });

  it("permite reintentar ante un fallo pasajero", () => {
    state.content = null;
    state.error = new TypeError("sin red");
    const html = render();
    expect(html).toContain("No se pudo abrir el enlace");
    expect(html).toContain("Reintentar");
  });
});
