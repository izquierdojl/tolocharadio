# Tasks

## 1. Cimientos: tokens y clase de tarjeta

- [x] 1.1 Trabajar directamente en `main` por decisión del usuario (sin rama feature) y verificar con `git status` que parte limpia.
- [x] 1.2 En `apps/web/src/index.css`, añadir `--elev-sm/md/lg` por tema y exponerlos como `--shadow-sm/md/lg` en `@theme`. Verificar en DevTools que `shadow-md` resuelve a valores distintos en `data-theme="light"` y en `"dark"`.
- [x] 1.3 Cambiar `--surface-soft` del tema oscuro a sólido (`pine-850`). Verificar por cálculo que `--muted` y `--faint` sobre `pine-850` superan 4,5:1 y anotar los ratios en el PR.
- [x] 1.4 Sustituir en menús, diálogos, paneles y tarjetas las sombras de color fijo y `shadow-xl`/`shadow-2xl` por `shadow-md` o `shadow-lg`, conservando las de la isla del reproductor. Verificar con `grep -rnE 'shadow-(black|xl|2xl)' apps/web/src` que solo quedan en `PlayerBar` y `EpisodePlayerControls`, o justificar cada resto.
- [x] 1.5 Añadir `cardInteractive` y `cardLift` a `uiClasses.ts` y aplicarlas en `StationCard`, `StationListItem`, `PodcastCard`, `PodcastListItem`, `PodcastSearchResultCard` y `EpisodeRow`, eliminando `hover:border-pine-600` y el `hover:-translate-y-px` de las filas. Verificar que `grep -rn 'border-pine-600' apps/web/src` no devuelve tarjetas ni filas, y que con movimiento reducido emulado la tarjeta no se desplaza.
- [x] 1.6 Ejecutar `npm run verify` y dejarlo en verde antes de pasar de fase.

## 2. Monogramas e imagen con respaldo

- [x] 2.1 Crear `apps/web/src/lib/monogram.ts` con `monogramTone` (FNV-1a, de 0 a 7) y `monogramInitials`, y su test `monogram.test.ts`. El test cubre: determinismo, rango 0–7, la misma entrada con espacios o mayúsculas da el mismo tono, iniciales de una y dos palabras, acentos («Ñ», «Á») y cadena sin letras (devuelve vacío). Verificar con `npm test -w @tolocharadio/web`.
- [x] 2.2 Añadir `--mono-0..7` y `--mono-fg` por tema en `index.css`, más la clase `.tone-island` con los valores oscuros. Verificar por cálculo que `--mono-fg` sobre cada tono supera 4,5:1 en ambos temas y anotar la tabla en el PR.
- [x] 2.3 Crear `components/Artwork.tsx` (props `src`, `name`, `alt`, `className`, `fit`, `island`, `onError`), con respaldo a monograma `aria-hidden`, iniciales escaladas con `cqmin` y un tamaño por defecto, y un icono genérico si no hay iniciales. Añadir `Artwork.test.tsx` que verifique: imagen cuando la URL es válida, monograma tras disparar `error` en la `<img>`, monograma con `src` nulo o no `http(s)`, y que se invoca `onError`.
- [x] 2.4 Convertir `PodcastCover` en un envoltorio de `Artwork` con la prop opcional `name`, y pasar `name` en los consumidores que tienen el título (`PodcastCard`, `PodcastListItem`, `PodcastSearchResultCard`, `PodcastShow`, `EpisodeRow`, `QueuePanel`, `EpisodeDetailBody`, `TopPodcasts`, `TopEpisodes`, `RecentEpisodes`). Verificar que los tests existentes de podcasts siguen en verde.
- [x] 2.5 Usar `Artwork` en `StationCard` (`fit="contain"`), `StationListItem`, `RecentList` y `TopStations`, manteniendo `SierraEmblem` para las emisoras propias y eliminando los `onError → display:none`. Verificar con `grep -rn 'display = "none"' apps/web/src` que no queda ninguno y, en Explorar, con un favicon roto forzado (URL inválida en DevTools), que aparece el monograma.
- [x] 2.6 Usar `Artwork` con `island` en la miniatura de `PlayerBar` para emisoras y episodios, sustituyendo el icono `Mic` de respaldo. Verificar en tema claro que el monograma del reproductor usa tonos oscuros coherentes con la barra.
- [x] 2.7 Ejecutar `npm run verify` y dejarlo en verde.

## 3. Identidad: portada ambiental, montaña y gráficos

- [x] 3.1 En la cabecera de `PodcastShow`, añadir el halo (la segunda `<img>` difuminada con `aria-hidden`, `referrerPolicy="no-referrer"` y un velo `bg-surface-raised/60`), desmontándolo cuando `Artwork` informe de un fallo. Verificar visualmente el título y las acciones legibles en ambos temas, y la ausencia de halo con una portada rota forzada.
- [x] 3.2 Mover `MountainWall` de `AppShell` al borde superior del reproductor (`absolute bottom-full`, `pointer-events-none`, `aria-hidden`, tono de isla), tanto en el estado vacío como en el activo, y ampliar el `padding-bottom` de `main` con su altura. Verificar a 375px y en escritorio, con radio y con podcast, que la silueta se ve y que el último elemento de la página no queda tapado.
- [x] 3.3 Añadir `--chart-1..8` por tema en `index.css`, cambiar `CHART_COLORS` a `var(--chart-N)` y usar `var(--chart-1)` en `TimelineChart`. Verificar en `/estadisticas` y `/podcasts/estadisticas`, en ambos temas, que las series se distinguen entre sí y del fondo, y que los tests de estadísticas siguen en verde.
- [x] 3.4 Ejecutar `npm run verify` y dejarlo en verde.

## 4. Tema al primer pintado, acción y microtipografía

- [x] 4.1 Añadir en `apps/web/index.html` el script en línea que aplica `data-theme` y `theme-color` desde `localStorage["tolocha:theme"]` (con `try/catch` y oscuro por defecto), con un comentario cruzado en `stores/theme.ts`. Añadir un test que lea `index.html` y compruebe que contiene la misma clave que `theme.ts`. Verificar recargando con tema claro y la red ralentizada (`Slow 4G`) que no hay destello oscuro.
- [x] 4.2 Unificar el lenguaje de acción: «Entrar» de la cabecera con `btnPrimary`, el ítem «Entrar» del menú móvil como ítem destacado en ocre, los CTA de `Home` con `btnPrimary`/`btnSecondary`, los ítems repetidos de los menús de `AppShell` con `menuItem` y el check de la portada con `text-brand`. Verificar con `grep -rn 'bg-pine-600' apps/web/src` que no quedan botones primarios verdes.
- [x] 4.3 Pasar `badge` y los `text-[10px]` a `text-[11px]` (salvo las etiquetas del heatmap si no caben, con su justificación en el PR) y añadir `tabular-nums` a los tiempos y duraciones de `EpisodePlayerControls`, las duraciones de filas y estadísticas, el contador de cola y el bitrate. Verificar a 375px que no hay desbordes y que el contador del episodio en reproducción no desplaza los controles.
- [x] 4.4 Ejecutar `npm run verify` y dejarlo en verde.

## 5. Verificación integrada

- [x] 5.1 Ejecutar `npm run verify:full` (typecheck, lint, tests y build de todos los workspaces) y dejarlo en verde.
- [x] 5.2 Hacer un repaso visual completo en tema claro y oscuro, a 375px y en escritorio, solo con teclado y con `prefers-reduced-motion` emulado: Explorar, Favoritos, Historial, Estadísticas, Podcasts (inicio, ficha, cola, estadísticas), Login y portada pública. Adjuntar capturas antes y después al PR.
- [x] 5.3 Ejecutar `docker compose up --build -d` y un smoke (login, reproducir una emisora y un episodio, cambiar de tema) en la imagen local.
- [x] 5.4 Ejecutar `openspec validate identidad-sierra-expresiva --strict` sin errores.

## Workflow follow-up

- Commitear todo (código y artefactos) directamente en `main` por decisión del usuario y comprobar con `git status` que no queda nada sin commitear.
- Archivar el change y comprobar que el CI del commit está en verde.
- Ya en `main`: `node scripts/bump.js minor`, `git push origin main`, esperar al CI en verde y después `git push origin --tags`.
