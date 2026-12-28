#!/usr/bin/env node
/**
 * Sube la versión (semver) en la raíz, los workspaces, el lockfile y los
 * manifiestos del cliente de escritorio. No crea commit ni etiqueta: el
 * commit de versión se prepara en `dev` y la publicación se hace al fusionar
 * en `main` (workflow `publish`).
 *
 * Uso:
 *   node scripts/bump.js minor   # 0.1.0 -> 0.2.0 (feature/infra/docs, por defecto)
 *   node scripts/bump.js patch   # 0.2.0 -> 0.2.1 (bugfix/hotfix)
 *   node scripts/bump.js major   # 0.2.0 -> 1.0.0 (primera versión estable)
 *
 * Con BUMP_DRY_RUN=1 no toca ficheros: solo imprime la próxima versión.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { setVersion } from "./version.js";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DRY = process.env.BUMP_DRY_RUN === "1";

const type = process.argv[2] ?? "minor";
if (!["major", "minor", "patch"].includes(type)) {
  console.error(`Tipo de bump desconocido: ${type} (usa major | minor | patch)`);
  process.exit(1);
}

const rootPkg = JSON.parse(readFileSync(join(REPO_ROOT, "package.json"), "utf8"));
const [major, minor, patch] = rootPkg.version.split(".").map((n) => Number(n) || 0);
const next =
  type === "major" ? [major + 1, 0, 0] : type === "minor" ? [major, minor + 1, 0] : [major, minor, patch + 1];
const version = next.join(".");

console.log(`Versión actual: ${rootPkg.version} -> ${version} (${type})`);
if (DRY) {
  console.log("Modo dry-run: no se modifica nada.");
  process.exit(0);
}

setVersion(REPO_ROOT, version);
console.log(`Versión ${version} actualizada en paquetes y manifiestos.`);
console.log("Commitea el cambio en dev y abre el PR a main; al fusionarlo se publica la imagen, el tag y la release.");
