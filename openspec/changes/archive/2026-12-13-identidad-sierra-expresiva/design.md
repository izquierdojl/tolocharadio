# Design

## Context

La motivación está en `proposal.md` (Why) y los requisitos en `specs/web-ui` y `specs/stats-visualization`. Este es el estado de partida que condiciona el enfoque.

- **Tokens.** `apps/web/src/index.css` define la paleta (`pine-*`, `ochre-*`, `moss-*`) y unos tokens semánticos que se resuelven por tema con `:root[data-theme]`. No hay tokens de sombra: se usan sombras de Tailwind con color fijo (`shadow-xl shadow-black/30`, `shadow-black/40`, `shadow-2xl`, `shadow-ochre-900/30`; unas 27 apariciones). En tema oscuro, `--surface-soft` es translúcido (`rgb(15 26 18 / 0.5)`).
- **Clases compartidas.** `components/uiClasses.ts` ya centraliza botones, inputs, badges y menús, una decisión del change anterior. No hay una clase común para el hover de tarjetas y filas.
- **Imágenes.** Hay tres patrones distintos:
  - `StationCard`, `StationListItem` y `PlayerBar` ocultan la `<img>` en `onError`, y queda un hueco.
  - `PodcastCover` usa un icono genérico sobre un degradado pine fijo. Tiene 10 consumidores y algunos no le pasan el nombre.
  - `RecentList` y `TopStations` (estadísticas) usan favicons sin respaldo.
- **Reproductor.** `PlayerBar` es una «isla» oscura (pine fijo) en ambos temas, y es una decisión que se mantiene. Siempre se renderiza para usuarios autenticados, con un estado vacío cuando no suena nada.
- **Montaña.** `MountainWall` está en el flujo, después de `main`, y la tapa el reproductor fijo.
- **Gráficos.** `CHART_COLORS` (`lib/stats.ts`) son 10 hex fijos que usan `GenreCountryCharts`, `TopStations`, `TopPodcasts` y `CategoryChart`. `TimelineChart` fija `#c0883e`. El proyecto ya pasa `stroke="var(--line)"` a Recharts, así que las variables CSS en atributos SVG están probadas.
- **Tema.** `stores/theme.ts` aplica `data-theme` al importarse el módulo, es decir, después de cargar el JS. `index.html` trae un solo `theme-color` oscuro. No hay CSP que impida un script en línea: la API no fija cabeceras CSP y Tauri tiene `csp: null`.
- **Referencia visual.** TolochaHome (`izquierdojl/tolochahome`), con la misma paleta, resuelve sombras por tema (`--sombra-sm/md`), un `surface-soft` sólido y monogramas con hash FNV-1a y 8 tonos `--mono-*`.

## Goals / Non-Goals

**Goals:**

- Que los tokens decidan el aspecto: sombras, superficies, monogramas y series de gráfico por tema, sin colores fijos en los componentes para estas piezas.
- Un único punto de respaldo de imagen para todo el producto.
- Cero cambios en props de datos, handlers, stores y tests que buscan por rol o etiqueta.

**Non-Goals:**

- Extraer primitivas React tipo `Boton` o `Tarjeta` como en TolochaHome. El proyecto ya eligió constantes de clase y duplicar los dos enfoques crearía deuda.
- Reestilizar el reproductor como superficie temática (sigue siendo una isla oscura).
- Cambiar la estructura de navegación de la cabecera.

## Decisions

### 1. Sombras como tokens por tema que sobrescriben la escala de Tailwind

Se definen `--shadow-sm`, `--shadow-md` y `--shadow-lg` en `@theme`, apuntando a variables por tema (`--elev-sm/md/lg`): negras y densas en oscuro, en tono pine y suaves en claro, como `--sombra-*` de TolochaHome. De paso se rehacen las utilidades `shadow-sm`, `shadow-md` y `shadow-lg`. Se sustituyen las sombras con color fijo y `shadow-xl`/`shadow-2xl` de menús, diálogos y tarjetas por `shadow-md` (tarjetas en hover) y `shadow-lg` (menús, diálogos, paneles).

Las sombras propias de la isla del reproductor (`shadow-ochre-900/30` del botón de reproducción) se quedan como están: la isla es oscura en ambos temas.

*Alternativa descartada:* añadir variantes de color de sombra por sitio. Obliga a recordar dos clases en cada uso y no se adapta al tema.

### 2. `surface-soft` sólido en oscuro

`--surface-soft` pasa de translúcido a `pine-850` (`#122016`). Así los chips, skeletons y fondos de imagen no cambian de tono según lo que haya debajo, sobre todo ahora que el degradado ambiental es visible.

Hay que comprobar el contraste de `--faint` y `--muted` sobre `pine-850`, que debe ser de al menos 4,5:1. Es prácticamente igual al de `surface-raised` (`pine-900`), pero se comprueba con cálculo.

### 3. `cardInteractive` en `uiClasses.ts`

Una constante con borde `border-line`, `hover:border-brand`, `focus-within:border-brand`, `hover:shadow-md` y transición, más una variante `cardLift` con `motion-safe:hover:-translate-y-0.5 motion-safe:focus-within:-translate-y-0.5` para las tarjetas de rejilla. Las filas no se desplazan; solo cambian borde y sombra.

La aplican `StationCard`, `StationListItem`, `PodcastCard`, `PodcastListItem`, `PodcastSearchResultCard` y `EpisodeRow`. Se elimina `hover:-translate-y-px` en las filas, porque desplazar filas en listas densas provoca un temblor visual. El zoom de imagen de `StationCard` se conserva, con `motion-safe:`.

### 4. Monogramas: función pura más tokens, en un único componente `Artwork`

- **`lib/monogram.ts`.** Exporta dos funciones puras con test unitario:
  - `monogramTone(name): 0..7`, un hash FNV-1a de 32 bits sobre el nombre normalizado (minúsculas, sin espacios extremos), portado de TolochaHome.
  - `monogramInitials(name)`: hasta 2 letras o dígitos, la inicial de las dos primeras palabras significativas, en mayúsculas y normalizando acentos con `normalize("NFD")`. Si no hay ninguna, devuelve cadena vacía.
- **Tokens.** `--mono-0..7` y `--mono-fg` por tema en `index.css`, con los tonos de TolochaHome (pino, musgo, ocre, arcilla, pizarra, ciruela, verde azulado y arena). Se validan a 4,5:1 o más para las iniciales.
- **`components/Artwork.tsx`.** Es presentacional y recibe `src`, `name`, `alt`, `className`, `fit` (`cover` o `contain`) y `island`. Lleva el estado `failed`, igual que `PodcastCover` hoy, con `loading="lazy"`, `referrerPolicy="no-referrer"` y solo URLs `http(s)`.
  - Si no hay imagen o falla, pinta un `<span aria-hidden>` con las iniciales sobre `var(--mono-N)`. Las iniciales se escalan con `container-type: size` y una unidad `cqmin`, de modo que el mismo componente sirve para 40px y para `aspect-video`.
  - Si `name` está vacío o no da iniciales, se muestra un icono genérico sobre el tono.
- **Consumidores.**
  - `PodcastCover` se convierte en un envoltorio de `Artwork` y gana la prop opcional `name`. Así no se tocan sus 10 consumidores, solo se les añade `name` donde el título está disponible.
  - `StationCard`, `StationListItem`, `PlayerBar`, `RecentList` y `TopStations` pasan a usar `Artwork`.
  - Las emisoras propias (`isCustom`) conservan `SierraEmblem`.
- **Isla del reproductor.** La prop `island` añade la clase `.tone-island`, que redefine localmente `--mono-*` con los valores oscuros, para que en tema claro el monograma del reproductor no salga en pastel sobre la barra oscura.

*Alternativas descartadas:*

- Usar el color dominante de la imagen: requiere canvas, y los orígenes externos lo impiden.
- Usar `id` en lugar del nombre para el hash: los resultados de búsqueda externa no tienen `id` local estable, y con el nombre el tono es el mismo en cualquier pantalla.
- Un componente por tipo (`StationArt` y `PodcastArt`): duplica la lógica de fallo.

### 5. Portada ambiental solo con CSS

En la cabecera de `PodcastShow`, un contenedor `relative isolate overflow-hidden` con una segunda `<img>` de la misma URL detrás: `absolute inset-0 -z-10 scale-125 object-cover blur-3xl opacity-30 saturate-150`, con `aria-hidden` y `alt=""`. Encima, un velo `bg-surface-raised/60` garantiza la legibilidad en claro y en oscuro. La segunda imagen solo se monta mientras la portada principal no haya fallado. Para ello, `Artwork` acepta un `onError` opcional que invoca además de activar su propio respaldo, y `PodcastShow` guarda un `coverFailed` local que desmonta el halo. El navegador la sirve desde la caché HTTP, así que no hay doble descarga.

*Alternativa descartada:* `background-image: url(...)` en línea. Pierde `referrerPolicy="no-referrer"`, que es un requisito de privacidad del proyecto.

### 6. Silueta de montaña como horizonte del reproductor

`MountainWall` deja de renderizarse en el flujo y pasa a ser decoración `pointer-events-none aria-hidden` anclada al borde superior del reproductor fijo: `absolute bottom-full inset-x-0 h-6 sm:h-8`. El reproductor se renderiza siempre en la zona autenticada, también en su estado vacío, así que el horizonte se ve en todas las pantallas interiores sin ocupar espacio de contenido.

El `padding-bottom` de `main` se amplía en la altura de la silueta para que el último elemento no quede bajo ella. La silueta, con su forma original de picos, usa el tono de la isla del reproductor (`pine-900` con la misma opacidad que la barra) en ambos temas, para leerse como el perfil superior de la barra y no como una mancha suelta sobre el contenido.

*Alternativa descartada:* ponerla bajo la cabecera sticky. Competiría con la navegación y desplazaría el contenido.

### 7. Colores de gráfico como variables CSS

`CHART_COLORS` pasa a ser `["var(--chart-1)", …, "var(--chart-8)"]`. Se reducen de 10 a 8 porque los últimos eran casi duplicados. Los valores por tema viven en `index.css`: en oscuro, los actuales; en claro, un paso más oscuros (por ejemplo `ochre-600`, `pine-500` y musgo oscuro) para distinguirse sobre blanco. `TimelineChart` usa `var(--chart-1)`.

Los consumidores ya usan `CHART_COLORS[i % length]`, así que el cambio no afecta a su lógica. El degradado de área de `TimelineChart`, si usa `stopColor`, también acepta `var()`.

### 8. Script de tema en línea en `index.html`

Un `<script>` en línea, de unas 10 líneas y antes del CSS, lee `localStorage["tolocha:theme"]` dentro de `try/catch`, fija `document.documentElement.dataset.theme` (`dark` por defecto) y actualiza `meta[name=theme-color]` con los mismos valores que `applyDocumentTheme` (`#0f1a12` y `#eef3ef`).

`stores/theme.ts` sigue siendo la fuente de verdad. La clave y los colores se duplican, con un comentario cruzado en ambos sitios, y un test de `theme.ts` verifica que la clave no cambia sin actualizar el HTML: el test lee `index.html` del sistema de archivos con `node:fs`. La preferencia del perfil sigue aplicándose al cargar el usuario, como hoy.

### 9. Microtipografía y cifras

- `badge` y los `text-[10px]` pasan a `text-[11px]`. En el heatmap se mantiene el tamaño de la etiqueta del eje si no cabe, y se revisa a 375px.
- `tabular-nums` en el tiempo y la duración de `EpisodePlayerControls`, las duraciones de filas y estadísticas, el contador de cola y el bitrate.

### 10. Lenguaje de acción

- «Entrar» de la cabecera usa `btnPrimary`, que en el menú móvil es su equivalente de ítem destacado.
- Los CTA de la portada usan `btnPrimary` y `btnSecondary`, con `px-6` de layout.
- Los ítems repetidos del menú de usuario y del menú hamburguesa de `AppShell` usan `menuItem`.
- El check de la portada pasa de `text-ochre-400` a `text-brand`.

## Risks / Trade-offs

- **[Sobrescribir `shadow-sm/md/lg` cambia sombras que nadie ha revisado]** → Mitigación: el barrido de la tarea 1 lista todos los usos (`grep shadow`) y se revisan en ambos temas.
- **[Los monogramas pueden «gritar» en rejillas con muchas emisoras sin logo]** → Mitigación: tonos apagados de la paleta Sierra, no saturados, con validación visual en Explorar filtrando por un país con pocos favicons.
- **[La segunda `<img>` difuminada cuesta en móviles modestos]** → Mitigación: solo en la ficha de podcast, una instancia, con `blur` en GPU. Si se nota, el difuminado se reduce a `blur-2xl` u `opacity-20` sin cambiar el diseño.
- **[La silueta sobre el reproductor tapa la última línea de contenido]** → Mitigación: ampliar `pb` de `main` con la altura de la silueta y repasar a 375px en podcasts (el reproductor más alto).
- **[La clave del tema duplicada en el script y en el store puede divergir]** → Mitigación: comentario cruzado y test que lee `index.html`.
- **[Unidades `cqmin` en navegadores antiguos]** → Mitigación: hay soporte en todos los navegadores de 2023 en adelante y en el WebView de Tauri. Como respaldo, un `font-size` por defecto razonable antes de la declaración con `cqmin`.
- **[Tests que dependan del `<img>` oculto o del icono de `PodcastCover`]** → Mitigación: `npm run verify` tras cada fase y ajustar los tests a roles y etiquetas si alguno fijaba la estructura.

## Migration Plan

1. Rama `feat/identidad-sierra-expresiva` desde `main`, con commits por fase revisables: cimientos, después monogramas, después identidad (portada ambiental, montaña, gráficos), después acción y tipografía.
2. `npm run verify` en verde al cerrar cada fase. Al final, `npm run verify:full`, repaso visual en ambos temas (375px, escritorio, solo teclado y movimiento reducido) y `docker compose up --build -d` con smoke, porque es el entregable que se despliega.
3. PR a `main` con los checks `quality` y `docker`. Tras fusionar y archivar, release `minor` según `AGENTS.md`.
4. No hay migración de datos ni de API. El rollback consiste en revertir el merge.
