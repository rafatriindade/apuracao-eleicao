import { useMemo } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import fixtureConfig from "../../fixtures/ele-c.json";
import fixtureSecondRound from "../../fixtures/br-6258.json";
import { CONFIG_PATH, municipalitiesPath, POLLING, resultPath, UF_CODES } from "../lib/constants";
import { fetchTseJson, TseHttpError } from "../lib/tse-client";
import { normalizeMunicipalities, normalizeResult, resolveElection } from "../lib/normalize";
import type { ElectionIdentity, Municipality, NormalizedResult } from "../types/tse";

export interface ScopeSelection {
  uf?: string;
  municipality?: string;
}

export interface ResultEnvelope {
  result: NormalizedResult;
  fetchedAt: number;
  stale: boolean;
  notModified: boolean;
}

const queryPolicy = {
  retry: (failures: number, error: Error) => !(error instanceof TseHttpError && error.status === 404) && failures < 4,
  retryDelay: (attempt: number) => Math.min(1_500 * 2 ** attempt, 60_000),
  refetchOnWindowFocus: "always" as const,
  refetchIntervalInBackground: false,
};

async function loadResult(path: string, signal?: AbortSignal): Promise<ResultEnvelope> {
  const response = await fetchTseJson<unknown>(path, signal);
  return {
    result: normalizeResult(response.payload, response.rawText),
    fetchedAt: response.fetchedAt,
    stale: response.stale,
    notModified: response.notModified,
  };
}

function replayResult(tick: number): ResultEnvelope {
  const normalized = normalizeResult(fixtureSecondRound);
  const phases = [
    [52.4, 47.6], [51.1, 48.9], [50.3, 49.7], [49.8, 50.2],
    [49.4, 50.6], [50.1, 49.9], [50.7, 49.3], [51.0, 49.0],
  ];
  const phase = phases[tick % phases.length];
  const total = 8_000_000 + (tick % phases.length) * 11_500_000;
  const sectionsPercentage = Math.min(12 + (tick % phases.length) * 12.2, 97.4);
  const candidates = normalized.candidates.slice(0, 2).map((candidate, index) => ({
    ...candidate,
    percentage: phase[index],
    votes: Math.round(total * phase[index] / 100),
    elected: false,
    status: "",
  })).sort((a, b) => b.votes - a.votes);
  return {
    fetchedAt: Date.now(), stale: false, notModified: false,
    result: {
      ...normalized,
      waiting: false,
      candidates,
      rawHash: `replay-${tick}`,
      updatedAt: new Date().toISOString(),
      sections: {
        total: 499_248,
        counted: Math.round(499_248 * sectionsPercentage / 100),
        percentage: sectionsPercentage,
      },
      electorate: 158_745_502,
      turnout: Math.round(total * 1.045),
      turnoutPercentage: 79.6,
      abstention: 32_385_000,
      abstentionPercentage: 20.4,
      votes: { total: Math.round(total * 1.045), valid: total, blank: Math.round(total * 0.018), null: Math.round(total * 0.027) },
    },
  };
}

export function useElectionIdentity() {
  const requested = import.meta.env.VITE_ELEICAO?.trim();
  const query = useQuery({
    queryKey: ["tse", "config"],
    queryFn: async ({ signal }) => (await fetchTseJson<unknown>(CONFIG_PATH, signal)).payload,
    initialData: fixtureConfig,
    staleTime: 60 * 60 * 1_000,
    ...queryPolicy,
  });
  const identity = useMemo<ElectionIdentity | undefined>(() => {
    try {
      return resolveElection(query.data, requested);
    } catch {
      return undefined;
    }
  }, [query.data, requested]);
  return { identity, query };
}

export function useElectionData(
  identity: ElectionIdentity | undefined,
  scope: ScopeSelection,
  options: { loadUfs: boolean; replay: boolean; replayTick: number },
) {
  const cycle = identity?.cycle ?? "";
  const election = identity?.election ?? "";
  const nationalPath = identity ? resultPath(cycle, election) : "";
  const selectedPath = identity && scope.uf
    ? resultPath(cycle, election, scope.uf, scope.municipality)
    : "";

  const national = useQuery<ResultEnvelope>({
    queryKey: ["tse", "result", nationalPath, options.replay ? options.replayTick : "live"],
    queryFn: ({ signal }) => options.replay ? Promise.resolve(replayResult(options.replayTick)) : loadResult(nationalPath, signal),
    enabled: Boolean(identity),
    refetchInterval: options.replay ? 2_000 : POLLING.national,
    structuralSharing: (previous, next) => {
      const oldData = previous as ResultEnvelope | undefined;
      const newData = next as ResultEnvelope;
      return oldData?.result.rawHash === newData.result.rawHash && oldData.stale === newData.stale ? oldData : newData;
    },
    ...queryPolicy,
  });

  const selected = useQuery<ResultEnvelope>({
    queryKey: ["tse", "result", selectedPath, options.replay ? options.replayTick : "live"],
    queryFn: ({ signal }) => options.replay ? Promise.resolve(replayResult(options.replayTick)) : loadResult(selectedPath, signal),
    enabled: Boolean(identity && scope.uf),
    refetchInterval: options.replay ? 2_000 : POLLING.scope,
    structuralSharing: (previous, next) => {
      const oldData = previous as ResultEnvelope | undefined;
      const newData = next as ResultEnvelope;
      return oldData?.result.rawHash === newData.result.rawHash && oldData.stale === newData.stale ? oldData : newData;
    },
    ...queryPolicy,
  });

  const municipalities = useQuery({
    queryKey: ["tse", "municipalities", cycle, election],
    queryFn: async ({ signal }) => {
      const response = await fetchTseJson<unknown>(municipalitiesPath(cycle, election), signal);
      return normalizeMunicipalities(response.payload);
    },
    enabled: Boolean(identity),
    staleTime: 24 * 60 * 60 * 1_000,
    ...queryPolicy,
  });

  const ufQueries = useQueries({
    queries: UF_CODES.map((uf) => ({
      queryKey: ["tse", "result", cycle, election, uf],
      queryFn: ({ signal }: { signal: AbortSignal }) => loadResult(resultPath(cycle, election, uf), signal),
      enabled: Boolean(identity && options.loadUfs && !options.replay),
      refetchInterval: POLLING.ufs,
      ...queryPolicy,
    })),
  });

  const ufResults = useMemo(() => UF_CODES.map((uf, index) => ({
    uf,
    data: ufQueries[index].data,
    loading: ufQueries[index].isLoading,
    error: ufQueries[index].error,
  })), [ufQueries]);

  return {
    national,
    selected,
    active: scope.uf ? selected : national,
    municipalities: (municipalities.data ?? []) as Municipality[],
    municipalitiesQuery: municipalities,
    ufResults,
  };
}

