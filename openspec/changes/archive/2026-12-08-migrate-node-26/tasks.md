# Tasks

## 1. Fijar Node 26 en la configuración

- [x] 1.1 Actualizar `.nvmrc` a `26` y `engines.node` a `>=26` en `package.json`, `apps/api/package.json` y `apps/web/package.json`; verificar con `cat .nvmrc` y `node -p` que los cuatro valores son `26`/`>=26`.
- [x] 1.2 Cambiar `ARG NODE_VERSION` del `Dockerfile` a `26` y actualizar sus comentarios; verificar con `grep NODE_VERSION Dockerfile` y comprobando que las tres etapas usan `node:${NODE_VERSION}-alpine`.
- [x] 1.3 Fijar `node-version: 26` en `.github/workflows/ci.yml` y `.github/workflows/desktop.yml`; verificar con `grep -n 'node-version' .github/workflows/ci.yml .github/workflows/desktop.yml`.
- [x] 1.4 Actualizar `.github/workflows/release.yml` para resolver el último parche `v26.` y ajustar el mensaje de error a `Node 26.x`; verificar con `grep -n 'v26\|Node 26' .github/workflows/release.yml`.
- [x] 1.5 Poner `NODE_MAJOR: "26"` en `.github/workflows/node-image.yml` y actualizar los comentarios que describen la línea; verificar con `grep -n 'NODE_MAJOR\|26.x\|node:26' .github/workflows/node-image.yml`.

## 2. Documentación

- [x] 2.1 Actualizar `AGENTS.md`, `docs/desarrollo.md`, `docs/arquitectura.md` y `docs/instalacion.md` para hablar de Node 26 / `26.x` / `node:26-alpine`, sin tocar `openspec/changes/archive/`; verificar con `grep -rn --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=archive -E 'Node 22|22\.x|node:22|>= 22' AGENTS.md docs/` que no quedan referencias a la línea 22.

## 3. Verificación e integración

- [x] 3.1 Ejecutar `npm ci` y `npm run verify:full` con Node 26 (contenedor `node:26-alpine` con `python3 make g++` o entorno local equivalente); verificar que termina en verde y que el build reporta `precache 17 entries` (sin el aviso de glob).
- [x] 3.2 Construir la imagen con `NODE_VERSION=26.14.0` y ejecutar el smoke test de `/api/v1/health`; verificar que el contenedor arranca, responde `ok` y no hay errores de `better-sqlite3`/`sharp` en los logs.
- [x] 3.3 Abrir PR desde `feat/migrate-node-26`, esperar `quality` y `docker` en verde; verificar el estado de los checks con `gh pr checks`.

## Workflow follow-up

- Fusionar el PR a `main` (squash) y actualizar `main` en local.
- Archivar el change con OpenSpec, commitear el archivado y `git push`.
- Publicar release `minor` desde `main` (`node scripts/bump.js minor`), push de `main`, esperar CI verde y push del tag; vigilar los workflows `release` y `node-image`.
