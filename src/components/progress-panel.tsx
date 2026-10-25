import { CheckCircle2, CircleSlash2, Users, Vote } from "lucide-react";
import { AnimatedNumber } from "./animated-number";
import { formatInteger, formatPercent } from "../lib/format";
import type { NormalizedResult } from "../types/tse";

export function ProgressPanel({ result }: { result: NormalizedResult }) {
  const metrics = [
    { label: "Comparecimento", value: result.turnout, percentage: result.turnoutPercentage, icon: Users },
    { label: "Abstenção", value: result.abstention, percentage: result.abstentionPercentage, icon: CircleSlash2 },
    { label: "Brancos", value: result.votes.blank, icon: Vote },
    { label: "Nulos", value: result.votes.null, icon: Vote },
  ];
  return (
    <section className="panel p-4 sm:p-6" aria-labelledby="progress-title">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Totalização</p>
          <h2 id="progress-title" className="mt-1 text-xl font-semibold text-white">Progresso da apuração</h2>
        </div>
        <AnimatedNumber value={result.sections.percentage} format={(value) => formatPercent(value)} className="text-2xl font-bold text-white sm:text-3xl" />
      </div>
      <div className="progress-track"><span style={{ width: `${Math.min(result.sections.percentage, 100)}%` }} /></div>
      <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
        <CheckCircle2 size={14} className="text-cyan-300" />
        <AnimatedNumber value={result.sections.counted} format={formatInteger} /> de {formatInteger(result.sections.total)} seções totalizadas
      </div>
      <div className="mt-6 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {metrics.map(({ label, value, percentage, icon: Icon }) => (
          <article className="metric-card" key={label}>
            <Icon size={17} />
            <span>{label}</span>
            <strong><AnimatedNumber value={value} format={formatInteger} /></strong>
            {percentage !== undefined && <small>{formatPercent(percentage)}</small>}
          </article>
        ))}
      </div>
    </section>
  );
}

