# Design

## Context

Ver `proposal.md` (Why) para la motivación y evidencia de la auditoría. Estado relevante hoy:

- Tema por tokens CSS en `apps/web/src/index.css`: `@theme` expone colores semánticos (`--color-surface`, `--foreground`, `--muted`, `--soft`, `--faint`, `--line`, `--brand`, `--mountain`) que se resuelven desde variables por tema (`:root[data-theme="dark"|"light"]`, tema oscuro por defecto y persistido en perfil/localStorage vía `stores/theme.ts`). No hay `@custom-variant` para `dark:`.
- Conviven tokens con clases de escala fijas (`pine-*`, `ochre-*`, `moss-*`, `rose-*`): correctas sobre fondos oscuros/imagen, ilegibles sobre `surface-raised` blanco en tema claro.
- Patrones buenos ya existentes en casa y reutilizables sin dependencias nuevas: trampa de foco con restauración en `EpisodeDetailDialog`, `KeyboardSensor` + `sortableKeyboardCoordinates` en `QueuePanel`, `.drag-handle` de 44px en CSS, retry con `refetch` en `PodcastStatsSummary`/`SectionCard`, precedentemente único de `focus-visible:ring-2` en `HabitsHeatmap`.
- Restricciones del proyecto (AGENTS.md): trabajo spec-driven, español en UI, sin secretos, verificación con `npm run verify:full` y confirmación en Docker tras cambios de backend (aquí solo front, basta verify + build). Rama feature por ser cambio amplio.

## Goals / Non-Goals

**Goals:**

- Cumplir contraste AA (≥ 4,5:1) para todo texto de tamaño normal en ambos temas, tocando tokens antes que sitios.
- Un solo lenguaje visual para botones, inputs, menús, badges, progreso, estados y diálogos, expresado en constantes/clases compartidas, sin tocar handlers ni stores.
- Foco visible global, teclado completo en reordenación y diálogos, targets ≥ 44px en acciones críticas.
- Cero dependencias nuevas y cero cambios de API, datos o comportamiento de reproducción.

**Non-Goals:**

- Rediseño de identidad (fase Sierra expresiva: change posterior y separado).
- Extracción/refactor de componentes con lógica (menús, filas con guards de clic, dnd-kit) más allá de copiar patrones de foco/teclado ya probados.
- Corregir los dos bugs de lógica detectados (`EpisodeQueueMenu` sin `stopPropagation`, código muerto en `Explore.tsx:351`): se dejan anotados para su propio change mínimo.
- Cambiar el manifiesto PWA, los iconos o la ventana de escritorio.

## Decisions

### 1. Tokens antes que sitios: recalibrar en `index.css` y exponer semánticos nuevos

Se ajustan los valores de `--faint` (oscuro) y `--brand` (claro) y se añaden tokens de texto de error/éxito/peligro por tema (p. ej. `--color-danger-text`, `--color-success-text` en `@theme`, resueltos desde variables por tema), validados con cálculo de ratios sobre `surface` y `surface-raised` hasta ≥ 4,5:1. Valores de partida verificados en la auditoría: `--brand` claro a ochre-700 (5,61:1 sobre blanco frente a 4,07:1 actuales); `--faint` oscuro en un peldaño entre el `muted` y el `soft` actuales (≈ 4,8–6,5:1 frente a 2,86:1), manteniendo el orden semántico `foreground > soft > muted > faint`. Los sitios con `text-ochre-300/400`, `text-moss-400`, `text-rose-300/400` y `text-pine-300` **sobre superficies del tema** pasan a `text-brand` o a los tokens nuevos; los que van sobre imagen o sobre la barra de reproductor (isla oscura intencional) no se tocan.

Alternativas descartadas: subir solo los usos concretos a `text-muted` (deja placeholders/enlaces rotos y obliga a cazar decenas de sitios); crear variantes `dark:*` de Tailwind (seguirían `prefers-color-scheme` del SO y desincronizarían el toggle manual guardado en el perfil).

### 2. Fondo temático visible retirando el fondo sólido del contenedor raíz

El degradado ya definido en `body` (fixed) queda tapado por el `bg-surface` del contenedor en `AppShell`. Se retira ese fondo sólido del wrapper (el color de `body` sigue siendo `--surface`, de modo que el overscroll no cambia) y se verifica visualmente que ninguna pantalla dependía de la opacidad del wrapper: las tarjetas ya usan `bg-surface-raised` propio.

Alternativa descartada: mover el degradado al wrapper — duplica la definición y rompe el efecto fijo al hacer scroll.

### 3. Fuente de sistema explícita; ni Google Fonts ni Inter autoalojada

Se sustituye `"Inter"` en `--font-sans` por la pila de sistema (`system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`). Zero coste de red, coherente con el autoalojamiento y con el discurso «Sin seguimiento» de la portada, y la PWA sigue funcionando offline sin cachear fuentes. Se descartan Google Fonts (dependencia externa en cada arranque, contradice la propuesta de privacidad) e Inter autoalojada en woff2 (activos, subconjunto y mantenimiento; no necesarios para el acabado buscado). La pila de sistema ya era de facto lo que se renderizaba: el cambio hace honesta la declaración sin alterar el aspecto percibido.

### 4. Foco visible como regla base global, y quitar los `focus:outline-none` que la anulan

En `@layer base` se define `:focus-visible` con outline/anillo usando un token (`--color-brand` o pine-500, como el precedente del heatmap) y offset sobre `--surface`. Punto crítico: las utilidades `focus:outline-none` de los inputs actuales ganan a la capa base, así que hay que retirarlas (o sustituirlas por el mismo estilo) en los sitios que hoy «compensan» con el borde; si no, la regla global no se vería en campos de texto. Se prefiere una sola regla a repetir `focus-visible:ring-2…` en cientos de elementos. En `prefers-reduced-motion` se añaden `animate-spin`/`animate-pulse` a la lista ya existente en vez de perseguir `motion-safe:` clase a clase.

### 5. Constantes de clase compartidas en un módulo, siguiendo el patrón local existente

La codebase ya usa constantes locales (`fieldClass`, `iconButton`). Se crea `apps/web/src/components/uiClasses.ts` con `btnPrimary`, `btnSecondary`, `btnDanger`, `btnRetry`, `inputClass`, `iconButton`, badges y panel/item de menú, y se migran los sitios repetidos a esas constantes sin cambiar handlers. Criterio único de primario: ocre sólido con texto pine-950 para la acción principal de cada contexto (reproducir, guardar, entrar, reintentar con tono propio), pine-600/blanco deja de ser primario y queda como secundario enfático donde ya aparecía con ese papel; el destructivo usa el token `--danger`. `PageHeader` se extrae como componente solo presentacional (título + subtítulo + acciones) para las cabeceras repetidas.

Alternativa descartada: clases CSS en `@layer components` con `@apply` — viable en Tailwind 4, pero las constantes TS siguen el patrón que el proyecto ya usa y se buscan en el código igual que hoy se busca `fieldClass`.

### 6. Skeletons componiendo alturas reales; error siempre con el `refetch` ya existente

Skeleton mínimo compartido (bloques `animate-pulse bg-surface-soft` con radios reales) montado por cada página/sección reutilizando las alturas que ya tiene el contenido (p. ej. `aspect-video` de `StationCard`, `h-64` de gráficos), envuelto con `role="status"` y texto `sr-only`. Para errores se copia el patrón bueno (`PodcastStatsSummary`/`SectionCard`: mensaje + botón Reintentar → `refetch`) a las páginas que hoy muestran solo un párrafo, reutilizando `EmptyState` con variante `error` (icono de alerta y token de peligro) y variante `compacta` para su uso dentro de tarjetas; se añaden CTA de siguiente paso en los vacíos principales (Favoritos → Explorar, Historial → Explorar).

### 7. Diálogos: portar el patrón de `EpisodeDetailDialog`, sin refactor completo en este change

Se extrae/copia el hook o ayudante de foco (foco inicial, trap de Tab, Escape, restauración vía el elemento que abrió) a `ConfirmDialog`, `AboutModal`, `ListFormDialog` y `SmartListFormDialog`, con `aria-describedby` hacia la descripción. De paso, `ListFormDialog` recibe el mismo `max-h-[92dvh] overflow-y-auto` que sus hermanos. Se hace diálogo a diálogo, conservando sus props y callbacks actuales; unificar la carcasa visual completa de los cuatro queda fuera (es refactor con riesgo de regresión en menús que montan sobre el mismo trap).

### 8. Teclado y targets copiando patrones internos, sin tocar la lógica dnd

Favoritos añade `KeyboardSensor` con `sortableKeyboardCoordinates` exactamente como `QueuePanel.tsx:229` y `aria-label="Reordenar <nombre>"` en las asas (que ya miden 44px vía `.drag-handle`). En podcasts se aplica esa misma clase `.drag-handle` al asa de la cola (hoy 24px) y `min-h-11` a descartar, cancelar suscripción y cierres puntuales, con `gap-2` entre acciones de `EpisodeRow`. Se exceptúan expresamente los icon-buttons densos de `QueueRow` (44px × 5 acciones dejarían el título en ~0 en móvil; su solución —menú «más»— es un change de UX aparte).

### 9. Toasts arriba, con el tema de la app; `theme-color` sincronizado en runtime

El `Toaster` pasa a `position="top-right"` y `theme` ligado al store de tema (componente que lee `useThemeStore`), porque abajo a la derecha tapa los controles del reproductor y la altura varía (radio ≈ 76px, podcast con controles ≈ 170px), lo que haría frágil cualquier `offset` calculado. Arriba solo solapa transitoriamente la cabecera, patrón habitual. La posición se verifica en el tipo `ToasterProps` de la versión instalada de sonner durante la implementación. Además, `applyDocumentTheme` del store de tema actualiza el `<meta name="theme-color">` al color de superficie del tema activo (el manifiesto PWA conserva su color oscuro para la pantalla de instalación; no se toca).

### 10. Estado «sonando» y play siempre visible, a lo `StationCard` pero completo

En `StationCard`/`StationListItem` el botón pasa a mostrar pausa/ecualizador cuando es el elemento en reproducción (la barra ya dibuja el EQ; se reutiliza esa clase) en vez de seguir mostrando «Play» con otro fondo. En `EpisodeRow` el play deja de ser `opacity-0 hover:opacity-100` y queda siempre visible con fondo semitransparente —que es, además, lo que la especificación vigente ya exige para emisoras—. El favicon de `StationCard` pasa de `object-cover` a `object-contain` con fondo suave y padding, para no recortar logos cuadrados/transparentes en el `aspect-video`; con `object-cover` actual muchos logos se ven cortados o borrosos.

## Risks / Trade-offs

- [Recalibrar `--faint`/`--muted` comprime la jerarquía de grises en oscuro] → Mitigación: mantener el orden con un peldaño intermedio y pase visual comparando temas antes/después; `soft` y `foreground` no cambian.
- [La regla global de foco puede verse en elementos que antes no la mostraban (menús, filas clicables)] → Mitigación: `:focus-visible` solo salta con teclado en la práctica; revisar que en filas de episodio/queue el anillo no duplique el foco del botón-título interno.
- [Quitar el fondo del wrapper expone el degradado también tras tarjetas semi… en tema claro el degradado es muy sutil por diseño] → Mitigación: verificación visual en ambos temas y con scroll largo; si el ligero degradado molesta en claro, se reduce su opacidad en esa variable en vez de volver al fondo sólido.
- [Agrandar targets rompe filas densas en 375px (acciones que envuelven, título a ~0)] → Mitigación: solo acciones críticas fuera de `QueueRow`; pase a 375px en cada fila tocada y `gap` revisado.
- [`pb-44` fijo del `main` quedó calibrado para la barra actual; el `safe-area-inset` crece la barra en dispositivos con indicadores y el último contenido podría quedar tapado] → Mitigación: sumar el mismo inset al padding inferior del `main` o verificar el hueco sobrante en podcasts (el caso alto).
- [Tocar clases en sitios con tests puede romper selectores si alguno fijaba clases] → Mitigación: la auditoría confirma que los tests buscan por rol/etiqueta; aun así, `npm run verify` tras cada fase y sin avanzar con rojos.
- [Skeletons con alturas copiadas a mano pueden desajustarse del contenido real (salto menor)] → Mitigación: reutilizar las mismas clases de altura/grid del componente real; cualquier desajuste residual es estrictamente menor que el salto actual texto→rejilla.

## Migration Plan

1. Rama feature desde `main`, trabajo por fases 0→3 con commits por fase revisables (tokens → lenguaje común → estados → interacción).
2. En cada fase: `npm run verify` (typecheck + lint + tests) debe quedar en verde; al cierre, `npm run verify:full` (incluye build de la web) y pase visual en ambos temas (375px, escritorio, solo teclado, movimiento reducido) + `docker compose up --build -d` con smoke, por ser el entregable que se despliega.
3. Sin migración de datos ni de API: el rollback es revertir los commits de la rama (solo presentación); la versión se publica con el procedimiento habitual de release tras archivar el change.
