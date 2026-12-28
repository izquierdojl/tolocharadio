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
npm run version:set -- X.Y.Z  # cambia la versión en todos los paquetes y manifiestos
npm run version:check         # comprueba que la versión supera a la última publicada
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

`dev` es la rama de integración y la predeterminada: recibe directos los cambios pequeños y por PR los de ramas o worktrees cuando son más complejos. `main` es producción: solo recibe PR desde `dev` y **al fusionar en `main` se publica automáticamente la imagen, la etiqueta y la release**. El CI y la publicación están gateados.

- **`ci`**: en `push` a `dev`/`main` y en `pull_request` a `dev`/`main`. `changes` detecta si el cambio toca código o Docker; `version` (solo en PR a `main`) exige que la versión supere a la última etiqueta `v*`; `quality` ejecuta `npm ci`, `npm audit --omit=dev --audit-level=high`, `npm run verify` (typecheck + lint + tests de API y web) y `npm run build` cuando hay código, y se salta en PR `dev→main` porque el mismo SHA ya se validó en `dev`; `docker` construye, prueba y escanea la imagen solo en PRs que tocan archivos que afectan a la imagen; `ci-ok` agrega los resultados y es el check requerido en `main`. No se publica nada desde integración. La concurrencia cancela ejecuciones antiguas en PR y `dev`; en `main` nunca cancela para no romper el gate de publicación.
- **`publish`**: en `push` a `main` (y manualmente con `gh workflow run publish.yml --ref main`). `preflight` comprueba que el commit está en `main` y espera a que `ci-ok` esté en verde; `release-plan.js` falla antes de construir si la etiqueta `vX.Y.Z` ya existe en otro commit o si la versión no supera la última publicada; después construye **una sola vez** la imagen, la escanea con Trivy y le hace smoke test (`/api/v1/health` y servido de la web), la publica en GHCR con tags `X.Y.Z`, `latest` y `node<versión de Node>`, crea y sube el tag `vX.Y.Z` en el commit de merge, crea la release de GitHub (con notas generadas y `Latest`) y lanza `desktop`. Si la imagen o algún paso falla, no se publica el tag; relanzar `publish` completa solo lo que falte.
- **`desktop`**: lo lanza `publish` mediante `workflow_dispatch` tras crear el tag y la release; también se puede lanzar a mano con `gh workflow run desktop.yml --ref main -f tag=vX.Y.Z`. Compila el cliente de escritorio en Linux y Windows publicando instaladores y `latest.json` (updater) como assets. Solo se ejecuta si `apps/desktop` cambió desde la release anterior, ignorando los cambios que solo suben la versión en `package.json`, `tauri.conf.json`, `Cargo.toml` y `Cargo.lock`; se puede forzar con `force=true`. Requiere los secretos del updater.
- **`node-image`**: mantiene al día la base Node/Alpine de **la última release**. Se ejecuta al cambiar `.nvmrc` o el propio workflow, a diario y manualmente. Compara el último parche `26.x` de `nodejs.org/dist/index.json` y el digest de `node:26-alpine` con los labels de `:latest`; si cambia, reconstruye el tag de la última release (nunca `main`) y republica `:latest` y `:node<versión>`. Se puede lanzar a mano (`gh workflow run node-image.yml --ref main`) y forzar con `-f force=true`.
- **`security`**: cada día escanea `:latest` con Trivy y sube los resultados `HIGH`/`CRITICAL` a code scanning (SARIF), y audita los crates Rust del cliente de escritorio con `cargo audit`.
- **Dependabot** (`.github/dependabot.yml`): abre PRs semanales contra `dev` (rama predeterminada) para npm (grupos de producción y desarrollo con parches y menores) y GitHub Actions, y mensuales para los crates de `apps/desktop/src-tauri`. Las alertas y actualizaciones de seguridad están activadas en el repositorio y también van a `dev`.
- **Auto-merge** (`.github/workflows/dependabot-auto-merge.yml`): fusiona en `dev` los PRs minor/patch de npm y GitHub Actions cuando todos los checks están en verde. Espera explícitamente al CI y fusiona con `--squash --match-head-commit`; no usa `gh pr merge --auto` porque `dev` no tiene checks requeridos. Las actualizaciones major y los crates Rust se revisan a mano.
- **Protección de `main`**: requiere PR y el check `ci-ok` de `ci` (sin aprobaciones obligatorias); `ci-ok` agrega `changes`, `version`, `quality` y `docker`, y un check skipped cuenta como correcto. `enforce_admins=false` permite al administrador saltarse la protección si hace falta para una operación de release.

### Carriles de trabajo

- **Cambio pequeño** (pocos archivos, sin dependencias, Dockerfile, migraciones ni desktop): `npm run verify`, push directo a `dev` y CI en segundo plano. No hace falta PR.
- **Cambio grande** (desktop, dependencias, Dockerfile, esquema o varias áreas): rama/worktree + PR a `dev`; el PR ejecuta `quality` y, si toca la imagen, `docker`/Trivy. Merge squash.
- **Release**: en `dev`, subir la versión con `npm run release:spec|fix|major` (o `npm run version:set -- X.Y.Z`) y commitear el cambio; abrir el PR `dev` → `main` (el check `version` exige que supere la última publicada) y fusionarlo; `publish` crea automáticamente imagen, tag y release. El flujo OpenSpec de archivo/versionado no cambia: cada change archivado genera su versión y su release.

### Retención de imágenes

GHCR conserva los tags `X.Y.Z`, `latest` y `node<versión>`. No hay retención automática en el repo; la política recomendada es mantener las **últimas 10 releases** y borrar las anteriores desde la configuración del paquete o con un `workflow_dispatch` manual (con dry-run). Con 70 tags y ~2,2 GB de capas únicas, no es urgente.

La imagen acepta `--build-arg NODE_VERSION=<x.y.z>` para fijar la versión exacta de Node; por defecto usa la línea 26 (último parche disponible al construir). La etapa de ejecución elimina `npm`, `npx` y `corepack` porque el servicio solo necesita `node`; así no arrastra las dependencias internas de npm (con CVEs propios) dentro de la imagen publicada.

## Versionado automático

La versión se prepara en `dev` y se publica **automáticamente al fusionar en `main`**. Al finalizar el archivo de un change, se fusiona la rama de trabajo a `dev` (directo o con PR); en `dev`, antes de abrir el PR a `main`, se sube la versión con `node scripts/bump.js minor|patch|major` o con `npm run version:set -- X.Y.Z`. El script actualiza raíz, workspaces, `package-lock.json`, `tauri.conf.json`, `Cargo.toml` y `Cargo.lock`, pero **no crea commit ni tag**: el commit de versión se hace en `dev` y se incluye en el PR `dev` → `main`.

El check `version` de `ci` exige que la versión supere a la última etiqueta `v*` antes de permitir el PR a `main`. Al fusionarlo, el push a `main` dispara `publish`, que espera `ci-ok`, construye, escanea y prueba la imagen, la publica en GHCR (`X.Y.Z`, `latest` y `node<versión>`), crea y sube el tag `vX.Y.Z` sobre el commit de merge, crea la release de GitHub y lanza `desktop`. No se etiqueta ni se empujan tags a mano; relanzar `publish` completa una publicación interrumpida sin duplicar tag o release (`release-plan.js` falla antes de construir si la versión ya se publicó desde otro commit o no supera la última). Después de la release, fusiona `main` de vuelta en `dev` para que `dev` tenga el commit de merge.

Regla semver mientras la versión principal sea `0`:

| Situación | Bump | Ejemplo |
| --- | --- | --- |
| Nueva especificación archivada (feature, infraestructura, etc.) | `minor` (lo habitual) | `0.1.0 → 0.2.0` |
| Bugfix / hotfix | `patch` | `0.2.0 → 0.2.1` |
| Primera versión estable (decisión tuya) o cambio incompatible | `major` | `0.2.0 → 1.0.0` |

Comandos manuales equivalentes (se ejecutan en `dev` antes del PR a `main`):

```bash
npm run version:set -- 0.56.0   # versión explícita
npm run release:spec            # minor: siguiente minor (0.1.0 -> 0.2.0)
npm run release:fix             # patch: siguiente patch (0.1.0 -> 0.1.1)
npm run release:major           # major: siguiente major (0.1.0 -> 1.0.0)
npm run version:check           # comprueba versión y sincronía antes del PR
git add -A && git commit         # commit en dev
# abrir PR dev→main; al fusionar, publish publica imagen, tag y release
```

**A prueba de `openspec update`**: el trigger se ancla en el `AGENTS.md` de la raíz (que openspec
no regenera), por si `openspec update` sobreescribe el skill `openspec-archive-change` con su
template original. Tras ejecutar `openspec update`, revisa `git status` sobre
`.opencode/skills/`; si el paso de release desapareció, la regla del `AGENTS.md` sigue siendo
obligatoria (puedes re-añadir el paso 7 al skill manualmente si quieres).