# Tasks

## 1. Dominio y cálculo de cadencia (API)

- [x] 1.1 Añadir `PodcastUpdateFrequency` y los campos `latestEpisodeAt`, `episodeCount` y `estimatedFrequency` a `PodcastSearchResult` en `apps/api/src/services/podcasts/discovery.ts`; verificar con `npm --workspace @tolocharadio/api run typecheck`.
- [x] 1.2 Crear la función pura de estimación de cadencia (deduplicar timestamps, intervalos positivos, mediana y tramos del diseño) en un módulo propio de `apps/api/src/services/podcasts/`; verificar con tests unitarios de diario, semanal, mensual, pausa aislada, fechas duplicadas y datos insuficientes.
- [x] 1.3 Añadir helpers de normalización de fechas del directorio (ISO de Apple y segundos de Podcast Index) y elegir la fecha más reciente entre podcast y episodios; verificar con tests unitarios de fechas válidas, ausentes y futuras.

## 2. Enriquecimiento de proveedores (API)

- [x] 2.1 Mapear `releaseDate` y `trackCount` de Apple a `latestEpisodeAt` y `episodeCount` en la búsqueda y en el lookup; verificar que los tests de mapeo cubren podcast con y sin datos.
- [x] 2.2 Cambiar el lookup del ranking a `entity=podcastEpisode&limit=4`, mapear el objeto del podcast y agrupar los episodios por `collectionId` para calcular la cadencia; verificar en `apps/api/test/podcasts-top.test.ts` que se conservan orden, `feedUrl` y los tres campos nuevos.
- [x] 2.3 Añadir el enriquecimiento best-effort de la búsqueda de Apple (una llamada batch de episodios por consulta) y comprobar que un fallo del lookup devuelve `200` con `estimatedFrequency: null`; verificar con un test nuevo de búsqueda de directorio.
- [x] 2.4 Mapear `newestItemPubdate` y `episodeCount` de Podcast Index dejando `estimatedFrequency` a `null`; verificar con un test del proveedor `podcastindex` que la búsqueda responde y no intenta calcular cadencia.
- [x] 2.5 Revisar que la caché existente evita repetir el lookup de episodios dentro del TTL; verificar con un test que dos búsquedas idénticas (o dos rankings idénticos) solo consultan Apple una vez.

## 3. Contrato y web

- [x] 3.1 Actualizar `podcastSearchResultSchema` en `apps/api/src/openapi.ts` con los tres campos nullable y verificar con `npm --workspace @tolocharadio/api run typecheck`.
- [x] 3.2 Añadir los campos a `PodcastSearchResult` en `apps/web/src/lib/types.ts` y verificar con `npm --workspace @tolocharadio/web run typecheck`.
- [x] 3.3 Implementar en `apps/web/src/lib/podcastFormat.ts` las etiquetas de frecuencia y la antigüedad relativa (días, semanas, meses, años; fechas futuras como «hoy»); verificar con tests unitarios de todas las etiquetas y de los límites.
- [x] 3.4 Mostrar la línea de actividad en `PodcastSearchResultCard` (fecha + antigüedad, número de episodios y frecuencia cuando existan), con el aviso «Sin actividad reciente» y fecha en ámbar si supera un año; verificar con tests del componente para datos completos, parciales, ausentes, inactivo y móvil sin desbordamiento.
- [x] 3.5 Comprobar que la tarjeta compartida muestra el mismo formato en resultados de búsqueda y en «Populares»; verificar actualizando el test de `TopPodcastsSection` con un elemento que incluya actividad.

## 4. Verificación de integración

- [x] 4.1 Ejecutar `npm run verify:full` y corregir cualquier fallo de typecheck, lint, tests o build.
- [x] 4.2 Levantar la app con `docker compose up --build -d` y comprobar en la UI que búsqueda y «Populares» muestran fecha, episodios y cadencia, y que un podcast antiguo aparece como «Sin actividad reciente».
- [x] 4.3 Probar la degradación con `PODCAST_DISCOVERY_PROVIDER=podcastindex` (o simulando el fallo del lookup de episodios): la búsqueda responde, muestra fecha y episodios, y omite la frecuencia sin errores visibles.

## Workflow follow-up

- Archivar el change con OpenSpec cuando la revisión esté aprobada.
- Tras archivar y fusionar en `main`, ejecutar `node scripts/bump.js minor` y publicar el tag siguiendo `AGENTS.md`.
