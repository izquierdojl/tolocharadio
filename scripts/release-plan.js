// Decide qué falta por crear al publicar el commit actual. Falla, antes de
// construir nada, si la versión ya se publicó desde otro commit o si no supera
// a la última versión publicada.
import { spawnSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { compareVersions, latestPublished } from "./version.js";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export function planRelease({ version, sha, tagSha, hasRelease, latest }) {
  if (tagSha && tagSha !== sha) {
    throw new Error(`La etiqueta v${version} ya existe en el commit ${tagSha}: sube la versión`);
  }
  if (latest && compareVersions(version, latest) < 0) {
    throw new Error(`La versión ${version} es anterior a la última publicada v${latest}: sube la versión`);
  }
  return { version, createTag: !tagSha, createRelease: !hasRelease };
}

export function tagCommit(root, tag) {
  const result = spawnSync("git", ["rev-parse", "--verify", "--quiet", `refs/tags/${tag}^{commit}`], {
    cwd: root,
    encoding: "utf8",
  });
  return result.status === 0 ? result.stdout.trim() : undefined;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMain) {
  const root = REPO_ROOT;
  const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const sha = process.env.GITHUB_SHA;
  if (!sha) throw new Error("Falta GITHUB_SHA");
  const tagSha = tagCommit(root, `v${version}`);
  const hasRelease = spawnSync("gh", ["release", "view", `v${version}`], { cwd: root, stdio: "ignore" }).status === 0;
  const plan = planRelease({
    version,
    sha,
    tagSha,
    hasRelease,
    latest: latestPublished(root),
  });
  const output = `version=${plan.version}\ncreate_tag=${plan.createTag}\ncreate_release=${plan.createRelease}\n`;
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, output);
  process.stdout.write(output);
}
