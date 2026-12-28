# Proposal

## Why

El repositorio solo tenía `main` como rama de trabajo y publicación. Eso mezclaba la integración diaria y las actualizaciones automáticas de Dependabot con la rama de producción, y obligaba a decidir caso por caso si un cambio iba directo o por PR. Los repositorios hermanos (`tolochahome` y `tolochatracks-web`) ya usan `dev` como integración y `main` como producción, con Dependabot apuntando a `dev`. Unificar el criterio reduce ruido, limpia el árbol de ramas y deja `main` reservada para releases publicadas desde tags.

## What Changes

- **Ramas del repositorio**:
  - `dev` pasa a ser la rama de integración y la predeterminada del repositorio. Recibe directos los cambios pequeños y por PR los de ramas o worktrees complejos.
  - `main` queda como rama de producción, protegida, y sigue siendo la única que publica imágenes mediante tags `v*`.
  - Se podan las ramas locales y remotas ya integradas o cerradas, dejando solo `main`, `dev` y las ramas de PRs abiertos de Dependabot.
- **CI** (`.github/workflows/ci.yml`):
  - Se dispara en `push` y PR a `dev` y `main`, cancela ejecuciones antiguas en PR y `dev`, y nunca cancela en `main`.
  - `changes` filtra código y Docker; `quality` ejecuta auditoría, typecheck, lint, tests y build solo si hay código, y se salta en PR `dev→main` porque el SHA ya se validó en `dev`; `docker` valida y escanea la imagen solo en PRs que tocan archivos de la imagen.
  - Se añade `ci-ok` como check agregador estable para la protección de `main`.
- **Dependabot y auto-merge** (`.github/dependabot.yml`, `.github/workflows/dependabot-auto-merge.yml`):
  - Los PRs de Dependabot, incluidas las actualizaciones de seguridad, van a `dev` por ser la rama predeterminada.
  - El auto-merge espera explícitamente a que todos los checks estén en verde y fusiona en `dev` solo minor/patch de npm y GitHub Actions; las major y los crates Rust quedan para revisión manual.
- **Protección de `main`**: requiere PR y el check `ci-ok`; se mantiene `enforce_admins=false` para permitir el commit/tag de release del administrador.
- **Documentación y tooling**: `AGENTS.md`, `docs/desarrollo.md` y `scripts/bump.js` describen el flujo `dev` de integración → PR a `main` → bump y tag desde `main`.

## Capabilities

### New Capabilities

Ninguna. Es infraestructura de repositorio, CI y documentación sin cambio de comportamiento del producto (`skip_specs: true`).

### Modified Capabilities

Ninguna. Los specs describen comportamiento de la aplicación y este cambio no altera requisitos observables.

## Impact

- Configuración de GitHub: rama predeterminada `dev`, protección de `main` con `ci-ok`, poda de ramas antiguas.
- Workflows: `.github/workflows/ci.yml`, `.github/workflows/dependabot-auto-merge.yml` (sustituye a `dependabot-automerge.yml`).
- Dependabot: `.github/dependabot.yml` (comentario y destino real en `dev`).
- Documentación: `AGENTS.md`, `docs/desarrollo.md`.
- Script de release: mensaje final de `scripts/bump.js`.
- Sin cambios en la aplicación, la API, la base de datos, dependencias ni imagen Docker. En esta ocasión se archiva el change sin bump ni publicación de versión por indicación del usuario.
