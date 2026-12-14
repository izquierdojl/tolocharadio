import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "../lib/types.js";

const router = vi.hoisted(() => ({ pathname: "/explorar" }));
const queryState = vi.hoisted(() => ({ podcasts: true, queueCount: 0 }));
const authState = vi.hoisted(() => ({
  status: "authenticated" as "loading" | "authenticated" | "guest",
  user: null as User | null,
}));

vi.mock("react-router-dom", () => ({
  useLocation: () => ({ pathname: router.pathname }),
  useNavigate: () => vi.fn(),
  NavLink: ({
    to,
    end,
    children,
    className,
    ...rest
  }: {
    to: string;
    end?: boolean;
    children?: React.ReactNode | ((state: { isActive: boolean }) => React.ReactNode);
    className?: string | ((state: { isActive: boolean }) => string);
  }) => {
    const active = end
      ? router.pathname === to
      : router.pathname === to || router.pathname.startsWith(`${to}/`);
    const cls = typeof className === "function" ? className({ isActive: active }) : className;
    const content = typeof children === "function" ? children({ isActive: active }) : children;
    return (
      <a href={to} className={cls} {...rest}>
        {content}
      </a>
    );
  },
  Outlet: () => null,
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: ({ queryKey }: { queryKey: unknown[] }) => {
    if (queryKey[0] === "config") {
      return { data: { features: { podcasts: queryState.podcasts } } };
    }
    if (queryKey[0] === "podcast-queue-count") {
      return { data: { count: queryState.queueCount } };
    }
    return { data: undefined };
  },
}));

vi.mock("../lib/api.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/api.js")>();
  return {
    ...actual,
    fetchPublicConfig: vi.fn(),
    fetchPodcastQueueCount: vi.fn(),
  };
});

vi.mock("../stores/player.js", () => ({
  usePlayerStore: () => ({}),
}));

vi.mock("../stores/auth.js", () => ({
  useAuthStore: Object.assign(
    (selector: (s: { status: string; user: User | null }) => unknown) => selector(authState),
    { getState: () => ({ ...authState, logout: vi.fn() }) },
  ),
}));

import { AuthenticatedMenuActions, Header } from "./AppShell.js";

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

function renderHeader(): string {
  return renderToStaticMarkup(<Header />);
}

function linkMarkup(html: string, href: string): string {
  const start = html.indexOf(`href="${href}"`);
  if (start < 0) return "";
  const from = html.lastIndexOf("<a", start);
  const end = html.indexOf("</a>", start);
  return html.slice(from, end + 4);
}

describe("Header: navegación colapsada y cabecera", () => {
  beforeEach(() => {
    router.pathname = "/explorar";
    queryState.podcasts = true;
    queryState.queueCount = 0;
    authState.status = "authenticated";
    authState.user = makeUser();
  });

  it("muestra solo la etiqueta activa en Radio y deja el resto como iconos accesibles", () => {
    const html = renderHeader();
    const active = linkMarkup(html, "/explorar");
    const inactive = linkMarkup(html, "/favoritos");

    expect(active).toContain('title="Explorar"');
    expect(active).toContain(">Explorar</span>");
    expect(active).toMatch(/<span class="inline">Explorar<\/span>/);
    expect(inactive).toContain('title="Favoritos"');
    expect(inactive).toContain(">Favoritos</span>");
    expect(inactive).toMatch(/<span class="sr-only">Favoritos<\/span>/);
  });

  it("aplica la misma regla colapsada en Podcasts", () => {
    router.pathname = "/podcasts/descubrir";
    const html = renderHeader();
    const active = linkMarkup(html, "/podcasts/descubrir");
    const inactive = linkMarkup(html, "/podcasts");

    expect(active).toMatch(/<span class="inline">Descubrir<\/span>/);
    expect(active).toContain('title="Descubrir"');
    expect(inactive).toMatch(/<span class="sr-only">Inicio<\/span>/);
    expect(inactive).toContain('title="Inicio"');
  });

  it("no muestra iconos sueltos de GitHub ni de vista con sesión en escritorio", () => {
    const html = renderHeader();

    expect(html).not.toContain('aria-label="Repositorio en GitHub"');
    expect(html).not.toContain("Cambiar a vista de");
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain("Usuario");
  });

  it("mantiene el icono de GitHub para invitados en escritorio", () => {
    authState.status = "guest";
    authState.user = null;
    const html = renderHeader();

    expect(html).toContain('aria-label="Repositorio en GitHub"');
    expect(html).toContain('href="https://www.github.com/izquierdojl/tolocharadio"');
    expect(html).toContain("Entrar");
  });
});

describe("AuthenticatedMenuActions", () => {
  it("respeta el orden acordado en el menú de usuario y en el hamburguesa", () => {
    const html = renderToStaticMarkup(<AuthenticatedMenuActions onClose={vi.fn()} />);
    const labels = [
      "Perfil",
      "Tema claro",
      "Vista de lista",
      "GitHub",
      "Acerca de...",
      "Cerrar sesión",
    ];
    const positions = labels.map((label) => html.indexOf(label));

    for (const [index, position] of positions.entries()) {
      expect(position, labels[index]).toBeGreaterThanOrEqual(0);
      if (index > 0) expect(position).toBeGreaterThan(positions[index - 1]!);
    }
    expect(html).toContain('href="https://www.github.com/izquierdojl/tolocharadio"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Vista de lista");
  });
});
