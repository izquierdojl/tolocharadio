# Spec Delta

## MODIFIED Requirements

### Requirement: Preferencia de vista inicial en el perfil
El sistema SHALL almacenar en el perfil de cada usuario una preferencia de vista inicial de Radio (`explorar` | `favoritos` | `historial` | `estadisticas` | `mis-emisoras`), consultable y actualizable por el propio usuario autenticado, y SHALL devolverla en los datos públicos del perfil junto al resto de datos (id, email, nombre, tema, fecha de registro). El valor por defecto para usuarios nuevos y para usuarios existentes sin valor guardado SHALL ser `explorar`.

#### Scenario: Consulta de preferencia de vista inicial
- **WHEN** un usuario autenticado consulta su perfil
- **THEN** el sistema devuelve su preferencia de vista inicial (`explorar`, `favoritos`, `historial`, `estadisticas` o `mis-emisoras`) en los datos del perfil

#### Scenario: Actualización de preferencia de vista inicial
- **WHEN** un usuario autenticado envía una preferencia de vista inicial válida (`explorar`, `favoritos`, `historial`, `estadisticas` o `mis-emisoras`)
- **THEN** el sistema actualiza la preferencia en su perfil y la devuelve en la respuesta

#### Scenario: Preferencia inválida
- **WHEN** un usuario autenticado envía un valor de vista inicial que no es `explorar`, `favoritos`, `historial`, `estadisticas` ni `mis-emisoras`
- **THEN** el sistema responde con un error de validación y no modifica la preferencia

#### Scenario: Usuario nuevo por defecto
- **WHEN** se crea una cuenta nueva (registro)
- **THEN** la preferencia de vista inicial queda en `explorar` hasta que el usuario la cambie

#### Scenario: Usuario existente sin preferencia
- **WHEN** un usuario creado antes de esta funcionalidad consulta su perfil
- **THEN** el sistema devuelve `explorar` como valor de la preferencia (migración con valor por defecto)

#### Scenario: Valores anteriores siguen siendo válidos
- **WHEN** un cliente envía `explorar`, `favoritos` o `historial` como vista inicial de Radio
- **THEN** el sistema los acepta igual que antes sin romper la compatibilidad

## ADDED Requirements

### Requirement: Preferencia de vista inicial de Podcasts en el perfil
El sistema SHALL almacenar en el perfil una preferencia de vista inicial de Podcasts (`defaultPodcastView`: `inicio` | `descubrir` | `suscripciones` | `cola` | `listas` | `favoritos` | `estadisticas`), consultable y actualizable vía `PATCH /api/v1/users/me` y devuelta en los datos públicos del perfil junto a `defaultSection`. El valor por defecto para usuarios nuevos y existentes sin valor SHALL ser `inicio`, sin romper los campos previos.

#### Scenario: Consulta de preferencia de vista inicial de Podcasts
- **WHEN** un usuario autenticado consulta su perfil
- **THEN** el sistema devuelve su preferencia `defaultPodcastView` junto al resto de datos públicos, incluido `defaultSection`

#### Scenario: Actualización de preferencia de vista inicial de Podcasts
- **WHEN** un usuario autenticado envía una preferencia `defaultPodcastView` válida (`inicio`, `descubrir`, `suscripciones`, `cola`, `listas`, `favoritos` o `estadisticas`)
- **THEN** el sistema actualiza la preferencia en su perfil y la devuelve en la respuesta

#### Scenario: Preferencia inválida de Podcasts
- **WHEN** un usuario autenticado envía un valor de `defaultPodcastView` no permitido
- **THEN** el sistema responde con un error de validación y no modifica la preferencia

#### Scenario: Usuario nuevo por defecto
- **WHEN** se crea una cuenta nueva (registro)
- **THEN** `defaultPodcastView` queda en `inicio` hasta que el usuario lo cambie

#### Scenario: Usuario existente sin preferencia de Podcasts
- **WHEN** un usuario creado antes de esta funcionalidad consulta su perfil
- **THEN** el sistema devuelve `inicio` como valor de `defaultPodcastView` (migración con valor por defecto)

#### Scenario: Actualización parcial sin cambiar Podcasts
- **WHEN** un usuario autenticado actualiza solo su nombre, tema o vista inicial de Radio
- **THEN** su `defaultPodcastView` guardado se conserva sin cambios
