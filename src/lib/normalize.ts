import type {
  ElectionIdentity,
  Municipality,
  NormalizedCandidate,
  NormalizedResult,
  TseElectionConfig,
  TseMunicipalities,
} from "../types/tse";
import { TseElectionConfigSchema, TseMunicipalitiesSchema, TseResultSchema } from "../types/tse";

const asText = (value: unknown): string => (typeof value === "string" ? value : "");
const asNumber = (value: unknown): number => {
  const normalized = asText(value).replace(/\./g, "").replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
};

export function fastHash(value: string): string {
  let hash = 5381;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 33) ^ value.charCodeAt(index);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function tseDateToIso(date: string, time: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date);
  if (!match) return null;
  const safeTime = /^\d{2}:\d{2}:\d{2}$/.test(time) ? time : "00:00:00";
  return `${match[3]}-${match[2]}-${match[1]}T${safeTime}-03:00`;
}

export function resolveElection(raw: unknown, requested?: string): ElectionIdentity {
  const config: TseElectionConfig = TseElectionConfigSchema.parse(raw);
  const presidential = config.pl
    .flatMap((plebiscite) =>
      plebiscite.e.map((election) => ({ plebiscite, election })),
    )
    .filter(({ election }) =>
      election.abr.some((coverage) =>
        coverage.cp.some((office) => office.cd === "1" && office.ds.toLocaleLowerCase("pt-BR").includes("presidente")),
      ),
    );

  const selected = requested
    ? presidential.find(({ election }) => election.cd === requested || election.cdt2 === requested)
    : presidential.find(({ plebiscite, election }) => plebiscite.c === "ele2026" && election.cdt2);

  if (!selected) throw new Error("Pleito presidencial solicitado não foi encontrado no ele-c.json do TSE.");
  const isSecondRound = requested ? selected.election.cdt2 === requested : Boolean(selected.election.cdt2);
  const election = isSecondRound ? selected.election.cdt2 : selected.election.cd;
  return {
    cycle: selected.plebiscite.c,
    election,
    round: isSecondRound ? "2" : "1",
    name: isSecondRound
      ? selected.election.nm.replace(/1º Turno/i, "2º Turno")
      : selected.election.nm,
  };
}

export function normalizeResult(raw: unknown, rawText = JSON.stringify(raw)): NormalizedResult {
  const data = TseResultSchema.parse(raw);
  const office = data.carg.find((item) => item.cd === "1") ?? data.carg[0];
  const candidates: NormalizedCandidate[] = (office?.agr ?? [])
    .flatMap((aggregation) =>
      aggregation.par.flatMap((party) =>
        party.cand.map((candidate) => ({
          number: candidate.n,
          sequence: candidate.sqcand,
          name: candidate.nmu || candidate.nm,
          fullName: candidate.nm,
          party: party.sg,
          coalition: aggregation.com || aggregation.nm,
          votes: asNumber(candidate.vap),
          percentage: asNumber(candidate.pvapn || candidate.pvap),
          elected: candidate.e.toLowerCase() === "s",
          status: candidate.st,
        })),
      ),
    )
    .sort((left, right) => right.votes - left.votes || right.percentage - left.percentage);

  const sectionsCounted = asNumber(data.s.st);
  const validVotes = asNumber(data.v.vvc || data.v.vv);
  const finalWinner = candidates.find((candidate) =>
    candidate.elected && /eleit[oa]/i.test(candidate.status),
  );

  return {
    election: data.ele,
    round: data.t,
    scopeType: data.tpabr,
    scopeCode: data.cdabr,
    generatedAt: tseDateToIso(data.dg, data.hg),
    updatedAt: tseDateToIso(data.dt || data.dg, data.ht || data.hg),
    id: data.idg,
    final: data.tf.toLowerCase() === "s",
    mathematicallyConfirmed: Boolean(finalWinner),
    waiting: sectionsCounted === 0 && validVotes === 0,
    candidates,
    sections: {
      total: asNumber(data.s.ts),
      counted: sectionsCounted,
      percentage: asNumber(data.s.pstn || data.s.pst),
    },
    electorate: asNumber(data.e.te),
    turnout: asNumber(data.e.c),
    turnoutPercentage: asNumber(data.e.pcn || data.e.pc),
    abstention: asNumber(data.e.a),
    abstentionPercentage: asNumber(data.e.pan || data.e.pa),
    votes: {
      total: asNumber(data.v.tv),
      valid: validVotes,
      blank: asNumber(data.v.vb),
      null: asNumber(data.v.vn),
    },
    rawHash: fastHash(rawText),
  };
}

export function normalizeMunicipalities(raw: unknown): Municipality[] {
  const data: TseMunicipalities = TseMunicipalitiesSchema.parse(raw);
  return data.abr.flatMap((coverage) =>
    coverage.mu.map((municipality) => ({
      uf: coverage.cd.toLowerCase(),
      ufName: coverage.ds,
      code: municipality.cd,
      ibgeCode: municipality.cdi,
      name: municipality.nm || municipality.nmu,
    })),
  );
}

