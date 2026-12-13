import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Artwork } from "./Artwork.js";
import { isSafeImageUrl, resolveArtwork } from "../lib/artwork.js";
import { monogramTone } from "../lib/monogram.js";

describe("resolveArtwork", () => {
  it("muestra la imagen con una URL http(s) que no ha fallado", () => {
    expect(resolveArtwork("https://ejemplo.com/logo.png", null)).toBe("image");
  });

  it("muestra el monograma tras fallar esa misma URL", () => {
    const url = "https://ejemplo.com/logo.png";
    expect(resolveArtwork(url, url)).toBe("monogram");
  });

  it("vuelve a intentar la imagen cuando cambia la URL", () => {
    expect(resolveArtwork("https://ejemplo.com/b.png", "https://ejemplo.com/a.png")).toBe("image");
  });

  it("muestra el monograma sin URL o con un esquema no seguro", () => {
    expect(resolveArtwork(null, null)).toBe("monogram");
    expect(resolveArtwork(undefined, null)).toBe("monogram");
    expect(resolveArtwork("", null)).toBe("monogram");
    expect(resolveArtwork("javascript:alert(1)", null)).toBe("monogram");
    expect(resolveArtwork("data:image/png;base64,AAAA", null)).toBe("monogram");
    expect(isSafeImageUrl("HTTP://ejemplo.com/x.png")).toBe(true);
  });
});

describe("Artwork", () => {
  it("pinta la imagen diferida, sin referrer y con el ajuste pedido", () => {
    const html = renderToStaticMarkup(
      <Artwork src="https://ejemplo.com/logo.png" name="Cadena SER" fit="contain" className="size-full" />,
    );
    expect(html).toContain("<img");
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('referrerPolicy="no-referrer"');
    expect(html).toContain("object-contain");
    expect(html).not.toContain("data-monogram");
  });

  it("sin imagen pinta las iniciales sobre el tono derivado del nombre, oculto a lectores", () => {
    const html = renderToStaticMarkup(<Artwork src={null} name="Radio Nacional de España" className="size-12" />);
    expect(html).not.toContain("<img");
    expect(html).toContain("data-monogram");
    expect(html).toContain(">RN<");
    expect(html).toContain(`var(--mono-${monogramTone("Radio Nacional de España")})`);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("size-12");
  });

  it("conserva el nombre accesible si se indicó un texto alternativo", () => {
    const html = renderToStaticMarkup(<Artwork src={null} name="COPE" alt="COPE" />);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="COPE"');
    expect(html).not.toContain("aria-hidden");
  });

  it("usa el icono de respaldo cuando el nombre no da iniciales", () => {
    const html = renderToStaticMarkup(<Artwork src={null} name="···" icon={<svg data-icono="" />} />);
    expect(html).toContain("data-icono");
    expect(html).not.toContain("monogram-text");
  });

  it("sin iniciales cuando otro control cubre la miniatura", () => {
    const html = renderToStaticMarkup(<Artwork src={null} name="COPE" showInitials={false} icon={<svg data-icono="" />} />);
    expect(html).toContain("data-monogram");
    expect(html).not.toContain("monogram-text");
    expect(html).not.toContain("data-icono");
  });

  it("en la isla del reproductor aplica los tonos oscuros", () => {
    const html = renderToStaticMarkup(<Artwork src={null} name="COPE" island />);
    expect(html).toContain("tone-island");
  });
});
