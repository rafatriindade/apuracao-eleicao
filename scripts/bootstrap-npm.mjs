import { createWriteStream, existsSync, mkdirSync, rmSync } from "node:fs";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const tools = join(root, ".tools");
const npmRoot = join(tools, "npm");
const archive = join(tools, "npm.tgz");

if (existsSync(join(npmRoot, "package", "bin", "npm-cli.js"))) {
  console.log("npm local já disponível.");
  process.exit(0);
}

mkdirSync(tools, { recursive: true });
rmSync(npmRoot, { recursive: true, force: true });
mkdirSync(npmRoot, { recursive: true });

const metadata = await fetch("https://registry.npmjs.org/npm/latest").then((response) => {
  if (!response.ok) throw new Error(`Falha ao consultar npm: ${response.status}`);
  return response.json();
});

const response = await fetch(metadata.dist.tarball);
if (!response.ok || !response.body) throw new Error(`Falha ao baixar npm: ${response.status}`);
await pipeline(Readable.fromWeb(response.body), createWriteStream(archive));

const result = spawnSync("tar", ["-xzf", archive, "-C", npmRoot], {
  cwd: root,
  stdio: "inherit",
});
if (result.status !== 0) throw new Error("Falha ao extrair npm.");
console.log(`npm ${metadata.version} instalado em ${npmRoot}`);

