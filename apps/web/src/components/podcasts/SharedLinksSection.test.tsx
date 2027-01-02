import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PodcastShare } from "../../lib/types.js";

interface MutationOptions {
  mutationFn: (share: PodcastShare) => Promise<unknown>;
  onSuccess: () => void;
  onSettled: () => unknown;
}
const mocks = vi.hoisted(() => ({
  options: null as unknown,
  revoke: vi.fn(async () => ({ ok: true })),
  invalidate: vi.fn(),
  success: vi.fn(),
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: { items: [] }, isError: false, refetch: vi.fn() }),
  useMutation: (options: unknown) => {
    mocks.options = options;
    return { mutate: vi.fn(), isPending: false };
  },
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
}));
vi.mock("../../lib/api.js", () => ({
  fetchPodcastShares: vi.fn(),
  revokePodcastShare: mocks.revoke,
}));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: vi.fn() } }));

import { SharedLinksSection, SharedLinksView } from "./SharedLinksSection.js";

const share = (overrides: Partial<PodcastShare> = {}): PodcastShare => ({
  id: 5,
  kind: "episode",
  podcastId: 1,
  podcastTitle: "Historias",
  episodeId: 2,
  episodeTitle: "Crónica",
  createdAt: 1,
  expiresAt: Date.UTC(2027, 1, 1, 12),
  ...overrides,
});

const view = (items: PodcastShare[] | undefined, failed = false) =>
  renderToStaticMarkup(
    <SharedLinksView items={items} failed={failed} onRetry={vi.fn()} onRevoke={vi.fn()} />,
  );

describe("SharedLinksView", () => {
  it("muestra el contenido, la caducidad y cómo retirar cada enlace", () => {
    const html = view([
      share(),
      share({ id: 6, kind: "podcast", episodeId: null, episodeTitle: null }),
    ]);
    expect(html).toContain("Episodio de Historias");
    expect(html).toMatch(/Caduca el 0?1 feb 2027/);
    expect(html).toContain('aria-label="Retirar el enlace a Crónica"');
    expect(html).toContain('aria-label="Retirar el enlace a Historias"');
  });

  it("distingue sin enlaces, cargando y error", () => {
    expect(view([])).toContain("No tienes enlaces activos.");
    expect(view(undefined)).toContain("Cargando enlaces…");
    expect(view(undefined, true)).toContain("Reintentar");
  });
});

describe("SharedLinksSection", () => {
  beforeEach(() => vi.clearAllMocks());

  it("al retirar llama a la API, avisa y recarga la lista", async () => {
    renderToStaticMarkup(<SharedLinksSection />);
    const options = mocks.options as MutationOptions;
    await options.mutationFn(share());
    expect(mocks.revoke).toHaveBeenCalledWith(5);
    options.onSuccess();
    expect(mocks.success).toHaveBeenCalledWith("Enlace retirado");
    options.onSettled();
    expect(mocks.invalidate).toHaveBeenCalledWith({ queryKey: ["podcast-shares"] });
  });
});
