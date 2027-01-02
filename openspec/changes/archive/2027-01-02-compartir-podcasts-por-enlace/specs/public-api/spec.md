# Spec Delta

## ADDED Requirements

### Requirement: Capacidad y límites de los enlaces compartidos en la configuración pública
`GET /api/v1/config` SHALL incluir `features.podcastSharing`, verdadero solo con los podcasts y los enlaces compartidos habilitados, y los límites `limits.podcastSharesMax`, `limits.podcastShareDefaultDays` y `limits.podcastShareMaxDays`.

#### Scenario: Cliente que detecta los enlaces compartidos
- **WHEN** un cliente consulta la configuración de un servidor con podcasts y enlaces habilitados
- **THEN** recibe `features.podcastSharing: true`, `limits.podcastSharesMax: 100`, `limits.podcastShareDefaultDays: 30` y `limits.podcastShareMaxDays: 365`

#### Scenario: Enlaces desactivados
- **WHEN** el servidor tiene `PODCAST_SHARING_ENABLED=false` o `PODCASTS_ENABLED=false`
- **THEN** recibe `features.podcastSharing: false`
