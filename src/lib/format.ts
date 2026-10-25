export const integerFormatter = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
export const compactFormatter = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });

export function formatInteger(value: number) {
  return integerFormatter.format(Math.round(value));
}

export function formatPercent(value: number, digits = 2) {
  return `${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)}%`;
}

export function formatTime(value: string | number | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "America/Sao_Paulo" }).format(date);
}

export function staleLabel(timestamp: number) {
  const minutes = Math.max(1, Math.floor((Date.now() - timestamp) / 60_000));
  return `dados desatualizados há ${minutes} min`;
}

