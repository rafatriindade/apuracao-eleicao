import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const output = resolve(root, "fixtures");
await mkdir(output, { recursive: true });

const sources = {
  "ele-c.json": "https://resultados.tse.jus.br/oficial/comum/config/ele-c.json",
  "br-6257.json": "https://resultados.tse.jus.br/oficial/ele2026/6257/dados/br/br-c0001-e006257-u.json",
  "sp-6257.json": "https://resultados.tse.jus.br/oficial/ele2026/6257/dados/sp/sp-c0001-e006257-u.json",
  "br-6258.json": "https://resultados.tse.jus.br/oficial/ele2026/6258/dados/br/br-c0001-e006258-u.json",
  "municipios-6258.json": "https://resultados.tse.jus.br/oficial/ele2026/6258/config/mun-e006258-cm.json",
};

const report = [];
for (const [file, url] of Object.entries(sources)) {
  const response = await fetch(url, { headers: { Origin: "http://localhost:5173" } });
  const body = await response.text();
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  JSON.parse(body);
  await writeFile(resolve(output, file), `${body.trim()}\n`, "utf8");
  report.push({
    file,
    url,
    status: response.status,
    bytes: Buffer.byteLength(body),
    cors: response.headers.get("access-control-allow-origin"),
    etag: response.headers.get("etag"),
    lastModified: response.headers.get("last-modified"),
  });
}

await writeFile(
  resolve(output, "fetch-report.json"),
  `${JSON.stringify({ fetchedAt: new Date().toISOString(), sources: report }, null, 2)}\n`,
  "utf8",
);
console.table(report);

