# Spec Delta

## MODIFIED Requirements

### Requirement: Contenido del modal

El modal SHALL mostrar los siguientes campos: nombre del proyecto ("ToloChaRadio"), descripción breve, enlace cliclable al repositorio en GitHub, enlace cliclable al repositorio del cliente Android (`https://www.github.com/izquierdojl/tolocharadio-android`), versión actual, indicador de actualización disponible (si aplica) con enlace a la release, y mención de licencia.

#### Scenario: Modal muestra información completa
- **WHEN** el diálogo modal se abre
- **THEN** el usuario ve el nombre, descripción, enlace al repositorio principal, enlace al cliente Android, versión actual y mención de licencia

#### Scenario: Enlace al cliente Android visible
- **WHEN** el diálogo modal se abre
- **THEN** el usuario ve una fila «Cliente Android» con un enlace a `https://www.github.com/izquierdojl/tolocharadio-android`

#### Scenario: Hay actualización disponible
- **WHEN** el diálogo modal se abre y hay una nueva versión en GitHub
- **THEN** el usuario ve un indicador de actualización con enlace a la release más reciente

#### Scenario: No hay actualización disponible
- **WHEN** el diálogo modal se abre y la versión actual es la más reciente
- **THEN** no se muestra indicador de actualización

### Requirement: Enlaces externos

Todos los enlaces externos (repositorio principal, repositorio del cliente Android, release) SHALL abrirse en una nueva pestaña con `rel="noopener noreferrer"`.

#### Scenario: Enlace al repositorio
- **WHEN** el usuario pulsa el enlace al repositorio
- **THEN** se abre GitHub en una nueva pestaña

#### Scenario: Enlace al cliente Android
- **WHEN** el usuario pulsa el enlace «Cliente Android»
- **THEN** se abre `https://www.github.com/izquierdojl/tolocharadio-android` en una nueva pestaña con `rel="noopener noreferrer"`

#### Scenario: Enlace a release
- **WHEN** el usuario pulsa el enlace de actualización disponible
- **THEN** se abre la página de la release en una nueva pestaña
