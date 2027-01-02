import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ enabled: true }));
vi.mock("../../hooks/usePodcastSharingEnabled.js", () => ({
  usePodcastSharingEnabled: () => state.enabled,
}));

import { ShareButton } from "./ShareButton.js";
import {
  ShareDialogForm,
  ShareDialogResult,
  ShareScopeNotice,
  type ShareDialogFormProps,
  type ShareDialogResultProps,
} from "./ShareDialog.js";

const noop = () => undefined;
const URL = "https://radio.example.org/compartido/abc";

const form = (props: Partial<ShareDialogFormProps> = {}) =>
  renderToStaticMarkup(
    <ShareDialogForm
      days={30}
      onDaysChange={noop}
      positionSec={null}
      startAtPosition={false}
      onStartAtPositionChange={noop}
      pending={false}
      onCreate={noop}
      onClose={noop}
      {...props}
    />,
  );

const result = (props: Partial<ShareDialogResultProps> = {}) =>
  renderToStaticMarkup(
    <ShareDialogResult
      url={URL}
      expiresAt={Date.UTC(2027, 1, 1, 12)}
      canShare
      copyFailed={false}
      onShare={noop}
      onCopy={noop}
      onClose={noop}
      {...props}
    />,
  );

describe("ShareButton", () => {
  beforeEach(() => {
    state.enabled = true;
  });
  const render = () =>
    renderToStaticMarkup(<ShareButton target={{ episodeId: 1 }} title="Crónica" className="" />);

  it("ofrece compartir con un nombre accesible", () => {
    expect(render()).toContain('aria-label="Compartir Crónica"');
  });

  it("no aparece si el servidor tiene la función desactivada", () => {
    state.enabled = false;
    expect(render()).toBe("");
  });
});

describe("opciones del enlace", () => {
  it("permite elegir 1, 7, 30 o 90 días, con 30 por defecto", () => {
    const html = form();
    expect(html.match(/<option/g)).toHaveLength(4);
    for (const label of ["1 día", "7 días", "90 días"]) expect(html).toContain(label);
    expect(html).toContain('<option value="30" selected="">30 días</option>');
  });

  it("ofrece el momento actual solo si el episodio está en el reproductor", () => {
    expect(form({ positionSec: 754 })).toContain("Empezar en 12:34");
    expect(form()).not.toContain("Empezar en");
  });

  it("bloquea las acciones mientras crea el enlace", () => {
    expect(form({ pending: true }).match(/disabled=""/g)).toHaveLength(2);
  });

  it("avisa de quién podrá escuchar el contenido", () => {
    const html = renderToStaticMarkup(<ShareScopeNotice kind="episode" />);
    expect(html).toContain("Cualquiera con el enlace podrá escuchar este episodio");
    expect(html).toContain("caduque o lo retires");
  });
});

describe("enlace creado", () => {
  it("ofrece el menú del sistema cuando existe", () => {
    const html = result();
    expect(html).toContain(`value="${URL}"`);
    expect(html).toContain("Compartir…");
    expect(html).toContain("Copiar enlace");
  });

  it("ofrece solo copiar cuando no hay menú del sistema", () => {
    const html = result({ canShare: false });
    expect(html).not.toContain("Compartir…");
    expect(html).toContain("Copiar enlace");
  });

  it("mantiene el enlace a la vista si falla la copia", () => {
    const html = result({ copyFailed: true });
    expect(html).toContain("No se pudo copiar");
    expect(html).toContain(`value="${URL}"`);
  });
});
