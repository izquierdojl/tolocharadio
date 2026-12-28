# Design

## Context

El repositorio tenía una sola rama de trabajo (`main`) y un CI que solo se disparaba en push a `main` y en cualquier PR. El workflow de Dependabot usaba `gh pr merge --auto`, pensado para ramas con checks requeridos, y la documentación permitía cambios pequeños directos a `main`. Los repositorios hermanos ya separan `dev` (integración y predeterminada) de `main` (producción y publicación por tag).

## Goals / Non-Goals

**Goals:**

- Separar integración (`dev`) y producción (`main`) con un criterio común entre repositorios.
- Hacer que Dependabot, incluidas las actualizaciones de seguridad, trabaje contra `dev`.
- Mantener `main` protegida y gateada por CI para que solo publique releases desde tags.
- Dejar el árbol de ramas limpio y la documentación coherente con el flujo real.

**Non-Goals:**

- Cambiar código de la aplicación, esquema, dependencias o imagen Docker.
- Cambiar los workflows `release`, `desktop`, `node-image` o `security` en su lógica de publicación.
- Publicar una versión o tag en esta ocasión: el cambio se documenta y archiva sin bump.

## Decisions

- **`dev` como rama predeterminada**: además de ser la de integración, es la predeterminada para que Dependabot abra allí sus PRs (las actualizaciones de seguridad siguen la rama predeterminada) sin depender de configuración extra. Se mantiene `main` protegida para integración desde `dev`.
- **`ci-ok` como check requerido**: agrega `changes`, `quality` y `docker` y evita depender de checks que se saltan por filtros; un check skipped cuenta como correcto. `quality` se salta en PR `dev→main` porque el mismo SHA ya pasó CI en `dev`, y el push a `main` tras el merge lo vuelve a validar antes del release.
- **Auto-merge explícito en `dev`**: como `dev` no tiene checks requeridos, `gh pr merge --auto` podría fusionar antes de que corra el CI. El workflow espera `statusCheckRollup` (excluyendo su propio check) y fusiona con `--squash --match-head-commit`; solo aplica a `npm_and_yarn` y `github_actions` no major, dejando fuera Rust.
- **Poda tras verificar integración**: todas las ramas eliminadas correspondían a PRs ya fusionados o cerrados; se comprobó antes de borrarlas. `main` y `dev` se mantienen sincronizadas con el commit de configuración.
- **Release sin cambios**: los tags `v*` siguen disparando `release` y `desktop` con preflight que exige commit en `main` y `quality` verde. El bump sigue haciéndose desde `main` y después se fusiona `main` de vuelta en `dev`.

## Risks / Trade-offs

- **Saltar `quality` en PR `dev→main`** confía en que el push de `dev` está verde; se mitiga porque el merge a `main` dispara `quality` de nuevo y el release espera a ese check.
- **Divergencia tras el bump de versión** en `main`: se documenta fusionar `main` de vuelta en `dev` tras cada release para que `dev` tenga el commit de versión.
- **Cambio de check requerido** de `quality`/`docker` a `ci-ok`: se verificó que `ci-ok` se ejecuta y pasa en `dev` y `main` antes de dejar la protección así; `enforce_admins=false` se mantiene para releases.
- **Ramas nuevas de Dependabot** aparecerán en el árbol cuando haya actualizaciones pendientes; son PRs legítimos contra `dev` y se eliminan al fusionarlos o cerrarlos.

## Migration Plan

1. Crear `dev` desde el último `main` y publicarla; marcarla como rama predeterminada.
2. Aplicar los cambios de workflows y documentación, y publicarlos en `dev` y `main`.
3. Actualizar la protección de `main` para exigir `ci-ok`.
4. Podar las ramas antiguas verificadas como integradas o cerradas.
5. Verificar CI en `dev` y `main` y que Dependabot abre sus PRs contra `dev`.

El rollback consistiría en volver a poner `main` como predeterminada, restaurar los workflows anteriores y la protección con `quality`/`docker`; no implica cambios de datos ni de aplicación.
