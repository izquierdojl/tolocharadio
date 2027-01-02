# Spec Delta

## MODIFIED Requirements

### Requirement: Refresco periódico y poda segura de episodios
El servidor SHALL refrescar periódicamente los feeds con suscriptores activos usando cabeceras condicionales (`ETag` y `Last-Modified`), concurrencia acotada, *single-flight* por feed y backoff exponencial ante fallos. Al podar feeds con más de 500 episodios, el sistema NO SHALL eliminar episodios referenciados por progreso, favoritos, cola, listas, estadísticas o enlaces compartidos vigentes, marcando `removed_at` cuando desaparezcan del feed.

#### Scenario: Feed sin cambios responde 304
- **WHEN** el planificador refresca un feed que devuelve `304 Not Modified` ante el `ETag` guardado
- **THEN** actualiza `last_fetched_at` sin reprocesar los episodios

#### Scenario: Episodio desaparecido del feed pero con datos de usuario
- **WHEN** un episodio antiguo ya no viene en el XML del feed pero está referenciado por un usuario
- **THEN** el episodio se conserva en base de datos y no se borra físicamente

#### Scenario: Episodio antiguo incluido en una lista
- **WHEN** la poda alcanza un episodio cuya única referencia es una lista de un usuario
- **THEN** el episodio se conserva y sigue en la lista

#### Scenario: Episodio antiguo con un enlace compartido
- **WHEN** la poda alcanza un episodio cuya única referencia es un enlace compartido vigente
- **THEN** el episodio se conserva y el enlace sigue funcionando

#### Scenario: Episodio antiguo con un enlace caducado
- **WHEN** la poda alcanza un episodio cuya única referencia es un enlace ya caducado
- **THEN** el episodio se elimina
