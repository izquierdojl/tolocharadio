# Desarrollo y release

> [← Volver al README](../README.md)

## Comandos de desarrollo

Comandos raíz:

```bash
npm run typecheck    # typecheck de todos los workspaces
npm run lint         # eslint de todos los workspaces
npm test             # tests de API y web
npm run verify       # typecheck + lint + tests de todos los workspaces
npm run verify:full  # verify + build
npm run build        # compila API (dist/) y web (dist/)
npm start            # arranca la API compilada (sirviendo la web si STATIC_DIR apunta a ella)
```

Migraciones de la base de datos (el arranque de la API ya las aplica automáticamente; para gestionarlas a mano, dentro del workspace `@tolocharadio/api`):

```bash
npm run db:generate   # genera una nueva migración desde el esquema de Drizzle
npm run db:migrate    # aplica las migraciones pendientes
```

## Cliente de escritorio (Tauri)

El workspace `apps/desktop` contiene el cliente nativo (Tauri 2 + Rust) que carga la
interfaz de un servidor TolochaRadio remoto y añade bandeja, controles multimedia,
atajos globales y autoactualización.

Requisitos de desarrollo:

- **Rust >= 1.90** (rustup) y las herramientas de compilación del sistema.
- **Linux (Debian/Ubuntu)**:
  ```bash
  sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
    libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev patchelf
  ```
- **Windows**: Visual Studio Build Tools (C++) y WebView2 (incluido en Windows 10/11).

Comandos:

```bash
npm run tauri dev --workspace @tolocharadio/desktop    # desarrollo con recarga
npm run tauri build --workspace @tolocharadio/desktop  # instaladores en src-tauri/target/release/bundle
```

La ventana principal se crea en Rust (`src-tauri/src/lib.rs`) con un guard de navegación
que solo permite la página local y el origen del servidor configurado. El puente con la
interfaz usa eventos (`player:update`, `player:command`, `external:open`,
`desktop:ready`, `desktop:info`).

### Claves del updater

La autoactualización firmada requiere un par de claves de Tauri:

```bash
npx tauri signer generate -- -w ~/.tauri/tolocharadio.key
```

- La **clave pública** se pega en `apps/desktop/src-tauri/tauri.conf.json`
  (`plugins.updater.pubkey`), sustituyendo el placeholder.
- La **clave privada** y su contraseña se guardan como secretos del repositorio:
  `TAURI_SIGNING_PRIVATE_KEY` y `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.
- Si se pierde la clave privada no se podrán publicar actualizaciones para las
  instalaciones existentes; guárdala en un lugar seguro.

## Ramas e integración continua (GitHub)

`dev` es la rama de integración y la predeterminada: recibe directos los cambios pequeños y por PR los de ramas o worktrees cuando son más complejos. `main` es producción: solo recibe PR desde `dev` (o el commit/tag de release del administrador) y es la única que publica imágenes. El CI y el release están gateados.

- **`ci`**: en `push` a `dev`/`main` y en `pull_request` a `dev`/`main`. `changes` detecta si el cambio toca código o Docker; `quality` ejecuta `npm ci`, `npm audit --omit=dev --audit-level=high`, `npm run verify` (typecheck + lint + tests de API y web) y `npm run build` cuando hay código, y se salta en PR `dev→main` porque el mismo SHA ya se validó en `dev`; `docker` construye, prueba y escanea la imagen solo en PRs que tocan archivos que afectan a la imagen; `ci-ok` agrega los resultados y es el check requerido en `main`. No se publica nada desde integración. La concurrencia cancela ejecuciones antiguas en PR y `dev`; en `main` nunca cancela para no romper el gate de release.
- **`release`**: al crear un tag `v*` **sobre `main`** espera a que el check `quality` del commit esté en verde, construye **una sola vez** la imagen, la escanea con Trivy y le hace smoke test (`/api/v1/health` y servido de la web) **antes** de publicarla en GHCR con tags semVer (`X.Y.Z`), `latest` y `node<versión de Node>`. Si el CI falla o el tag no está en `main`, no publica. Los tags de ramas sin fusionar no publican nada.
- **`desktop`**: se dispara con el tag y compila el cliente de escritorio en Linux y Windows publicando instaladores y `latest.json` (updater) como assets. Solo se ejecuta si `apps/desktop` cambió desde la release anterior (el diff ignora el bump de versiones); se puede forzar con `workflow_dispatch` (`force=true`). Requiere los secretos del updater.
- **`node-image`**: mantiene al día la base Node/Alpine de **la última release**. Se ejecuta al cambiar `.nvmrc` o el propio workflow, a diario y manualmente. Compara el último parche `26.x` de `nodejs.org/dist/index.json` y el digest de `node:26-alpine` con los labels de `:latest`; si cambia, reconstruye el tag de la última release (nunca `main`) y republica `:latest` y `:node<versión>`. Se puede lanzar a mano (`gh workflow run node-image.yml --ref main`) y forzar con `-f force=true`.
- **`security`**: cada día escanea `:latest` con Trivy y sube los resultados `HIGH`/`CRITICAL` a code scanning (SARIF), y audita los crates Rust del cliente de escritorio con `cargo audit`.
- **Dependabot** (`.github/dependabot.yml`): abre PRs semanales contra `dev` (rama predeterminada) para npm (grupos de producción y desarrollo con parches y menores) y GitHub Actions, y mensuales para los crates de `apps/desktop/src-tauri`. Las alertas y actualizaciones de seguridad están activadas en el repositorio y también van a `dev`.
- **Auto-merge** (`.github/workflows/dependabot-auto-merge.yml`): fusiona en `dev` los PRs minor/patch de npm y GitHub Actions cuando todos los checks están en verde. Espera explícitamente al CI y fusiona con `--squash --match-head-commit`; no usa `gh pr merge --auto` porque `dev` no tiene checks requeridos. Las actualizaciones major y los crates Rust se revisan a mano.
- **Protección de `main`**: requiere PR y el check `ci-ok` de `ci` (sin aprobaciones obligatorias); `ci-ok` agrega `changes`, `quality` y `docker`, y un check skipped cuenta como correcto. `enforce_admins=false` permite al administrador empujar el commit/tag de release.

### Carriles de trabajo

- **Cambio pequeño** (pocos archivos, sin dependencias, Dockerfile, migraciones ni desktop): `npm run verify`, push directo a `dev` y CI en segundo plano. No hace falta PR.
- **Cambio grande** (desktop, dependencias, Dockerfile, esquema o varias áreas): rama/worktree + PR a `dev`; el PR ejecuta `quality` y, si toca la imagen, `docker`/Trivy. Merge squash.
- **Release**: PR de `dev` a `main`, y ya en `main`, bump de versión y tag. El flujo OpenSpec de archivo/versionado no cambia: cada change archivado genera su versión y su release, como antes.

### Retención de imágenes

GHCR conserva los tags `X.Y.Z`, `latest` y `node<versión>`. No hay retención automática en el repo; la política recomendada es mantener las **últimas 10 releases** y borrar las anteriores desde la configuración del paquete o con un `workflow_dispatch` manual (con dry-run). Con 70 tags y ~2,2 GB de capas únicas, no es urgente.

La imagen acepta `--build-arg NODE_VERSION=<x.y.z>` para fijar la versión exacta de Node; por defecto usa la línea 26 (último parche disponible al construir). La etapa de ejecución elimina `npm`, `npx` y `corepack` porque el servicio solo necesita `node`; así no arrastra las dependencias internas de npm (con CVEs propios) dentro de la imagen publicada.

## Versionado automático

La versión sube **sola al archivar una especificación** (flujo OpenSpec): al finalizar el archivo de un change, se **fusiona la rama de trabajo a `dev`**; cuando toca liberar, se fusiona `dev` en `main` mediante PR y, ya en `main`, se ejecuta `node scripts/bump.js minor`. El script sincroniza la versión en la raíz, en todos los workspaces (incluido el cliente de escritorio, también en `src-tauri/tauri.conf.json` y `src-tauri/Cargo.toml`), crea el commit `chore: release vX.Y.Z` y el tag `vX.Y.Z`. Tras `git push origin main`, esperar a que el CI del commit esté en verde y ejecutar `git push origin --tags`: el tag dispara `release` → GHCR, y `desktop` publica instaladores solo si cambió `apps/desktop`. Las releases **solo se publican desde `main`**: el workflow ignora los tags que no apunten a un commit fusionado o cuyo CI no esté verde (guard `preflight`), así que nunca se etiqueta desde `dev` ni desde una rama de trabajo. Después de la release, fusiona `main` de vuelta en `dev` para que `dev` tenga el commit de versión.

Regla semver mientras la versión principal sea `0`:

| Situación | Bump | Ejemplo |
| --- | --- | --- |
| Nueva especificación archivada (feature, infraestructura, etc.) | `minor` (automático) | `0.1.0 → 0.2.0` |
| Bugfix / hotfix | `patch` | `0.2.0 → 0.2.1` |
| Primera versión estable (decisión tuya) | `major` | `0.2.0 → 1.0.0` |

Comandos manuales equivalentes (por si quieres lanzar un release sin archivar nada):

```bash
npm run release:spec   # minor (0.1.0 -> 0.2.0)
npm run release:fix    # patch (0.1.0 -> 0.1.1)
npm run release:major  # major (0.1.0 -> 1.0.0)
git push origin main
# esperar a que el check ci-ok del commit de release esté en verde
git push origin --tags
```

**A prueba de `openspec update`**: el trigger se ancla en el `AGENTS.md` de la raíz (que openspec
no regenera), por si `openspec update` sobreescribe el skill `openspec-archive-change` con su
template original. Tras ejecutar `openspec update`, revisa `git status` sobre
`.opencode/skills/`; si el paso de release desapareció, la regla del `AGENTS.md` sigue siendo
obligatoria (puedes re-añadir el paso 7 al skill manualmente si quieres).