# Proposal

## Why

Tras `pulido-visual-accesible` (v0.50.0) la interfaz es legible y accesible, pero aún no transmite la identidad Sierra con el acabado que ya tiene TolochaHome, que comparte paleta. Ese change dejó pendiente, a propósito, esta «fase de identidad más expresiva». Persisten además aristas visibles. Cuando falla el favicon de una emisora o la portada de un podcast, queda una caja vacía o un icono genérico. Las sombras están fijadas para el tema oscuro y en claro se ven sucias. La silueta de montaña queda tapada por el reproductor. Los gráficos usan colores hexadecimales fijos y los contadores de tiempo «bailan» mientras suena un episodio.

## What Changes

**Cimientos (tokens y clases, sin lógica)**

- Tokens de elevación por tema (`--shadow-sm`, `--shadow-md`, `--shadow-lg`) expuestos en `@theme`. Sustituyen las sombras fijas `shadow-black/30` en tarjetas, menús y paneles.
- `--surface-soft` pasa a ser sólido en tema oscuro, en lugar de translúcido, para que chips, skeletons y fondos de imagen tengan un tono estable.
- Nueva constante `cardInteractive` en `uiClasses.ts`: un único hover y foco para tarjetas y filas (borde de acento `brand`, sombra del tema y elevación con `motion-safe`). Sustituye las variantes `hover:border-pine-600` repartidas por la app.
- Cifras de ancho fijo (`tabular-nums`) en tiempos de reproducción, duraciones, contadores y bitrate.
- Microtipografía: los badges suben de 10px a 11px, y se revisan los `text-[10px]` y `text-[11px]` sueltos.
- Tema aplicado antes del primer pintado: un pequeño script en línea en `index.html` lee la preferencia guardada y fija `data-theme` y `theme-color`. Así se evita el destello oscuro al cargar con tema claro.

**Identidad**

- **Monogramas de respaldo.** Las emisoras y podcasts sin imagen, o con imagen que no carga, muestran sus iniciales sobre un tono Sierra estable derivado del nombre (8 tonos por tema, mediante un hash puro). Se aplica en tarjetas, filas, el reproductor y `PodcastCover`, y sustituye tanto el hueco vacío como el icono genérico.
- **Portada ambiental.** En la ficha de un podcast, su portada se repite difuminada detrás de la cabecera como halo de color. Se hace solo con CSS, sin leer píxeles.
- **Silueta de montaña visible.** La silueta decorativa deja de quedar bajo el reproductor fijo y se reubica donde se percibe, sin restar legibilidad.
- **Gráficos con colores del tema.** La paleta de series (`CHART_COLORS` y el color de `TimelineChart`) pasa a variables CSS con valores por tema.
- **Lenguaje de acción unificado.** «Entrar» en la cabecera, las llamadas a la acción de la portada y los ítems de menú repetidos de `AppShell` adoptan `btnPrimary`, `btnSecondary` y `menuItem`. Desaparece el último primario verde.

**No incluye**

- Rediseño de la navegación (switch Radio/Podcasts y sub-barra de pestañas): queda para un change propio.
- Tema `auto`: toca la API y contradice el requisito «oscuro por defecto».
- Teñir el reproductor con el color dominante de la carátula: necesitaría canvas, y los orígenes externos lo impiden.
- Fuentes web y librerías de animación o de componentes.
- Cambios de API, stores o comportamiento de reproducción.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `web-ui`:
  - Se modifica la elevación de tarjetas: se extiende a tarjetas de podcast y filas, con el acento de marca y respetando el movimiento reducido.
  - Se añaden requisitos para la elevación calibrada por tema, la silueta de montaña visible, la acción principal con estilo único, la imagen de respaldo con monograma, la portada ambiental en la ficha de podcast, las cifras de ancho fijo y el tema aplicado desde el primer pintado.
  - El requisito «Temática visual de la Sierra de Tolocha» no cambia.
- `stats-visualization`: el requisito de legibilidad en temas exige además que los colores de las series de los gráficos se adapten al tema activo.

## Impact

- **Código** (solo presentación):
  - `apps/web/index.html`: script de tema en línea.
  - `apps/web/src/index.css`: tokens de sombra, `surface-soft`, tonos de monograma y colores de gráfico.
  - `components/uiClasses.ts`.
  - Nuevo `lib/monogram.ts`, función pura con test unitario.
  - Nuevo componente presentacional de imagen con respaldo, reutilizado por `StationCard`, `StationListItem`, `PlayerBar`, `PodcastCover` y las filas de episodio.
  - `AppShell.tsx`, `pages/Home.tsx`, `pages/podcasts/PodcastShow.tsx`, `lib/stats.ts`, `components/stats/*` y `components/podcasts/CategoryChart.tsx`.
- **Sin impacto en**: API, esquema, stores, motor de reproducción, manifiesto PWA ni app de escritorio (consume la misma web; su CSP es `null`, así que admite el script en línea).
- **Dependencias**: ninguna nueva; `package.json` no cambia.
- **Carril**: amplio (muchos archivos), así que va por rama feature y PR. Verificación con `npm run verify:full` y un repaso visual en ambos temas, a 375px y con movimiento reducido.
