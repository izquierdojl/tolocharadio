import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "../lib/types.js";

const state = vi.hoisted(() => ({
  podcasts: true,
  user: null as User | null,
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: { features: { podcasts: state.podcasts } } }),
  useMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));

vi.mock("../lib/api.js", () => ({
  api: { patch: vi.fn(), delete: vi.fn() },
  fetchPublicConfig: vi.fn(),
}));

vi.mock("../stores/auth.js", () => ({
  useAuthStore: (selector: (s: { user: User | null; setUser: () => void }) => unknown) =>
    selector({ user: state.user, setUser: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("react-router-dom", () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

import { Profile } from "./Profile.js";

function makeUser(): User {
  return {
    id: 1,
    email: "user@example.com",
    name: "Usuario",
    theme: "dark",
    defaultSection: "radio",
    defaultView: "explorar",
    defaultPodcastView: "inicio",
    createdAt: 1,
  };
}

function renderProfile(): string {
  return renderToStaticMarkup(<Profile />);
}

describe("Profile: bloque Inicio", () => {
  beforeEach(() => {
    state.podcasts = true;
    state.user = makeUser();
  });

  it("muestra un único bloque con sección y vistas iniciales y un solo botón Guardar", () => {
    const html = renderProfile();

    expect(html).toContain("Inicio");
    expect(html).toContain("Sección inicial");
    expect(html).toContain("Vista inicial de Radio");
    expect(html).toContain("Vista inicial de Podcasts");
    for (const label of [
      "Explorar",
      "Favoritos",
      "Historial",
      "Estadísticas",
      "Mis emisoras",
      "Descubrir",
      "Suscripciones",
      "Cola",
      "Listas",
      "Inicio",
    ]) {
      expect(html).toContain(label);
    }
    expect(html).not.toContain("Vista inicial por defecto");
    expect(html.match(/>Guardar<\/button>/g)).toHaveLength(1);
  });

  it("deshabilita el guardado hasta que haya cambios", () => {
    const html = renderProfile();
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Guardar<\/button>/);
  });

  it("oculta la sección y la vista inicial de Podcasts si están desactivados", () => {
    state.podcasts = false;
    const html = renderProfile();

    expect(html).toContain("Sección inicial");
    expect(html).toContain("Vista inicial de Radio");
    expect(html).not.toContain("Vista inicial de Podcasts");
    expect(html).not.toContain('value="podcasts"');
    expect(html).not.toContain("Descubrir");
    expect(html).not.toContain("defaultPodcastView");
  });
});
