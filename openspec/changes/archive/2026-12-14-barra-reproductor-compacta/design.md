# Design

## Context

Ver `proposal.md` (Why) y las specs delta `specs/web-ui/spec.md` y `specs/podcast-playback/spec.md`. Estado actual que condiciona el enfoque:

- **`PlayerBar`** (`apps/web/src/components/PlayerBar.tsx`) es una isla oscura fija (`bg-pine-900`) en ambos temas. Renderiza `MountainRidge` como SVG absoluto en `bottom-full`, con 24-32 px de altura fuera de la barra, tanto en estado vacío como activo. El contenido interior está limitado a `max-w-6xl`.
- **`EpisodePlayerControls`** (`apps/web/src/components/podcasts/EpisodePlayerControls.tsx`) apila dos bloques: transporte centrado (saltos `size-11`, play `size-14`) y, debajo, tiempos + deslizador + botón de velocidad (`min-h-11`). Gestiona `MediaSession` en un efecto; no debe tocarse esa lógica.
- **`AppShell`** reserva `pb-[calc(13rem+env(safe-area-inset-bottom))]` fijo en `<main>`, dimensionado para la barra de podcast más alta con cresta exterior.
- **Tests existentes** (`EpisodePlayerControls.test.tsx`) usan `renderToStaticMarkup` y comprueban orden del DOM (`retroceder < play < avanzar < progreso < velocidad`), las clases `size-11`/`size-14` y las etiquetas accesibles.
- No existe test de `PlayerBar`. `PlayerBar` se renderiza siempre en `AppShell`; el estado vacío es una de sus ramas.

## Goals / Non-Goals

**Goals:**

- Reducir la altura de la barra en todos los estados y modos, aprovechando el ancho en escritorio.
- Mantener borde superior recto y una silueta de sierra sutil integrada en el fondo de la barra.
- Ajustar automáticamente el espacio inferior de `<main>` a la altura real de la barra.
- Conservar orden de tabulación, etiquetas accesibles, objetivos táctiles de 44 px, contraste y `MediaSession`.

**Non-Goals:**

- Cambiar la lógica de reproducción, stores, cola, `MediaSession` o el tema visual de la isla.
- Cambiar la cabecera, la navegación o el diseño de las páginas.
- Rediseñar el estado vacío más allá de hacerlo una franja recta y compacta.

## Decisions

### 1. Retirar la cresta exterior y usar una silueta de fondo integrada

Se elimina el `MountainRidge` posicionado con `bottom-full` en todos los estados. Se sustituye por un fondo decorativo absoluto dentro de la barra (`inset-0 overflow-hidden pointer-events-none aria-hidden`), con el SVG de la sierra anclado al borde inferior y estirado a lo ancho (`preserveAspectRatio="none"`), en tono pino y opacidad baja (~6-10 %).

- La barra lleva `border-t border-pine-800/80` (borde recto) y una sombra superior discreta para separarla del contenido.
- Como la barra es una isla oscura en ambos temas, la silueta usa tonos pino fijos (no tokens de tema claro/oscuro). Se valida visualmente y con cálculo que el texto (`pine-100`, `pine-300`, `pine-400`, `ochre-300/400`) mantiene ≥ 4,5:1 sobre el fondo resultante.
- Alternativa descartada: dejar la cresta exterior pero más baja. Seguiría superponiéndose al contenido y consumiendo altura fuera de la barra, y el usuario pidió expresamente borde recto y silueta interior.

### 2. Dos filas en podcast de escritorio y una fila en radio

Se mantiene el breakpoint `sm` (640 px) ya usado por las specs y por el propio reproductor.

- **Radio (>= 640 px):** una sola fila con miniatura, información, copiar enlace, reintentar si aplica, play (`size-11`), volumen y cerrar. Se reduce el padding vertical (`pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]`), quedando en torno a 64 px de alto más el área segura.
- **Podcast (>= 640 px):** dos filas.
  - Fila 1: miniatura, distintivo, título, autor/estado y controles de volumen y cerrar (los ya existentes).
  - Fila 2: `EpisodePlayerControls` pasa a una única línea con transporte a la izquierda, tiempo actual, barra de progreso flexible, duración y velocidad al final.
- **Estado vacío:** una sola franja recta y fina con el mensaje de una línea, sin controles y con la misma silueta tenue de fondo.
- **Móvil (< 640 px):** la fila 1 se mantiene como ahora (miniatura + título + cerrar; volumen oculto). En `EpisodePlayerControls`, el transporte y el selector de velocidad comparten fila y la fila de progreso queda solo con tiempo actual + deslizador + duración.

*Alternativa descartada:* una sola fila también en podcast de escritorio. En 640-1024 px comprimiría demasiado el título y el deslizador, y mezclaría en una línea controles de transporte, edición de posición, velocidad, volumen y cierre.

### 3. `EpisodePlayerControls` con una rejilla CSS y orden de DOM estable

Se conserva un único componente y el orden de DOM actual: transporte → progreso → velocidad. Sobre ese orden se aplica una rejilla CSS:

- **Móvil:** `grid-cols-[1fr_auto_1fr]`; transporte centrado en la columna central de la primera fila, botón de velocidad a la derecha de esa misma fila, y bloque de progreso ocupando toda la segunda fila.
- **Escritorio (`sm:`):** una sola fila con columnas `auto minmax(0,1fr) auto` (transporte, progreso flexible, velocidad).

Ventajas:

- El orden de tabulación sigue siendo `retroceder → play → avanzar → deslizador → velocidad`, coherente con lo visible.
- El transporte permanece centrado en móvil sin posicionamiento absoluto ni solapamientos.
- Las pruebas existentes de orden del DOM siguen siendo válidas; solo cambian las expectativas de tamaño del play.

El botón de play pasa a `size-14` en móvil y `size-12` (48 px) desde `sm`, manteniéndose mayor que los saltos (`size-11`, 44 px) y por encima del mínimo táctil. El botón de velocidad conserva `min-h-11` (44 px) y los tiempos usan `tabular-nums` con ancho fijo.

### 4. Altura real del reproductor expuesta como variable CSS

`PlayerBar` mide su propio alto con `ResizeObserver` sobre el contenedor fijo y escribe `--player-bar-height` en `document.documentElement` (valor en px, redondeado al alza). Usa `useLayoutEffect` para aplicarlo antes del primer pintado y limpia la variable y el observador al desmontar. `AppShell` cambia el padding inferior fijo de `<main>` por `pb-[calc(var(--player-bar-height,9rem)+1.5rem)]`.

- El alto medido ya incluye el `env(safe-area-inset-bottom)` del padding de la barra, así que `<main>` no necesita sumarlo otra vez.
- Se actualiza al cambiar entre vacío, radio y podcast, al redimensionar y al cambiar el tamaño de fuente.
- El valor de reserva (`9rem`) solo actúa antes de la primera medición.
- Alternativa descartada: `padding-bottom` fijo por breakpoint y modo. Duplica el conocimiento de alturas en `AppShell` y se desincroniza con cualquier cambio de contenido o texto.

### 5. Pruebas

- Actualizar `EpisodePlayerControls.test.tsx`: mantiene las comprobaciones de orden y etiquetas; ajusta la comprobación de tamaños (`size-11` saltos, `size-14` móvil / `size-12` escritorio, velocidad con `min-h-11`).
- Añadir pruebas de renderizado de `PlayerBar` para estado vacío, radio y podcast que verifiquen borde recto sin `bottom-full`, presencia de la silueta decorativa con `aria-hidden`/`pointer-events-none` y la estructura de filas.

## Risks / Trade-offs

- **El transporte deja de estar centrado en escritorio** → cambio visual deliberado y aprobado; la spec `podcast-playback` se actualiza y en móvil se conserva centrado.
- **La silueta interior puede quedar imperceptible o restar contraste** → tono pino y opacidad en torno al 8 %, comprobación visual en ambos temas y cálculo de contraste del texto; se ajusta dentro de un rango discreto sin tocar la estructura.
- **Fila de podcast apretada a 640 px** → el deslizador es el único elemento flexible (`minmax(0,1fr)`), los tiempos tienen ancho fijo y el resto son botones de 44-48 px; se verifica a 360, 640, 768, 1024 y 1280 px.
- **Primer pintado con reserva incorrecta o bucles de `ResizeObserver`** → `useLayoutEffect` con medición inicial síncrona, escritura solo si el valor cambia y valor de reserva CSS; el observador se desconecta al desmontar. En renderizado estático (tests/SSR) los efectos no se ejecutan y no hay APIs de navegador asumidas.
- **Tests atados a clases concretas** → se actualizan junto con el layout; las pruebas nuevas priorizan comportamiento visible y accesible frente a clases decorativas.

## Migration Plan

Cambio exclusivamente de interfaz web sin datos ni API; no requiere migración. Si hiciera falta revertir, basta con restaurar los tres componentes y sus pruebas.
