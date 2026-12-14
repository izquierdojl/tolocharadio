import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../hooks/useVersionCheck.js", () => ({
  useVersionCheck: () => ({
    current: "0.52.0",
    latest: null,
    hasUpdate: false,
    releaseUrl: null,
  }),
}));

vi.mock("../hooks/usePwaUpdate.js", () => ({
  usePwaUpdate: () => ({ swWaiting: false, applySwUpdate: vi.fn() }),
}));

vi.mock("../lib/desktop.js", () => ({
  isDesktop: () => false,
  onShellVersion: () => () => undefined,
}));

import { AboutModal } from "./AboutModal.js";

describe("AboutModal", () => {
  it("muestra la fila Cliente Android con enlace externo seguro", () => {
    const html = renderToStaticMarkup(<AboutModal open onClose={() => undefined} />);
    const androidUrl = "https://www.github.com/izquierdojl/tolocharadio-android";

    expect(html).toContain("Cliente Android");
    expect(html).toContain(`href="${androidUrl}"`);
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Repositorio");
    expect(html).toContain("https://www.github.com/izquierdojl/tolocharadio");
  });
});
