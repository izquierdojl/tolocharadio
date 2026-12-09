# Spec Delta

## ADDED Requirements

### Requirement: Actividad en las tarjetas de descubrimiento
Las tarjetas de resultado de búsqueda y de «Populares» SHALL mostrar, cuando estén disponibles, la fecha del último episodio con su antigüedad relativa, el número de episodios y la frecuencia estimada con una etiqueta legible. Si el último episodio tiene más de un año, SHALL mostrar el aviso «Sin actividad reciente» y resaltar la fecha en ámbar. Los datos ausentes SHALL omitirse sin dejar huecos ni textos vacíos, y la tarjeta NO SHALL desbordarse en móvil.

#### Scenario: Podcast con datos completos
- **WHEN** un resultado incluye `latestEpisodeAt`, `episodeCount` y `estimatedFrequency`
- **THEN** la tarjeta muestra la fecha del último episodio con su antigüedad relativa, el número de episodios y la etiqueta de frecuencia estimada

#### Scenario: Podcast sin frecuencia estimada
- **WHEN** el resultado tiene fecha y número de episodios pero `estimatedFrequency` es `null`
- **THEN** la tarjeta muestra la fecha y el número de episodios y omite la etiqueta de frecuencia

#### Scenario: Podcast sin datos de actividad
- **WHEN** el resultado no tiene `latestEpisodeAt` ni `episodeCount`
- **THEN** la tarjeta no muestra la línea de actividad y conserva el resto de su contenido y la acción de suscripción

#### Scenario: Podcast sin actividad reciente
- **WHEN** el último episodio del resultado se publicó hace más de un año
- **THEN** la tarjeta resalta la fecha y muestra el aviso «Sin actividad reciente»

#### Scenario: Misma tarjeta en búsqueda y Populares
- **WHEN** el usuario consulta resultados de búsqueda o el ranking de «Populares»
- **THEN** ambas vistas muestran la información de actividad con el mismo formato

#### Scenario: Tarjeta en móvil
- **WHEN** la tarjeta se muestra en una pantalla estrecha con todos los datos de actividad
- **THEN** la línea de actividad se ajusta o trunca sin provocar desbordamiento horizontal
