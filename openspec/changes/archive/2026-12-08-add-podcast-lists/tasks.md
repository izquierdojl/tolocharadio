# Tasks

## 1. Datos

- [x] 1.1 Añadir `podcast_lists` y `podcast_list_items` a `db/schema.ts` y generar la migración; verificar que `db.test.ts` pasa con las tablas nuevas
- [x] 1.2 Proteger `podcast_list_items` en la poda de `catalog.ts`; verificar con una prueba que un episodio antiguo en una lista sobrevive al refresco

## 2. API de listas

- [x] 2.1 Añadir `podcastListsMax` y `podcastListItemsMax` a `Config` y publicarlos con `features.podcastLists` en `/config`; verificar en `config.test.ts` con podcasts habilitados y deshabilitados
- [x] 2.2 Crear el servicio y `routes/podcastLists.ts` (montado antes de `podcastsRouter`) para listar, crear, editar y borrar; verificar con pruebas los escenarios de nombres, límite, propiedad, `401` y `403`
- [x] 2.3 Añadir detalle, alta, baja y consulta `containsEpisode`; verificar con pruebas la idempotencia, el límite y el episodio inexistente
- [x] 2.4 Añadir `PUT /:listId/order`; verificar con pruebas el `409` y el orden incompleto
- [x] 2.5 Implementar `POST /:listId/play` en una transacción del servicio de cola; verificar con pruebas todos los escenarios de la spec y que la cola no cambia ante un error
- [x] 2.6 Documentar endpoints, esquemas, errores y campos nuevos de `/config` en `openapi.ts`; verificar que `openapi.test.ts` pasa y que aparecen en `/api/v1/docs`

## 3. Web

- [x] 3.1 Añadir tipos y funciones de listas al cliente de API; verificar con `npm run verify`
- [x] 3.2 Crear `/podcasts/listas` y la entrada «Listas» en la navegación (crear, editar, borrar con confirmación); verificar con pruebas de componente
- [x] 3.3 Crear `/podcasts/listas/:listId` (quitar, reordenar, aviso de conflicto, estado vacío); verificar con pruebas de componente
- [x] 3.4 Añadir «Reproducir lista»; verificar con una prueba que, habiendo otro episodio sonando, suena el primero de la selección y el orden de la cola es el devuelto por el servidor
- [x] 3.5 Añadir «Añadir a lista» en las filas y la ficha de episodio; verificar con pruebas el alta, la baja y la creación desde el menú
- [x] 3.6 Rotular en la cabecera de Podcasts solo la opción activa; verificar en el navegador que no sobresale a partir de 1024 px

## 4. Integración

- [x] 4.1 Ejecutar `npm run verify:full` y verificar que termina sin errores
- [x] 4.2 Ejecutar `docker compose up --build -d` y un smoke: crear una lista, añadir episodios y reproducirla desde la web

## Workflow follow-up

- Trabajar en rama feature con PR: el change toca el esquema.
- Al archivar, commitear todo (código y specs), fusionar a `main` y publicar con `node scripts/bump.js minor`.
