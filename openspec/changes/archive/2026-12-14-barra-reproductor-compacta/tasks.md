# Tasks

## 1. PlayerBar con cabecera recta y silueta integrada

- [x] 1.1 Retirar `MountainRidge` exterior y aplicar en `PlayerBar` un borde superior recto y una silueta de sierra tenue como fondo interior decorativo (`pointer-events-none`, `aria-hidden`) en estado vacío, radio y podcast; verificar con test de renderizado que no aparece `bottom-full` y que el SVG decorativo sigue presente.
- [x] 1.2 Compactar el estado vacío a una franja recta de una sola línea y reducir paddings verticales de la barra activa; verificar con test de renderizado y revisión visual en móvil y escritorio.
- [x] 1.3 Medir la altura real de `PlayerBar` con `ResizeObserver` y `useLayoutEffect`, exponiendo `--player-bar-height` en `document.documentElement` con limpieza al desmontar; verificar que cambia al alternar vacío/radio/podcast y al redimensionar sin errores en consola.
- [x] 1.4 Añadir pruebas de renderizado de `PlayerBar` para estado vacío, radio y podcast que comprueben la cabecera recta, la silueta accesible/inerte y la estructura de filas; ejecutar `npm run test --workspace apps/web` (o el script equivalente del workspace) y verificar que pasan.
- [x] 1.5 Comprobar contraste del texto y controles de la barra sobre la silueta integrada en tema oscuro y claro, ajustando la opacidad dentro del rango discreto si fuera necesario; verificar que todo texto mantiene ≥ 4,5:1.

## 2. Controles de podcast compactos

- [x] 2.1 Reorganizar `EpisodePlayerControls` con rejilla CSS de orden de DOM estable: en móvil transporte centrado y velocidad en la primera fila con el progreso debajo; desde `sm` transporte, tiempos, deslizador y velocidad en una sola fila; verificar a 360, 640, 768, 1024 y 1280 px sin desbordamiento horizontal.
- [x] 2.2 Ajustar tamaños manteniendo mínimos táctiles (saltos `size-11`, play `size-14` en móvil y `size-12` desde `sm`, velocidad `min-h-11`); verificar con revisión visual y test que los objetivos no bajan de 44 px y el play sigue siendo el mayor.
- [x] 2.3 Actualizar `EpisodePlayerControls.test.tsx` para el nuevo layout y tamaños manteniendo las comprobaciones de orden del DOM y etiquetas accesibles; ejecutar las pruebas del componente y verificar que pasan.

## 3. Espacio inferior dinámico y verificación

- [x] 3.1 Sustituir el `padding-bottom` fijo de `<main>` en `AppShell` por uno basado en `--player-bar-height` más un margen de separación, con valor de reserva antes de la primera medición; verificar que al final de una lista larga el último elemento queda visible por encima del reproductor en móvil y escritorio.
- [x] 3.2 Ejecutar `npm run verify` y verificar que typecheck, lint, tests y build pasan sin errores.
- [x] 3.3 Arrancar la web y revisar visualmente estado vacío, radio y podcast en tema oscuro y claro, móvil y escritorio; confirmar que la barra queda más baja, el borde es recto y la silueta se percibe sutil dentro sin restar legibilidad.

## Workflow follow-up

- Archivar el change y sincronizar las specs cuando la implementación esté verificada y commiteada.
- Generar la release desde `main` según el flujo del proyecto (`node scripts/bump.js minor`).
