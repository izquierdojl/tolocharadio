# Spec Delta

## ADDED Requirements

### Requirement: Metadatos de actividad en los resultados de descubrimiento
Cada elemento devuelto por `GET /api/v1/podcasts/search` y `GET /api/v1/podcasts/top` SHALL incluir `latestEpisodeAt` (fecha del último episodio en milisegundos o `null`), `episodeCount` (número de episodios conocido o `null`) y `estimatedFrequency` (etiqueta de cadencia o `null`). `latestEpisodeAt` SHALL ser la fecha más reciente entre los metadatos del podcast y los episodios recientes disponibles. Los campos nuevos NO SHALL alterar el orden ni el resto de campos de los resultados.

#### Scenario: Resultado de Apple con episodios recientes
- **WHEN** un usuario busca un podcast en el directorio de Apple que tiene episodios recientes
- **THEN** el resultado incluye `latestEpisodeAt` con la fecha del episodio más reciente, `episodeCount` con el total de episodios y `estimatedFrequency` con su cadencia estimada

#### Scenario: Resultado de Podcast Index
- **WHEN** el proveedor configurado es `podcastindex` y un resultado incluye `newestItemPubdate` y `episodeCount`
- **THEN** el resultado incluye `latestEpisodeAt` y `episodeCount` con esos valores y `estimatedFrequency` es `null`

#### Scenario: Podcast sin episodios o sin fecha
- **WHEN** el directorio devuelve un podcast sin fecha de publicación o sin episodios
- **THEN** `latestEpisodeAt` o `episodeCount` valen `null` según corresponda y la petición responde con éxito

#### Scenario: El ranking conserva su comportamiento
- **WHEN** un usuario solicita el ranking de podcasts populares
- **THEN** cada elemento incluye los tres campos de actividad además de los campos normalizados existentes y mantiene el orden por posición

### Requirement: Estimación de la frecuencia de publicación
`estimatedFrequency` SHALL clasificar la cadencia habitual del podcast en una de estas etiquetas: `daily`, `several-per-week`, `weekly`, `biweekly`, `monthly`, `quarterly` o `sporadic`. La estimación SHALL basarse en los intervalos entre las fechas de publicación de los episodios recientes y NO SHALL asignar etiqueta cuando haya menos de dos fechas distintas; en ese caso será `null`.

#### Scenario: Podcast semanal
- **WHEN** los episodios recientes de un podcast se publican cada siete días aproximadamente
- **THEN** `estimatedFrequency` es `weekly`

#### Scenario: Podcast diario
- **WHEN** los episodios recientes de un podcast se publican a diario
- **THEN** `estimatedFrequency` es `daily`

#### Scenario: Podcast mensual
- **WHEN** los episodios recientes de un podcast se publican aproximadamente cada mes
- **THEN** `estimatedFrequency` es `monthly`

#### Scenario: Pausa puntual en un podcast regular
- **WHEN** un podcast semanal tiene un intervalo largo aislado entre sus últimos episodios
- **THEN** `estimatedFrequency` sigue siendo `weekly` porque la mayoría de los intervalos es semanal

#### Scenario: Publicaciones con la misma fecha
- **WHEN** varios episodios recientes comparten la misma marca de tiempo
- **THEN** esas publicaciones no cuentan como intervalos válidos para la estimación

#### Scenario: Datos insuficientes
- **WHEN** el podcast solo tiene una fecha de publicación distinta o ninguna
- **THEN** `estimatedFrequency` es `null`

### Requirement: Degradación cuando falla el enriquecimiento de actividad
Si la consulta de episodios necesaria para estimar la cadencia falla, `GET /api/v1/podcasts/search` SHALL seguir respondiendo `200` con los resultados y los metadatos disponibles, dejando `estimatedFrequency` a `null`. Un fallo de enriquecimiento NO SHALL convertir la búsqueda en un error.

#### Scenario: Fallo del lookup de episodios
- **WHEN** el directorio responde a la búsqueda pero la consulta posterior de episodios falla
- **THEN** la búsqueda devuelve sus resultados con `latestEpisodeAt` y `episodeCount` cuando estén disponibles y `estimatedFrequency` a `null`

#### Scenario: Proveedor sin episodios en la búsqueda
- **WHEN** el proveedor configurado no expone los episodios recientes de cada resultado
- **THEN** la búsqueda devuelve los resultados con `estimatedFrequency` a `null` en lugar de fallar
