import { Crown, Minus, Radio, Trophy } from "lucide-react";
import { AnimatedNumber } from "./animated-number";
import { formatInteger, formatPercent } from "../lib/format";
import { photoUrl } from "../lib/constants";
import type { ElectionIdentity, NormalizedCandidate, NormalizedResult } from "../types/tse";

interface ScoreboardProps {
  result: NormalizedResult;
  identity: ElectionIdentity;
  scopeName: string;
}

function CandidateCard({ candidate, index, identity, hasVotes }: { candidate: NormalizedCandidate; index: number; identity: ElectionIdentity; hasVotes: boolean }) {
  const leader = index === 0 && hasVotes;
  return (
    <article className={`candidate-card tone-${index + 1} ${leader ? "is-leader" : ""}`}>
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="candidate-photo-wrap">
          <img
            className="candidate-photo"
            src={photoUrl(identity.cycle, identity.election, candidate.sequence)}
            alt={`Foto de ${candidate.name}`}
            onError={(event) => { event.currentTarget.style.visibility = "hidden"; }}
          />
          <span aria-hidden="true">{candidate.name.slice(0, 1)}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2">
            <span className="number-badge">{candidate.number}</span>
            <span className="text-xs font-semibold tracking-wide text-slate-400">{candidate.party}</span>
            {leader && <span className="leader-pill"><Crown size={12} /> lidera</span>}
          </div>
          <h3 className="truncate text-lg font-bold uppercase tracking-tight text-white sm:text-2xl">{candidate.name}</h3>
        </div>
      </div>
      <div className="mt-6">
        <AnimatedNumber value={candidate.percentage} format={(value) => formatPercent(value)} className="candidate-percentage" />
        <div className="mt-1 text-sm text-slate-400">
          <AnimatedNumber value={candidate.votes} format={formatInteger} /> <span>votos</span>
        </div>
      </div>
    </article>
  );
}

export function Scoreboard({ result, identity, scopeName }: ScoreboardProps) {
  const candidates = result.candidates.slice(0, 2);
  const hasVotes = result.votes.valid > 0 && candidates.some((candidate) => candidate.votes > 0);
  const first = candidates[0];
  const second = candidates[1];
  const difference = first && second ? Math.abs(first.votes - second.votes) : 0;
  const points = first && second ? Math.abs(first.percentage - second.percentage) : 0;
  const totalShare = first && second ? first.percentage + second.percentage : 100;
  const firstWidth = totalShare > 0 && first ? first.percentage / totalShare * 100 : 50;

  return (
    <section className="scoreboard panel overflow-hidden" aria-labelledby="scoreboard-title">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/7 px-4 py-3 sm:px-6">
        <div>
          <p className="eyebrow">Placar presidencial · {scopeName}</p>
          <h2 id="scoreboard-title" className="mt-1 text-base font-semibold text-white">{identity.round}º turno</h2>
        </div>
        <span className={result.final ? "status-pill success" : "status-pill"}>
          {result.final ? <Trophy size={14} /> : <Radio size={14} />}
          {result.final ? "Totalização encerrada" : result.waiting ? "Aguardando TSE" : "Resultado parcial"}
        </span>
      </div>

      {result.waiting && (
        <div className="waiting-banner" role="status">
          <Radio size={18} />
          <div><strong>Aguardando divulgação do TSE</strong><span>Os dados do 2º turno começam a ser publicados a partir das 17h de Brasília.</span></div>
        </div>
      )}

      {candidates.length >= 2 ? (
        <div aria-live="polite">
          <div className="grid md:grid-cols-2">
            <CandidateCard candidate={candidates[0]} index={0} identity={identity} hasVotes={hasVotes} />
            <CandidateCard candidate={candidates[1]} index={1} identity={identity} hasVotes={hasVotes} />
          </div>
          <div className="px-4 pb-5 sm:px-6 sm:pb-6">
            <div className="race-bar" aria-label={`Distribuição: ${formatPercent(firstWidth)} e ${formatPercent(100 - firstWidth)}`}>
              <span className="race-one" style={{ width: `${firstWidth}%` }} />
              <span className="race-two" style={{ width: `${100 - firstWidth}%` }} />
              <i style={{ left: `${firstWidth}%` }} />
            </div>
            <div className="mt-3 flex items-center justify-center gap-2 text-center text-xs text-slate-400 sm:text-sm">
              <Minus size={16} />
              {hasVotes ? <span>Diferença de <strong className="text-slate-200">{formatInteger(difference)} votos</strong> · {formatPercent(points)} p.p.</span> : <span>A disputa ainda não recebeu votos totalizados.</span>}
            </div>
          </div>
        </div>
      ) : (
        <div className="p-8 text-center text-slate-400">Candidaturas ainda não disponíveis no arquivo do TSE.</div>
      )}
    </section>
  );
}

