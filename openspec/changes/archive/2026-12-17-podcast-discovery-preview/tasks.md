# Tasks

## 1. Modal de previsualización y resolución del feed

- [x] 1.1 Crear el componente `PodcastPreviewDialog` que resuelva el podcast con `resolvePodcastFeed(feedUrl)` mediante una consulta cacheada por `feedUrl` y gestione los estados de carga (`role="status"`), error con botón de reintentar y cierre; verificar con pruebas de componente que cubren carga, error, reintento y que el modal no se cierra solo al fallar
- [x] 1.2 Implementar la accesibilidad y el ciclo de vida del modal siguiendo el patrón de `EpisodeDetailDialog`: foco inicial en cerrar, trampa de tabulador, cierre con botón/Escape/clic fuera, bloqueo de scroll, `role="dialog"`/`aria-modal`, restauración del foco al disparador y que un clic dentro no cierre; verificar con pruebas de componente que cubren cierre y foco
- [x] 1.3 Renderizar la cabecera del podcast (portada, título, autor, descripción breve) y la lista de episodios recortada a los 10 primeros de `episodes.items`, mostrando título, fecha, duración y progreso cuando existan y omitiendo los campos ausentes; verificar con una prueba que, con 20 episodios en la respuesta, solo se renderizan 10 y que los datos opcionales ausentes no rompen la vista

## 2. Apertura desde Descubrir y reproducción compacta

- [x] 2.1 Extender `PodcastSearchResultCard` con un callback `onPreview` y apertura al activar el título (botón accesible) o zonas no interactivas de la tarjeta, ignorando los clics en controles internos como «Suscribirse»; verificar con pruebas de que el clic en la tarjeta/título abre la previsualización y el clic en «Suscribirse» ejecuta la suscripción sin abrirla
- [x] 2.2 Propagar `onPreview` por `TopPodcastsSection` y centralizar el `feedUrl` seleccionado y el render de `PodcastPreviewDialog` en `PodcastSearch`, de modo que búsqueda y ranking compartan el mismo modal; verificar con pruebas de integración de que ambas secciones abren el modal con el `feedUrl` correcto
- [x] 2.3 Crear la fila compacta de episodio dentro del modal usando `useEpisodePlayback(episode, podcast)` con un único control reproducir/pausar/reintentar y sin cola manual, listas, favorito, descarga ni apertura de ficha; verificar con pruebas de que el episodio arranca con el reproductor existente, alterna pausa/reanudación, reintenta en estado fallido y no muestra acciones adicionales
- [x] 2.4 Verificar que reproducir desde el modal registra el episodio como episodio en reproducción en la cola (`PUT /api/v1/podcasts/queue/current`) aunque el usuario no esté suscrito y que abrir/cerrar el modal no interrumpe la reproducción; verificar con una prueba que comprueba la llamada de cola y que el estado del reproductor continúa al cerrar el modal

## 3. Suscripción y enlace «Ver todos»

- [x] 3.1 Mostrar en el modal «Suscribirse» o «Suscrito» según `podcast.isSubscribed` y el resultado de la mutación; al suscribirse llamar a `subscribePodcast`, confirmar con aviso, actualizar el estado e invalidar `podcast-subscriptions` y `podcast-home`; si falla, mostrar error y conservar el estado anterior; verificar con pruebas de éxito, error y podcast ya suscrito
- [x] 3.2 Añadir el enlace «Ver todos» que cierra el modal y navega a `/podcasts/:podcastId`, manteniendo intacto el comportamiento actual de la ficha; verificar con una prueba de navegación/cierre y con la suite existente de `PodcastShow`

## 4. Verificación final

- [x] 4.1 Ejecutar `npm run verify:full` y confirmar que pasan typecheck, lint, pruebas de todos los workspaces y build
- [x] 4.2 Comprobar en `/podcasts/descubrir` el flujo manual: abrir modal desde búsqueda y populares, ver 10 episodios, reproducir sin suscribirse y ver el episodio en `/podcasts/cola`, suscribirse desde el modal, y usar «Ver todos» para llegar a la ficha

## Workflow follow-up

- Revisar los cambios con el flujo de rama/PR o carril directo según el tamaño, y confirmar el smoke en Docker si aplica.
- Archivar el change y seguir las reglas de release descritas en `AGENTS.md` (bump desde `main`, push y tags).
