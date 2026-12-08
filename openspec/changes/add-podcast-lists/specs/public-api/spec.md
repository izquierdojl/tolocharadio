# Spec Delta

## ADDED Requirements

### Requirement: Capacidad y límites de las listas en la configuración pública
`GET /api/v1/config` SHALL incluir `features.podcastLists`, verdadero solo con los podcasts habilitados, y los límites `limits.podcastListsMax` y `limits.podcastListItemsMax`.

#### Scenario: Cliente que detecta las listas
- **WHEN** un cliente consulta la configuración de un servidor con podcasts habilitados
- **THEN** recibe `features.podcastLists: true`, `limits.podcastListsMax: 50` y `limits.podcastListItemsMax: 200`

#### Scenario: Podcasts deshabilitados
- **WHEN** el servidor tiene `PODCASTS_ENABLED=false`
- **THEN** recibe `features.podcastLists: false`
