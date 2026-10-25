import { describe, expect, it } from "vitest";
import configFixture from "../../fixtures/ele-c.json";
import brazilFirstRound from "../../fixtures/br-6257.json";
import saoPauloFirstRound from "../../fixtures/sp-6257.json";
import brazilSecondRound from "../../fixtures/br-6258.json";
import municipalitiesFixture from "../../fixtures/municipios-6258.json";
import { normalizeMunicipalities, normalizeResult, resolveElection } from "./normalize";

describe("resolveElection", () => {
  it("descobre o segundo turno no campo cdt2 da configuração real", () => {
    expect(resolveElection(configFixture)).toMatchObject({ cycle: "ele2026", election: "6258", round: "2" });
  });

  it("aceita o modo de desenvolvimento com o primeiro turno", () => {
    expect(resolveElection(configFixture, "6257")).toMatchObject({ election: "6257", round: "1" });
  });
});

describe("normalizeResult", () => {
  it("normaliza votos, percentuais e progresso do Brasil no primeiro turno", () => {
    const result = normalizeResult(brazilFirstRound);
    expect(result.election).toBe("6257");
    expect(result.sections).toEqual({ total: 499248, counted: 499248, percentage: 100 });
    expect(result.votes.valid).toBe(119300788);
    expect(result.votes.blank).toBe(2300798);
    expect(result.candidates).toHaveLength(12);
    expect(result.candidates[0]).toMatchObject({ number: "22", name: "FLAVIO BOLSONARO", votes: 56104503 });
    expect(result.candidates[0].percentage).toBeCloseTo(47.027772356);
    expect(result.waiting).toBe(false);
  });

  it("normaliza a fixture real de São Paulo", () => {
    const result = normalizeResult(saoPauloFirstRound);
    expect(result.scopeCode).toBe("sp");
    expect(result.electorate).toBe(34122892);
    expect(result.turnoutPercentage).toBeCloseTo(77.461171814);
    expect(result.candidates[0].votes).toBe(12922023);
  });

  it("detecta o segundo turno publicado, porém ainda zerado", () => {
    const result = normalizeResult(brazilSecondRound);
    expect(result.election).toBe("6258");
    expect(result.candidates).toHaveLength(2);
    expect(result.sections.counted).toBe(0);
    expect(result.waiting).toBe(true);
    expect(result.final).toBe(false);
  });

  it("tolera campos opcionais ausentes sem inventar números", () => {
    const result = normalizeResult({ ele: "6258", carg: [{ cd: "1" }] });
    expect(result.candidates).toEqual([]);
    expect(result.sections.counted).toBe(0);
    expect(result.votes.valid).toBe(0);
    expect(result.updatedAt).toBeNull();
  });
});

describe("normalizeMunicipalities", () => {
  it("lê os códigos TSE e IBGE da lista real", () => {
    const municipalities = normalizeMunicipalities(municipalitiesFixture);
    expect(municipalities.length).toBeGreaterThan(5000);
    expect(municipalities.find((item) => item.name === "SÃO PAULO")).toMatchObject({ uf: "sp", code: "71072", ibgeCode: "3550308" });
  });
});

