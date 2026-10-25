type VercelRequest = { query: Record<string, string | string[] | undefined>; headers: Record<string, string | string[] | undefined> };
type VercelResponse = {
  status(code: number): VercelResponse;
  setHeader(name: string, value: string): VercelResponse;
  send(body: string | Uint8Array): VercelResponse;
  json(body: unknown): VercelResponse;
};

const TSE_ORIGIN = "https://resultados.tse.jus.br/oficial";
const SAFE_PATH = /^(comum\/config\/ele-c\.json|ele\d{4}\/\d+\/(dados|config|fotos)\/[a-z0-9_./-]+)$/i;

export default async function handler(request: VercelRequest, response: VercelResponse) {
  const rawPath = Array.isArray(request.query.path) ? request.query.path[0] : request.query.path;
  const path = rawPath ? decodeURIComponent(rawPath).replace(/^\/+/, "") : "";
  if (!path || path.includes("..") || !SAFE_PATH.test(path)) {
    return response.status(400).json({ error: "Caminho TSE inválido." });
  }

  const headers = new Headers({ Accept: "application/json,image/jpeg" });
  const etag = request.headers["if-none-match"];
  const modified = request.headers["if-modified-since"];
  if (typeof etag === "string") headers.set("If-None-Match", etag);
  if (typeof modified === "string") headers.set("If-Modified-Since", modified);

  const upstream = await fetch(`${TSE_ORIGIN}/${path}`, { headers });
  for (const name of ["content-type", "etag", "last-modified"]) {
    const value = upstream.headers.get(name);
    if (value) response.setHeader(name, value);
  }
  response.setHeader("Cache-Control", "public, s-maxage=15, stale-while-revalidate=45");
  response.setHeader("Access-Control-Allow-Origin", "*");
  if (upstream.status === 304) return response.status(304).send("");
  const body = new Uint8Array(await upstream.arrayBuffer());
  return response.status(upstream.status).send(body);
}

