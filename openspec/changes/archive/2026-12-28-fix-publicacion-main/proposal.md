# Proposal

## Why

La primera publicación automática (`v0.55.2`) destapó dos fallos en el flujo recién estrenado:

- En `push` a `main`, `dorny/paths-filter@v4` comparaba la rama predeterminada (`dev`) con `main` en vez de con el commit anterior, detectando 0 archivos. Por eso `quality` se saltaba, `ci-ok` pasaba sin validar código y `desktop` fallaba al esperar el check `quality`.
- `cargo audit` detectó `RUSTSEC-2026-0724` en `zbus 5.19.0` (corregido en `5.19.1`), haciendo fallar `security`.

Se corrige el flujo y la dependencia, y se publica `0.55.3` como parche.

## What Changes

- `ci.yml`: fijar `base` de `dorny/paths-filter` en push a `github.event.before` (y en PR a `pull_request.base.sha`) para que los cambios del merge en `main` se detecten correctamente y `quality`/`docker` se ejecuten cuando toca.
- `desktop.yml`: esperar al check agregador `ci-ok` en vez de `quality`, coherente con `publish` y con los jobs que pueden saltarse.
- `apps/desktop/src-tauri/Cargo.lock`: actualizar `zbus` y `zbus_macros` de `5.19.0` a `5.19.1` para corregir `RUSTSEC-2026-0724`.
- Versión `0.55.2 → 0.55.3` en paquetes, lockfiles y manifiestos de escritorio.

## Capabilities

### New Capabilities

Ninguna. Es corrección de infraestructura de CI/publicación y dependencia del cliente (`skip_specs: true`).

### Modified Capabilities

Ninguna.

## Impact

- `.github/workflows/ci.yml`, `.github/workflows/desktop.yml`.
- `apps/desktop/src-tauri/Cargo.lock` (zbus/zbus_macros).
- Versión `0.55.3` en `package.json`, workspaces, `package-lock.json`, `tauri.conf.json`, `Cargo.toml` y `Cargo.lock`.
- Sin cambios de código de aplicación ni API. La publicación de `v0.55.3` incluye la compilación del cliente de escritorio por el cambio real en `Cargo.lock`.
