import { beforeEach, describe, expect, it } from "vitest";
import { useAboutModalStore } from "./aboutModal.js";

describe("useAboutModalStore", () => {
  beforeEach(() => {
    useAboutModalStore.setState({ isOpen: false });
  });

  it("abre el diálogo", () => {
    useAboutModalStore.getState().open();

    expect(useAboutModalStore.getState().isOpen).toBe(true);
  });

  it("cierra el diálogo", () => {
    useAboutModalStore.getState().open();
    useAboutModalStore.getState().close();

    expect(useAboutModalStore.getState().isOpen).toBe(false);
  });

  it("vuelve a abrir el diálogo tras cerrarlo", () => {
    useAboutModalStore.getState().open();
    useAboutModalStore.getState().close();
    useAboutModalStore.getState().open();

    expect(useAboutModalStore.getState().isOpen).toBe(true);
  });
});
