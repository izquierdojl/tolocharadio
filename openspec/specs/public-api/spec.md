# Public API Specification

## Purpose

Define el contrato público de la API REST de TolochaRadio para que otras aplicaciones propias puedan consumirla: versionado, documentación OpenAPI/Swagger accesible, formato de errores estándar y acceso con token JWT.

## Requirements

### Requirement: API versionada
El sistema SHALL exponer la API bajo un prefijo de versión (`/api/v1`) de modo que cambios incompatibles se introduzcan en versiones nuevas sin romper clientes existentes.

#### Scenario: Acceso mediante prefijo de versión
- **WHEN** un cliente llama a un endpoint de la API usando el prefijo de versión actual
- **THEN** el sistema procesa la solicitud según el comportamiento de esa versión

#### Scenario: Ruta desconocida
- **WHEN** un cliente llama a una ruta inexistente o un prefijo de versión no soportado
- **THEN** el sistema responde con un error 404 en el formato estándar

### Requirement: Documentación OpenAPI accesible
El sistema SHALL servir documentación OpenAPI (Swagger UI) de la API en una ruta pública, incluyendo todos los endpoints, parámetros, esquemas de respuesta y requisitos de autenticación.

#### Scenario: Consulta de la documentación
- **WHEN** un cliente accede a la ruta de documentación de la API
- **THEN** el sistema muestra la interfaz Swagger con todos los endpoints documentados y sus esquemas

#### Scenario: Spec OpenAPI descargable
- **WHEN** un cliente solicita el documento JSON/YAML de la especificación
- **THEN** el sistema entrega la especificación OpenAPI completa

### Requirement: Formato de errores estándar
Todos los errores de la API SHALL devolverse en un formato JSON consistente que incluya un código, un mensaje legible y el estado HTTP correspondiente.

#### Scenario: Respuesta de error estructurada
- **WHEN** un endpoint responde con un error
- **THEN** el cuerpo es JSON con código, mensaje y estado HTTP, coherente para todos los errores de la API

### Requirement: Acceso autenticado con JWT
Los endpoints protegidos de la API SHALL ser accesibles para aplicaciones externas mediante token JWT de acceso en la cabecera de autorización (`Bearer`), igual que el frontend.

#### Scenario: Aplicación externa autenticada
- **WHEN** una aplicación externa envía un token JWT de acceso válido a un endpoint protegido
- **THEN** el sistema atiende la solicitud y devuelve los datos correspondientes al usuario del token

#### Scenario: Aplicación externa sin credenciales
- **WHEN** una aplicación externa llama a un endpoint protegido sin token o con token inválido
- **THEN** el sistema responde con un error 401

### Requirement: CORS configurable
El sistema SHALL permitir configurar los orígenes (CORS) que pueden consumir la API, con un valor por defecto que permita al propio frontend y, cuando se configure, a aplicaciones externas.

#### Scenario: Origen permitido
- **WHEN** un navegador de un origen permitido llama a la API
- **THEN** la respuesta incluye las cabeceras CORS que permiten la lectura de la respuesta

#### Scenario: Origen no permitido
- **WHEN** un navegador de un origen no incluido en la configuración llama a la API
- **THEN** la respuesta no autoriza al origen a leer la respuesta

### Requirement: Configuración pública de capacidades y límites
El endpoint público `GET /api/v1/config` SHALL exponer, además de `appName` y `registrationEnabled`, la versión de la aplicación (`version`), la versión de contrato (`apiVersion: 1`), el mapa de capacidades (`features`), los límites operativos (`limits`) y los tiempos de vida públicos de autenticación (`auth`). La respuesta NO SHALL incluir secretos, claves de API ni rutas internas del servidor.

#### Scenario: Consulta de capacidades con podcasts habilitados
- **WHEN** un cliente consulta `GET /api/v1/config` en un servidor con podcasts habilitados y proveedor `itunes`
- **THEN** recibe `200 OK` con `features.radio: true`, `features.podcasts: true`, `features.podcastDiscovery: "itunes"`, los límites configurados en `limits` y los TTL en segundos en `auth`

#### Scenario: Consulta de capacidades con podcasts deshabilitados
- **WHEN** un cliente consulta `GET /api/v1/config` cuando `PODCASTS_ENABLED=false`
- **THEN** recibe `200 OK` con `features.podcasts: false` sin exponer claves ni configuración sensible

### Requirement: Capacidad y límites de las listas en la configuración pública
`GET /api/v1/config` SHALL incluir `features.podcastLists`, verdadero solo con los podcasts habilitados, y los límites `limits.podcastListsMax` y `limits.podcastListItemsMax`.

#### Scenario: Cliente que detecta las listas
- **WHEN** un cliente consulta la configuración de un servidor con podcasts habilitados
- **THEN** recibe `features.podcastLists: true`, `limits.podcastListsMax: 50` y `limits.podcastListItemsMax: 200`

#### Scenario: Podcasts deshabilitados
- **WHEN** el servidor tiene `PODCASTS_ENABLED=false`
- **THEN** recibe `features.podcastLists: false`

### Requirement: Capacidad de listas inteligentes en la configuración pública
`GET /api/v1/config` SHALL incluir `features.podcastSmartLists`, verdadero solo con los podcasts habilitados, para que clientes como la web o apps Android detecten las listas inteligentes sin endpoints de descubrimiento adicionales. No SHALL añadirse ningún límite nuevo: las listas inteligentes reutilizan `limits.podcastListsMax` y `limits.podcastListItemsMax` como máximo de listas y de episodios visibles por lista.

#### Scenario: Cliente que detecta las listas inteligentes
- **WHEN** un cliente consulta la configuración de un servidor con podcasts habilitados
- **THEN** recibe `features.podcastSmartLists: true` junto a los límites de listas existentes

#### Scenario: Podcasts deshabilitados
- **WHEN** el servidor tiene `PODCASTS_ENABLED=false`
- **THEN** recibe `features.podcastSmartLists: false`

### Requirement: Capacidad y límites de los enlaces compartidos en la configuración pública
`GET /api/v1/config` SHALL incluir `features.podcastSharing`, verdadero solo con los podcasts y los enlaces compartidos habilitados, y los límites `limits.podcastSharesMax`, `limits.podcastShareDefaultDays` y `limits.podcastShareMaxDays`.

#### Scenario: Cliente que detecta los enlaces compartidos
- **WHEN** un cliente consulta la configuración de un servidor con podcasts y enlaces habilitados
- **THEN** recibe `features.podcastSharing: true`, `limits.podcastSharesMax: 100`, `limits.podcastShareDefaultDays: 30` y `limits.podcastShareMaxDays: 365`

#### Scenario: Enlaces desactivados
- **WHEN** el servidor tiene `PODCAST_SHARING_ENABLED=false` o `PODCASTS_ENABLED=false`
- **THEN** recibe `features.podcastSharing: false`
