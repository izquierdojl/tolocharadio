# Proposal

## Why

En TolochaRadio la publicación solo se disparaba al crear un tag `v*`; fusionar un PR en `main` dejaba la imagen sin publicar hasta hacer a mano un bump con commit y tag. En `tolochatracks-web` la versión se sube en `dev` antes del PR a `main` y la fusión publica automáticamente imagen, tag y release. Unificar ese flujo elimina el paso manual y evita olvidos, manteniendo el control de versión en el PR de release.

## What Changes

- **Versión en `dev` antes del PR a `main`**:
  - `scripts/version.js` centraliza `set` y `check` de la versión en raíz, workspaces, `package-lock.json`, `tauri.conf.json`, `Cargo.toml` y `Cargo.lock`.
  - `scripts/bump.js` calcula la siguiente versión semver (`minor`, `patch`, `major`) pero ya no crea commit ni tag.
  - Nuevos scripts `npm run version:set -- X.Y.Z` y `npm run version:check`; se mantienen `release:spec`, `release:fix` y `release:major`.
- **CI** (`.github/workflows/ci.yml`): nuevo job `version` en PR a `main` que exige una versión superior a la última etiqueta `v*`; `ci-ok` lo agrega a `changes`, `quality` y `docker`.
- **Publicación automática** (`.github/workflows/publish.yml`, sustituye a `release.yml`):
  - Se dispara con `push` a `main` (y `workflow_dispatch` manual desde `main`).
  - Espera a `ci-ok` en verde y planifica con `scripts/release-plan.js`: falla antes de construir si la etiqueta ya existe en otro commit o si la versión no supera la última publicada.
  - Construye, escanea con Trivy y prueba la imagen una vez; la publica en GHCR con `X.Y.Z`, `latest` y `node<versión>`; crea y sube el tag `vX.Y.Z`; crea la release de GitHub; y lanza `desktop`.
- **Desktop** (`.github/workflows/desktop.yml`): pasa a `workflow_dispatch` lanzado por `publish` (también manual con tag) y detecta cambios reales en `apps/desktop` ignorando solo las líneas de versión del bump.
- **Documentación**: `AGENTS.md`, `docs/desarrollo.md` y `docs/despliegue.md` describen el flujo de versión en `dev` → PR a `main` → publicación automática.
- **Versión de este cambio**: se sube de `0.55.1` a `0.55.2` en `dev` y la fusión del PR en `main` publica esa versión con el flujo nuevo.

## Capabilities

### New Capabilities

Ninguna. Es infraestructura de CI, versionado y publicación sin cambio de comportamiento del producto (`skip_specs: true`).

### Modified Capabilities

Ninguna.

## Impact

- Scripts: `scripts/version.js` (nuevo), `scripts/release-plan.js` (nuevo), `scripts/bump.js`, `package.json`.
- CI/CD: `.github/workflows/ci.yml`, `.github/workflows/publish.yml` (nuevo, sustituye a `release.yml`) y `.github/workflows/desktop.yml`.
- Versión: `0.55.1 → 0.55.2` en raíz, workspaces, lockfile y manifiestos de escritorio.
- Documentación: `AGENTS.md`, `docs/desarrollo.md`, `docs/despliegue.md` y este change archivado.
- Sin cambios de aplicación, API, esquema ni dependencias. La primera publicación bajo el flujo nuevo será `v0.55.2`.
