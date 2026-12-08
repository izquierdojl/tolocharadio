# Proposal

## Why

El proyecto sigue fijado a Node 22 (Jod), que ya está en fase de mantenimiento. Node 26 (Lithium) es la LTS vigente desde el 30 de noviembre de 2026 y será la línea soportada durante los próximos años. Migrar ahora evita acumular deuda en la base de la imagen, la CI y las herramientas de desarrollo, y reduce el riesgo de que una dependencia nativa deje de publicar binarios para Node 22.

No hay un fallo funcional que motive el cambio: es una actualización de plataforma planificada.

## What Changes

- **BREAKING (entorno de desarrollo)**: `.nvmrc` y los `engines` de la raíz, `apps/api` y `apps/web` pasan de `22` / `>=22` a `26` / `>=26`. Quien use Node 22 deberá actualizar su entorno.
- `Dockerfile`: el `ARG NODE_VERSION` por defecto pasa de `22` a `26` y se actualizan los comentarios. Las etapas `deps`, `build` y `runtime` usan `node:26-alpine`.
- CI: `ci.yml` y `desktop.yml` fijan `node-version: 26`.
- `release.yml`: resuelve el último parche `26.x` de `nodejs.org/dist/index.json` en lugar de `22.x`.
- `node-image.yml`: `NODE_MAJOR` pasa a `"26"` y se actualizan los comentarios que describen la línea seguida.
- Documentación: `AGENTS.md`, `docs/desarrollo.md`, `docs/arquitectura.md` y `docs/instalacion.md` reflejan Node 26.
- Validación explícita de dependencias nativas (`better-sqlite3`, `sharp`) y del build completo sobre Node 26 antes de publicar.

No cambian la API, la UI, el esquema de datos ni el comportamiento funcional de la aplicación.

## Capabilities

### New Capabilities

Ninguna: el cambio no introduce ni modifica comportamiento del sistema. Es una actualización de plataforma y tooling.

### Modified Capabilities

Ninguna: los specs describen comportamiento, y este cambio no altera requisitos observables. El change declara `skip_specs: true`.

## Impact

- Configuración: `.nvmrc`, `package.json` (raíz y workspaces `api`/`web`).
- Contenedores: `Dockerfile` (etapas `deps`, `build`, `runtime`).
- CI/CD: `.github/workflows/ci.yml`, `desktop.yml`, `release.yml`, `node-image.yml`.
- Documentación: `AGENTS.md`, `docs/desarrollo.md`, `docs/arquitectura.md`, `docs/instalacion.md`.
- Dependencias nativas a verificar: `better-sqlite3` (compilación/prebuild) y `sharp` (binarios).
- Imagen publicada: `node:26-alpine` existe y se fija por digest en la release.
