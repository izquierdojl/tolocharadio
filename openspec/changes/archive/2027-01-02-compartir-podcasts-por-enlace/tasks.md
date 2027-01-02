# Tasks

Cada escenario de las especificaciones necesita al menos una prueba en el grupo que lo implementa.

## 1. Datos y configuración

- [x] 1.1 Añadir `podcast_shares` a `db/schema.ts` y generar la migración; verificar que solo crea la tabla y sus índices, y que que una prueba cubre el borrado en cascada
- [x] 1.2 Añadir `PODCAST_SHARING_ENABLED` y los límites (100 enlaces, 30 días por defecto, 365 como máximo, 10 transmisiones) a `Config`, y publicarlos en `/config`; verificar en `config.test.ts` los escenarios de `public-api`
- [x] 1.3 Documentar la variable en `.env.example`, `docker-compose.yml` y `docs/`, con la necesidad de un servidor accesible por HTTPS; verificar con `docker compose config`
- [x] 1.4 Proteger en la poda de `catalog.ts` los episodios con un enlace de episodio vigente; verificar con pruebas el enlace vigente y el caducado

## 2. Gestión de enlaces en la API

- [x] 2.1 Crear el servicio de enlaces (crear, listar, retirar, resolver token, purgar caducados); verificar con pruebas la caducidad, el límite, el resumen del token y la purga
- [x] 2.2 Crear las rutas `/podcasts/shares`, montadas antes de `podcastsRouter`; verificar con pruebas `201`, `401`, `403`, `404`, `409`, `422`, el enlace ajeno y el listado sin secretos
- [x] 2.3 Documentar los endpoints de gestión y los campos nuevos de `/config` en `openapi.ts`; verificar que `openapi.test.ts` pasa

## 3. Acceso público en la API

- [x] 3.1 Extraer el proxy de audio de `routes/podcasts.ts` a una función común sin cambiar su comportamiento; verificar que `podcasts-stream`, `podcasts-download` y `podcasts-download-token` pasan sin modificarse
- [x] 3.2 Crear `GET /shares/:token` y `GET /shares/:token/episodes` con tipos públicos propios; verificar con pruebas el alcance, la paginación, la respuesta uniforme `404` y que no aparece ninguna URL original ni dato del usuario
- [x] 3.3 Crear `GET` y `HEAD /shares/:token/episodes/:episodeId/stream`; verificar con pruebas `206`, el modo `redirect`, `private, no-store`, el episodio fuera de alcance, el enlace retirado, `503` y que las estadísticas no cambian
- [x] 3.4 Limitar las transmisiones simultáneas por enlace; verificar con pruebas el `429` y que la plaza se libera al terminar, al abortar y al fallar el origen
- [x] 3.5 Servir el HTML de `/compartido/:token` con cabeceras y Open Graph; verificar con pruebas las cabeceras, el escape de un título malicioso y el `404` genérico
- [x] 3.6 Documentar los endpoints públicos en `openapi.ts`, sin seguridad Bearer; verificar que `openapi.test.ts` pasa y que aparecen en `/api/v1/docs`

## 4. Página pública en la web

- [x] 4.1 Añadir los tipos y funciones de enlaces al cliente de API; verificar con `npm run typecheck`
- [x] 4.2 Crear la página `/compartido/:token` fuera de `AppShell`, con reproductor propio, episodios paginados, estado no disponible y «Abrir en TolochaRadio» con sesión; verificar con pruebas de componente
- [x] 4.3 Interpretar `?t=` al iniciar la reproducción; verificar con pruebas unitarias los valores válidos, negativos, no numéricos y mayores que la duración
- [x] 4.4 Excluir `/compartido/` del fallback del Service Worker; verificar en el `sw.js` generado por `npm run build`

## 5. Compartir y gestionar desde la web

- [x] 5.1 Crear el diálogo de compartir (caducidad, momento actual, aviso, copiar y menú del sistema); verificar con pruebas la composición del enlace, el navegador sin menú, la cancelación y el fallo del portapapeles
- [x] 5.2 Añadir «Compartir» a `EpisodeDetailDialog` y `PodcastShow`, visible solo con `features.podcastSharing`; verificar con pruebas ambos estados
- [x] 5.3 Añadir la sección de enlaces compartidos al perfil, con retirada confirmada; verificar con pruebas el listado, la retirada y el estado vacío

## 6. Integración

- [x] 6.1 Ejecutar `npm run verify:full` y verificar que termina sin errores
- [x] 6.2 Construir la imagen y hacer un smoke en un contenedor aislado, sin tocar los datos del que está en uso: crear un enlace de episodio y otro de podcast, abrirlos y escucharlos sin sesión, retirar uno y comprobar que deja de funcionar
- [ ] 6.3 Comprobar en un móvil, por HTTPS, el menú de compartir del sistema y la vista previa en una aplicación de mensajería

## Workflow follow-up

- Trabajar en una rama con PR a `dev`: el change toca el esquema y abre acceso anónimo.
- Pasar `/security-review` antes de fusionar.
- Al archivar, commitear todo (código y specs), fusionar a `dev` y subir la versión con `node scripts/bump.js minor`.
