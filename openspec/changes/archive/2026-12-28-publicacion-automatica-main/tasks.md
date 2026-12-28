# Tasks

## 1. Versionado y scripts

- [x] 1.1 Crear `scripts/version.js` con `set`, `check` y comparación semver, actualizando raíz, workspaces, `package-lock.json`, `tauri.conf.json`, `Cargo.toml` y `Cargo.lock`; verificar con `node scripts/version.js check` tras el bump.
- [x] 1.2 Simplificar `scripts/bump.js` para calcular y aplicar `minor|patch|major` sin crear commit ni tag, y añadir `version:set`/`version:check` a `package.json`; verificar con `BUMP_DRY_RUN=1` y `node --check`.
- [x] 1.3 Crear `scripts/release-plan.js` para decidir `create_tag`/`create_release`, rechazar tags en otro commit y versiones no superiores a la última publicada; verificar con `GITHUB_SHA` actual y una versión ya etiquetada.

## 2. CI y publicación

- [x] 2.1 Actualizar `.github/workflows/ci.yml` con el job `version` en PR a `main` y agregarlo a `ci-ok`; verificar YAML y que `version:check` pasa con `0.55.2`.
- [x] 2.2 Sustituir `.github/workflows/release.yml` por `.github/workflows/publish.yml` con disparo en `push` a `main`, preflight de `ci-ok`, plan, build, Trivy, smoke, push GHCR, creación de tag/release y lanzamiento de `desktop`; verificar YAML.
- [x] 2.3 Actualizar `.github/workflows/desktop.yml` a `workflow_dispatch` con detección de cambios en `apps/desktop` ignorando solo líneas de versión; verificar YAML y la lógica de diff con el cambio `0.55.1 → 0.55.2`.

## 3. Documentación y versión

- [x] 3.1 Actualizar `AGENTS.md`, `docs/desarrollo.md` y `docs/despliegue.md` al flujo de versión en `dev`, PR a `main` y publicación automática; buscar referencias obsoletas a `release.yml` o `git push origin --tags`.
- [x] 3.2 Subir la versión de `0.55.1` a `0.55.2` con `npm run release:fix`; verificar `npm run version:check` y los manifiestos de escritorio.

## 4. Verificación e integración

- [x] 4.1 Ejecutar `npm run verify:full` y comprobar typecheck, lint, tests y build en verde.
- [x] 4.2 Validar todos los workflows y `dependabot.yml` con el parser YAML; verificar `node --check` de los scripts nuevos.
- [x] 4.3 Comprobar con `node scripts/release-plan.js` que `0.55.2` planifica tag y release nuevos y que una versión ya etiquetada falla antes de construir.

## Workflow follow-up

- Commitear el cambio completo (código, workflows, docs, versión y archivado OpenSpec) en `dev`.
- Abrir el PR `dev` → `main`, esperar `version`, `docker` y `ci-ok`, y fusionarlo para que `publish` publique `v0.55.2`.
- Verificar la publicación en GHCR, el tag `v0.55.2`, la release de GitHub y el lanzamiento de `desktop`; después fusionar `main` de vuelta en `dev`.
