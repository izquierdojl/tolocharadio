# Design

## Context

Ver `proposal.md` para la motivación. El proyecto fija la versión de Node en varios sitios que deben moverse en bloque; si se desincroniza uno solo, el build local, la CI y la imagen publicada pueden usar versiones distintas:

- `.nvmrc` (entorno local) y `engines` en la raíz, `apps/api` y `apps/web`.
- `Dockerfile`: `ARG NODE_VERSION=22` y las tres etapas (`deps`, `build`, `runtime`) sobre `node:${NODE_VERSION}-alpine`.
- `ci.yml` y `desktop.yml`: `node-version: 22`.
- `release.yml`: resuelve el último parche `v22.x` de `nodejs.org/dist/index.json` y lo pasa como `NODE_VERSION`.
- `node-image.yml`: `NODE_MAJOR: "22"` y comentarios asociados.
- Documentación (`AGENTS.md`, `docs/*`).

Restricciones relevantes:

- `better-sqlite3` es una dependencia nativa del API y `sharp` del build web. Ambas deben funcionar en Node 26 (prebuild disponible o compilación desde fuente).
- `node-image.yml` reconstruye **el último tag de release**, no `main`; al cambiar `NODE_MAJOR` a 26, la primera ejecución reconstruirá la última release sobre Node 26. Eso es deseable como validación, pero no debe confundirse con una release nueva.
- El tag de release solo se crea desde `main` con el CI del commit en verde (`release.yml` hace preflight).

## Goals / Non-Goals

**Goals:**

- Que todos los puntos de fijación de Node apunten a la línea 26 de forma coherente.
- Que CI, build de Docker y release usen el mismo Node 26.x.
- Detectar en el PR cualquier incompatibilidad de dependencias nativas antes de publicar.

**Non-Goals:**

- Cambiar el runtime de ejecución a otra plataforma (Bun, Deno, etc.).
- Adoptar APIs nuevas de Node 26 o eliminar compatibilidad con Node 22 en el código fuente.
- Tocar los specs de comportamiento: la aplicación debe comportarse igual.
- Actualizar dependencias npm o Rust ajenas a la migración.

## Decisions

### 1. Migrar a Node 26 en un único change

Se mueven todas las fijaciones a la vez (`.nvmrc`, `engines`, Dockerfile, workflows, docs). Alternativa considerada: migrar solo la imagen y dejar la CI en 22; se descarta porque produciría builds distintos entre CI y producción y ocultaría fallos específicos de Node 26.

Alternativa considerada: saltar a Node 24 (también LTS). Se descarta porque 26 es la LTS vigente y el objetivo es reducir deuda, no quedarse una línea por detrás.

### 2. `engines` en `>=26` (no `^26`)

El proyecto usa `>=22`; se mantiene el mismo criterio con `>=26` para no bloquear versiones futuras compatibles. No se añade `engines` a `apps/desktop` porque no lo tiene hoy y su build lo controla Tauri/CI.

### 3. El release sigue resolviendo el último parche desde `nodejs.org`

`release.yml` ya obtiene la última versión de la línea desde `nodejs.org/dist/index.json` y la usa como `NODE_VERSION` y para el label de la base. Solo cambia el prefijo `v22.` → `v26.`. Así la imagen publicada queda en el último parche 26.x sin fijar una versión manual en el workflow.

`node-image.yml` mantiene el mismo patrón con `NODE_MAJOR: "26"`, de modo que `:latest` y `:node<versión>` se reconstruyen cuando cambia el parche o el digest de `node:26-alpine`.

### 4. Validación de nativos dentro del PR

El job `quality` de CI ejecuta `npm ci` en Ubuntu con Node 26; si `better-sqlite3` o `sharp` no tuvieran prebuild para esa ABI, Ubuntu tiene toolchain para compilar. Además, el job `docker` (se activa al tocar `Dockerfile`/lockfile) construye la imagen sobre `node:26-alpine`, cuya etapa `deps` instala `python3`, `make` y `g++` explícitamente. Entre ambos se cubre prebuild y compilación desde fuente.

En local se valida con `docker build` y un smoke test antes de pedir la release.

## Risks / Trade-offs

- **[`better-sqlite3` sin prebuild para Node 26]** → la imagen instala toolchain y compila desde fuente; CI lo valida antes de publicar. Si fallara, se fija una versión de `better-sqlite3` con soporte o se pospone la migración.
- **[`sharp` sin binario para Node 26]** → `sharp` 0.35.x usa binarios precompilados por plataforma; el build web en CI y Docker lo verifica. Si fallara, se actualiza `sharp` dentro del mismo change.
- **[`node-image` reconstruye la última release con Node 26]** → es una validación útil, pero puede repuntar `:latest` a la release anterior compilada en 26 antes de que exista la nueva release. Es aceptable porque el código es el mismo; la release siguiente vuelve a publicar `:latest`.
- **[Entornos locales con Node 22]** → `engines >=26` no bloquea por defecto en npm, pero `.nvmrc` y la documentación lo dejan claro. El desarrollador debe ejecutar `nvm use`.
- **[Rollback]** → revertir el change devuelve todos los pins a 22; la base `node:22-alpine` sigue disponible.

## Migration Plan

1. Rama `feat/migrate-node-26` con el change OpenSpec y los cambios de configuración.
2. `npm ci` + `npm run verify:full` con Node 26 (local o contenedor).
3. `docker build` sobre `node:26-alpine` + smoke test del contenedor.
4. PR con auto-merge; esperar `quality` y `docker` en verde.
5. Fusionar a `main`, archivar el change y publicar release `minor` desde `main`.
6. Vigilar `release` (build/scan/smoke/publicación) y `node-image` (reconstrucción de `:latest` con Node 26).

## Open Questions

Ninguna que afecte al alcance. La disponibilidad de prebuilds concretos se resuelve con la validación del PR, no con una decisión previa.
