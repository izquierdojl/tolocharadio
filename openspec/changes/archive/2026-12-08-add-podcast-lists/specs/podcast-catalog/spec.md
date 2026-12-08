# Spec Delta

## MODIFIED Requirements

### Requirement: Refresco periódico y poda segura de episodios
El servidor SHALL refrescar periódicamente los feeds con suscriptores activos usando cabeceras condicionales (`ETag` y `Last-Modified`), concurrencia acotada, *single-flight* por feed y backoff exponencial ante fallos. Al podar feeds con más de 500 episodios, el sistema NO SHALL eliminar episodios referenciados por progreso, favoritos, cola, listas o estadísticas, marcando `removed_at` cuando desaparezcan del feed.

#### Scenario: Feed sin cambios responde 304
- **WHEN** el planificador refresca un feed que devuelve `304 Not Modified` ante el `ETag` guardado
- **THEN** actualiza `last_fetched_at` sin reprocesar los episodios

#### Scenario: Episodio desaparecido del feed pero con datos de usuario
- **WHEN** un episodio antiguo ya no viene en el XML del feed pero está referenciado por un usuario
- **THEN** el episodio se conserva en base de datos y no se borra físicamente

#### Scenario: Episodio antiguo incluido en una lista
- **WHEN** la poda alcanza un episodio cuya única referencia es una lista de un usuario
- **THEN** el episodio se conserva y sigue en la lista
