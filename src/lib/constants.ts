export const TSE_ORIGIN = "https://resultados.tse.jus.br/oficial";
export const CONFIG_PATH = "comum/config/ele-c.json";

const envNumber = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export const POLLING = {
  national: envNumber(import.meta.env.VITE_POLL_NATIONAL_MS, 20_000),
  scope: envNumber(import.meta.env.VITE_POLL_SCOPE_MS, 45_000),
  ufs: envNumber(import.meta.env.VITE_POLL_UFS_MS, 90_000),
};

export const UF_NAMES: Record<string, string> = {
  ac: "Acre", al: "Alagoas", ap: "Amapá", am: "Amazonas", ba: "Bahia", ce: "Ceará",
  df: "Distrito Federal", es: "Espírito Santo", go: "Goiás", ma: "Maranhão", mt: "Mato Grosso",
  ms: "Mato Grosso do Sul", mg: "Minas Gerais", pa: "Pará", pb: "Paraíba", pr: "Paraná",
  pe: "Pernambuco", pi: "Piauí", rj: "Rio de Janeiro", rn: "Rio Grande do Norte",
  rs: "Rio Grande do Sul", ro: "Rondônia", rr: "Roraima", sc: "Santa Catarina",
  sp: "São Paulo", se: "Sergipe", to: "Tocantins", zz: "Exterior",
};

export const UF_CODES = Object.keys(UF_NAMES).filter((uf) => uf !== "zz");

export function resultPath(cycle: string, election: string, uf = "br", municipality?: string) {
  const scope = municipality ? `${uf}${municipality}` : uf;
  return `${cycle}/${election}/dados/${uf}/${scope}-c0001-e${election.padStart(6, "0")}-u.json`;
}

export function municipalitiesPath(cycle: string, election: string) {
  return `${cycle}/${election}/config/mun-e${election.padStart(6, "0")}-cm.json`;
}

export function photoUrl(cycle: string, election: string, sequence: string) {
  return `${TSE_ORIGIN}/${cycle}/${election}/fotos/br/${sequence}.jpeg`;
}

