# Spec Delta

## ADDED Requirements

### Requirement: Capacidad de listas inteligentes en la configuración pública
`GET /api/v1/config` SHALL incluir `features.podcastSmartLists`, verdadero solo con los podcasts habilitados, para que clientes como la web o apps Android detecten las listas inteligentes sin endpoints de descubrimiento adicionales. No SHALL añadirse ningún límite nuevo: las listas inteligentes reutilizan `limits.podcastListsMax` y `limits.podcastListItemsMax` como máximo de listas y de episodios visibles por lista.

#### Scenario: Cliente que detecta las listas inteligentes
- **WHEN** un cliente consulta la configuración de un servidor con podcasts habilitados
- **THEN** recibe `features.podcastSmartLists: true` junto a los límites de listas existentes

#### Scenario: Podcasts deshabilitados
- **WHEN** el servidor tiene `PODCASTS_ENABLED=false`
- **THEN** recibe `features.podcastSmartLists: false`
