import { z } from "zod";

const text = z.string().optional().default("");

export const TseCandidateSchema = z
  .object({
    n: text,
    sqcand: text,
    nm: text,
    nmu: text,
    dt: text,
    dvt: text,
    seq: text,
    e: text,
    st: text,
    vap: text,
    pvap: text,
    pvapn: text,
    vs: z.array(z.record(z.string(), z.unknown())).optional().default([]),
  })
  .passthrough();

export const TsePartySchema = z
  .object({
    n: text,
    sg: text,
    nm: text,
    nfed: text,
    tvtn: text,
    tvan: text,
    cand: z.array(TseCandidateSchema).optional().default([]),
  })
  .passthrough();

export const TseAggregationSchema = z
  .object({
    n: text,
    nm: text,
    tp: text,
    com: text,
    par: z.array(TsePartySchema).optional().default([]),
  })
  .passthrough();

export const TseOfficeSchema = z
  .object({
    cd: text,
    nmn: text,
    nmm: text,
    nmf: text,
    nv: text,
    agr: z.array(TseAggregationSchema).optional().default([]),
  })
  .passthrough();

export const TseResultSchema = z
  .object({
    ele: text,
    t: text,
    f: text,
    sup: text,
    tpabr: text,
    cdabr: text,
    dg: text,
    hg: text,
    idg: text,
    dt: text,
    ht: text,
    dv: text,
    tf: text,
    and: text,
    esae: text,
    carg: z.array(TseOfficeSchema).optional().default([]),
    s: z.record(z.string(), z.unknown()).optional().default({}),
    e: z.record(z.string(), z.unknown()).optional().default({}),
    v: z.record(z.string(), z.unknown()).optional().default({}),
  })
  .passthrough();

const ConfigOfficeSchema = z.object({ cd: text, ds: text, tp: text }).passthrough();
const ConfigCoverageSchema = z
  .object({
    cd: text,
    cp: z.array(ConfigOfficeSchema).optional().default([]),
  })
  .passthrough();
const ConfigElectionSchema = z
  .object({
    cd: text,
    cdt2: text,
    sqele: text,
    nm: text,
    t: text,
    tp: text,
    abr: z.array(ConfigCoverageSchema).optional().default([]),
  })
  .passthrough();
const ConfigPlebisciteSchema = z
  .object({
    cd: text,
    cdpr: text,
    c: text,
    dt: text,
    dtlim: text,
    e: z.array(ConfigElectionSchema).optional().default([]),
  })
  .passthrough();

export const TseElectionConfigSchema = z
  .object({
    dg: text,
    hg: text,
    f: text,
    idg: text,
    pl: z.array(ConfigPlebisciteSchema).optional().default([]),
  })
  .passthrough();

const MunicipalitySchema = z
  .object({
    cd: text,
    cdi: text,
    nm: text,
    nmu: text,
  })
  .passthrough();

export const TseMunicipalitiesSchema = z
  .object({
    dg: text,
    hg: text,
    idg: text,
    f: text,
    abr: z
      .array(
        z
          .object({
            cd: text,
            ds: text,
            mu: z.array(MunicipalitySchema).optional().default([]),
          })
          .passthrough(),
      )
      .optional()
      .default([]),
  })
  .passthrough();

export type TseResult = z.infer<typeof TseResultSchema>;
export type TseElectionConfig = z.infer<typeof TseElectionConfigSchema>;
export type TseMunicipalities = z.infer<typeof TseMunicipalitiesSchema>;

export interface ElectionIdentity {
  cycle: string;
  election: string;
  round: "1" | "2";
  name: string;
}

export interface NormalizedCandidate {
  number: string;
  sequence: string;
  name: string;
  fullName: string;
  party: string;
  coalition: string;
  votes: number;
  percentage: number;
  elected: boolean;
  status: string;
}

export interface NormalizedResult {
  election: string;
  round: string;
  scopeType: string;
  scopeCode: string;
  generatedAt: string | null;
  updatedAt: string | null;
  id: string;
  final: boolean;
  mathematicallyConfirmed: boolean;
  waiting: boolean;
  candidates: NormalizedCandidate[];
  sections: { total: number; counted: number; percentage: number };
  electorate: number;
  turnout: number;
  turnoutPercentage: number;
  abstention: number;
  abstentionPercentage: number;
  votes: { total: number; valid: number; blank: number; null: number };
  rawHash: string;
}

export interface Municipality {
  uf: string;
  ufName: string;
  code: string;
  ibgeCode: string;
  name: string;
}

