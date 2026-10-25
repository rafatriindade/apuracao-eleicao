import { TSE_ORIGIN } from "./constants";

interface CacheEnvelope<T> {
  payload: T;
  rawText: string;
  etag: string | null;
  lastModified: string | null;
  savedAt: number;
}

export class TseHttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "TseHttpError";
  }
}

const memory = new Map<string, CacheEnvelope<unknown>>();

function storageKey(path: string) {
  return `radar-eleitoral:tse:${path}`;
}

function readCache<T>(path: string): CacheEnvelope<T> | null {
  const inMemory = memory.get(path) as CacheEnvelope<T> | undefined;
  if (inMemory) return inMemory;
  try {
    const saved = localStorage.getItem(storageKey(path));
    if (!saved) return null;
    const parsed = JSON.parse(saved) as CacheEnvelope<T>;
    memory.set(path, parsed);
    return parsed;
  } catch {
    return null;
  }
}

function saveCache<T>(path: string, cache: CacheEnvelope<T>) {
  memory.set(path, cache);
  try {
    localStorage.setItem(storageKey(path), JSON.stringify(cache));
  } catch {
    // Quota/privacidade: o cache em memória continua funcionando.
  }
}

function endpoint(path: string) {
  const proxy = import.meta.env.VITE_TSE_PROXY_BASE?.trim();
  return proxy
    ? `${proxy.replace(/\/$/, "")}?path=${encodeURIComponent(path)}`
    : `${TSE_ORIGIN}/${path}`;
}

export interface TseFetchResult<T> {
  payload: T;
  rawText: string;
  fetchedAt: number;
  stale: boolean;
  notModified: boolean;
}

export async function fetchTseJson<T>(path: string, signal?: AbortSignal): Promise<TseFetchResult<T>> {
  const cached = readCache<T>(path);
  const headers = new Headers({ Accept: "application/json" });
  if (cached?.etag) headers.set("If-None-Match", cached.etag);
  if (cached?.lastModified) headers.set("If-Modified-Since", cached.lastModified);

  try {
    const response = await fetch(endpoint(path), { headers, signal, cache: "no-cache" });
    if (response.status === 304 && cached) {
      return { payload: cached.payload, rawText: cached.rawText, fetchedAt: Date.now(), stale: false, notModified: true };
    }
    if (response.status === 404) throw new TseHttpError(404, "Aguardando publicação do arquivo pelo TSE.");
    if (!response.ok) throw new TseHttpError(response.status, `TSE respondeu HTTP ${response.status}.`);
    const rawText = await response.text();
    const payload = JSON.parse(rawText) as T;
    saveCache(path, {
      payload,
      rawText,
      etag: response.headers.get("etag"),
      lastModified: response.headers.get("last-modified"),
      savedAt: Date.now(),
    });
    return { payload, rawText, fetchedAt: Date.now(), stale: false, notModified: false };
  } catch (error) {
    if (signal?.aborted) throw error;
    if (error instanceof TseHttpError && error.status === 404) throw error;
    if (cached) {
      return { payload: cached.payload, rawText: cached.rawText, fetchedAt: cached.savedAt, stale: true, notModified: false };
    }
    throw error;
  }
}

export function clearTseCache(path?: string) {
  if (path) {
    memory.delete(path);
    localStorage.removeItem(storageKey(path));
  }
}

