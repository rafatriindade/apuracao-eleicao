import { Activity, TrendingUp } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { HistoryPoint } from "../hooks/use-history";
import type { NormalizedCandidate } from "../types/tse";
import { formatInteger } from "../lib/format";

export function HistoryChart({ history, candidates }: { history: HistoryPoint[]; candidates: NormalizedCandidate[] }) {
  return (
    <section className="panel p-4 sm:p-6" aria-labelledby="history-title">
      <div className="mb-6 flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Nesta sessão</p>
          <h2 id="history-title" className="mt-1 text-xl font-semibold text-white">Evolução da disputa</h2>
          <p className="mt-1 text-sm text-slate-400">Cada ponto representa uma leitura diferente recebida do TSE.</p>
        </div>
        <Activity className="text-cyan-300" size={22} />
      </div>
      {history.length < 2 ? (
        <div className="empty-chart">
          <TrendingUp size={25} />
          <strong>Aguardando novas leituras</strong>
          <span>O gráfico será desenhado quando os dados mudarem.</span>
        </div>
      ) : (
        <div className="h-72 w-full" aria-label="Gráfico de evolução dos percentuais">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={history} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="#223044" strokeDasharray="3 6" vertical={false} />
              <XAxis dataKey="label" stroke="#7890aa" fontSize={11} tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis domain={[45, 55]} stroke="#7890aa" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}%`} />
              <Tooltip
                contentStyle={{ background: "#0e1a2b", border: "1px solid #26374f", borderRadius: 12, color: "#e7edf6" }}
                formatter={(value, name) => [`${Number(value).toFixed(2).replace(".", ",")}%`, String(name)]}
                labelFormatter={(label) => `Leitura às ${label}`}
              />
              <Line name={candidates[0]?.name ?? "Candidato 1"} type="monotone" dataKey="first" stroke="#27d6cf" strokeWidth={3} dot={{ r: 3, fill: "#27d6cf" }} isAnimationActive />
              <Line name={candidates[1]?.name ?? "Candidato 2"} type="monotone" dataKey="second" stroke="#ffb84d" strokeWidth={3} dot={{ r: 3, fill: "#ffb84d" }} isAnimationActive />
            </LineChart>
          </ResponsiveContainer>
          <p className="mt-3 text-center text-xs text-slate-500">Última diferença: {formatInteger(Math.abs(history.at(-1)?.difference ?? 0))} votos</p>
        </div>
      )}
    </section>
  );
}

