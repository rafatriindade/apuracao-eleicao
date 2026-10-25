import { useMemo, useState } from "react";
import { Activity, ArrowDownUp, ChevronRight, Clock3, MapPinned } from "lucide-react";
import type { ResultEnvelope } from "../hooks/use-election-data";
import type { UfActivity } from "../hooks/use-uf-activity";
import { formatPercent } from "../lib/format";
import { UF_NAMES } from "../lib/constants";
import type { NormalizedCandidate } from "../types/tse";

interface UfRow {
  uf: string;
  data?: ResultEnvelope;
  loading: boolean;
  error: unknown;
}

interface StatesOverviewProps {
  rows: UfRow[];
  nationalCandidates: NormalizedCandidate[];
  activities: UfActivity[];
  onSelectUf: (uf: string) => void;
}

type SortKey = "uf" | "leader" | "first" | "second" | "counted";

function candidatePercentage(row: UfRow, number?: string) {
  return row.data?.result.candidates.find((candidate) => candidate.number === number)?.percentage ?? 0;
}

export function StatesOverview({ rows, nationalCandidates, activities, onSelectUf }: StatesOverviewProps) {
  const [sort, setSort] = useState<{ key: SortKey; direction: 1 | -1 }>({ key: "counted", direction: -1 });
  const firstNumber = nationalCandidates[0]?.number;
  const secondNumber = nationalCandidates[1]?.number;
  const sorted = useMemo(() => [...rows].sort((left, right) => {
    const values = (row: UfRow): string | number => {
      const result = row.data?.result;
      if (sort.key === "uf") return UF_NAMES[row.uf];
      if (sort.key === "leader") return result?.candidates[0]?.name ?? "";
      if (sort.key === "first") return candidatePercentage(row, firstNumber);
      if (sort.key === "second") return candidatePercentage(row, secondNumber);
      return result?.sections.percentage ?? -1;
    };
    return String(values(left)).localeCompare(String(values(right)), "pt-BR", { numeric: true }) * sort.direction;
  }), [rows, sort, firstNumber, secondNumber]);

  const changeSort = (key: SortKey) => setSort((current) => ({
    key,
    direction: current.key === key ? (current.direction * -1) as 1 | -1 : key === "uf" ? 1 : -1,
  }));

  return (
    <section className="panel overflow-hidden" aria-labelledby="states-title">
      <div className="flex items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <div>
          <p className="eyebrow">Panorama federativo</p>
          <h2 id="states-title" className="mt-1 text-xl font-semibold text-white">Disputa nos estados</h2>
        </div>
        <MapPinned className="text-cyan-300" size={22} />
      </div>

      <div className="uf-activity-wrap px-4 pb-5 sm:px-6">
        <div className="uf-activity-heading">
          <div>
            <span><Activity size={14} /> Origem das últimas totalizações</span>
            <small>Detectado pela entrada de novas seções entre consultas</small>
          </div>
          <em>nesta sessão</em>
        </div>
        {activities.length ? (
          <div className="uf-activity-list" aria-live="polite">
            {activities.slice(0, 5).map((activity, index) => (
              <button key={`${activity.uf}-${activity.detectedAt}`} type="button" className={index === 0 ? "latest" : ""} onClick={() => onSelectUf(activity.uf)}>
                <span className="activity-state"><i />{activity.uf.toUpperCase()}</span>
                <strong>+{activity.deltaSections.toLocaleString("pt-BR")} seções</strong>
                <small>{formatPercent(activity.percentage, 1)} totalizado</small>
                <time dateTime={new Date(activity.detectedAt).toISOString()}><Clock3 size={11} /> {new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(activity.detectedAt)}</time>
              </button>
            ))}
          </div>
        ) : (
          <div className="uf-activity-empty"><Clock3 size={15} /> Nenhuma nova seção estadual detectada desde que este painel foi aberto.</div>
        )}
        <p className="uf-activity-note">O TSE publica retratos acumulados por UF; o painel identifica a origem comparando o total de seções de uma leitura com a anterior.</p>
      </div>

      <div className="uf-grid px-4 pb-5 sm:px-6">
        {rows.map((row) => {
          const result = row.data?.result;
          const leader = result?.candidates[0];
          const tone = leader?.number === firstNumber ? "tone-one" : leader ? "tone-two" : "tone-empty";
          const activity = activities.find((item) => item.uf === row.uf);
          return (
            <button key={row.uf} type="button" className={`uf-tile ${tone} ${activity ? "has-activity" : ""}`} onClick={() => onSelectUf(row.uf)}>
              <span>{row.uf.toUpperCase()}</span>
              {row.loading ? <i className="skeleton-line" /> : <small>{activity ? `+${activity.deltaSections.toLocaleString("pt-BR")}` : result?.waiting ? "aguardando" : formatPercent(result?.sections.percentage ?? 0, 1)}</small>}
              <strong>{activity ? "apurando agora" : leader && !result?.waiting ? leader.name.split(" ")[0] : "—"}</strong>
            </button>
          );
        })}
      </div>

      <div className="overflow-x-auto border-t border-white/7">
        <table className="states-table">
          <thead><tr>
            <Sortable label="UF" onClick={() => changeSort("uf")} />
            <Sortable label="Líder" onClick={() => changeSort("leader")} />
            <Sortable label={nationalCandidates[0]?.name ?? "Candidato 1"} onClick={() => changeSort("first")} />
            <Sortable label={nationalCandidates[1]?.name ?? "Candidato 2"} onClick={() => changeSort("second")} />
            <Sortable label="Totalizado" onClick={() => changeSort("counted")} />
            <th aria-label="Abrir estado" />
          </tr></thead>
          <tbody>
            {sorted.map((row) => {
              const result = row.data?.result;
              const leader = result?.candidates[0];
              return <tr key={row.uf} onClick={() => onSelectUf(row.uf)}>
                <td><strong>{row.uf.toUpperCase()}</strong><span>{UF_NAMES[row.uf]}</span></td>
                <td>{result?.waiting ? <em>Aguardando</em> : leader?.name ?? "—"}</td>
                <td>{result ? formatPercent(candidatePercentage(row, firstNumber)) : "—"}</td>
                <td>{result ? formatPercent(candidatePercentage(row, secondNumber)) : "—"}</td>
                <td>{result ? formatPercent(result.sections.percentage, 1) : row.loading ? "Carregando…" : "—"}</td>
                <td><ChevronRight size={16} /></td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Sortable({ label, onClick }: { label: string; onClick: () => void }) {
  return <th><button type="button" onClick={onClick}>{label}<ArrowDownUp size={12} /></button></th>;
}

