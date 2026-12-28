# Tasks

## 1. Correcciones de CI y dependencias

- [x] 1.1 Fijar `base` de `dorny/paths-filter` en `.github/workflows/ci.yml` a `github.event.before` en push y a `pull_request.base.sha` en PR; verificar YAML y la lógica de comparación.
- [x] 1.2 Cambiar la espera de `.github/workflows/desktop.yml` al check `ci-ok`; verificar YAML.
- [x] 1.3 Actualizar `zbus`/`zbus_macros` a `5.19.1` en `apps/desktop/src-tauri/Cargo.lock` con `cargo update -p zbus --precise 5.19.1`; verificar la versión en el lockfile.

## 2. Versión y verificación

- [x] 2.1 Subir la versión `0.55.2 → 0.55.3` con `npm run release:fix`; verificar `npm run version:check`.
- [x] 2.2 Ejecutar `npm run verify:full` y validar todos los workflows con el parser YAML.
- [x] 2.3 Verificar con `GITHUB_SHA` actual que `release-plan.js` planifica `0.55.3` y que la versión `0.55.2` ya etiquetada falla antes de construir.

## Workflow follow-up

- Commitear en `dev` código, workflows, lockfile, versión y archivado OpenSpec; abrir PR `dev` → `main` y fusionarlo.
- Verificar que `quality` ya se ejecuta en el push a `main`, que `publish` publica `v0.55.3` con tag y release, y que `desktop` termina correctamente.
- Lanzar `security` manualmente y comprobar que `cargo audit` pasa.
