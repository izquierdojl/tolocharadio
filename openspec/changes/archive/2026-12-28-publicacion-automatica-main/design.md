# Design

## Context

El flujo anterior subía versión y creaba tag manualmente en `main`; `release.yml` se disparaba con tags `v*` y `desktop.yml` también. `tolochatracks-web` ya usa un modelo más simple: la versión se actualiza en `dev`, un check de PR a `main` exige que supere la última publicada y `publish.yml` publica en cada push a `main`, creando tag y release si faltan. Ver `proposal.md` para la motivación.

## Goals / Non-Goals

**Goals:**

- Publicar imagen, tag y release automáticamente al fusionar un PR en `main`.
- Mantener un solo lugar de verdad para la versión, con check en PR a `main`.
- Conservar lo específico de TolochaRadio: tags `X.Y.Z`, `latest` y `node<versión>`, escaneo Trivy, smoke test, `desktop` y `node-image`.
- Permitir reintentar una publicación parcial sin duplicar tag ni release.

**Non-Goals:**

- Cambiar la aplicación, su API o su esquema.
- Reemplazar los workflows `node-image` y `security`.
- Modificar otros repositorios en este change; la revisión de `tolochahome` se hará aparte si procede.

## Decisions

- **Versión en `dev`, no en `main`**: el commit de versión viaja en el PR `dev` → `main`; el tag `vX.Y.Z` apunta al commit de merge en `main`. Así la fusión publica sin commits automáticos sobre `main` ni tags manuales.
- **Check `version` en PR a `main`**: usa `version:check` con tags completos (`fetch-depth: 0`) y falla si la versión no supera la última `v*` o si los paquetes/manifiestos están desincronizados. Se integra en `ci-ok` para ser check requerido junto al resto.
- **Plan de publicación**: `scripts/release-plan.js` lee la versión del `package.json`, comprueba el tag `vX.Y.Z`, si existe la release y la última versión publicada. Si el tag existe en otro commit o la versión es anterior a la última etiqueta, falla antes de construir; si el tag o la release faltan, los crea. Repetir el workflow completa lo que falte.
- **Espera de CI**: `publish` tiene un `preflight` que verifica que el commit está en `main` y espera el check `ci-ok` antes de planificar/construir, porque el push a `main` dispara CI y publicación en paralelo.
- **`desktop` por `workflow_dispatch`**: los tags creados con `GITHUB_TOKEN` no disparan otros workflows por `push` de tag, así que `publish` invoca `desktop.yml` explícitamente tras crear tag y release (`actions: write`). El filtro de cambios compara el tag actual con el anterior e ignora las líneas de versión en `package.json`, `tauri.conf.json`, `Cargo.toml` y `Cargo.lock` para no recompilar solo por el bump.
- **Bump sin git**: `scripts/bump.js` deja de crear commit y tag; el flujo OpenSpec y la documentación indican commitear la versión en `dev` y abrir el PR a `main`. `version:set` permite fijar una versión explícita y `version:check` reutiliza la misma lógica semver.

## Risks / Trade-offs

- **Publicación de versión en el mismo PR de infraestructura**: para activar el flujo en `main` hay que subir a `0.55.2`; su fusión publicará de verdad esa versión. Es el comportamiento deseado, pero implica una release real.
- **Workflow `workflow_dispatch` desde `publish`**: depende del permiso `actions: write` y de que `desktop.yml` esté en `main`; se verificará en la primera publicación. Si fallara, el tag y la release ya están creados y se puede relanzar `desktop` a mano.
- **Filtro de cambios de `desktop`**: ignorar líneas de versión puede requerir ajustes si cambia el formato de los manifiestos; se prueba con el cambio real `0.55.1 → 0.55.2`.
- **Reintentos**: si la imagen se publica y falla la creación del tag/release, relanzar `publish` reconstruye la imagen y completa lo que falte; el plan no duplica tag/release existentes.

## Migration Plan

1. Subir versión a `0.55.2` en `dev` y commitear el cambio completo (scripts, workflows, docs, versión y archivado OpenSpec).
2. Abrir PR `dev` → `main`; debe pasar `version`, `docker` y `ci-ok`.
3. Fusionar el PR; `publish` debe construir, publicar GHCR, crear `v0.55.2` y la release, y lanzar `desktop`.
4. Fusionar `main` de vuelta en `dev`.

Rollback: restaurar `release.yml` y `desktop.yml` con disparo por tag, retirar `version`/`release-plan.js` y volver al bump con commit/tag; las imágenes y tags ya publicados no se borran automáticamente.
