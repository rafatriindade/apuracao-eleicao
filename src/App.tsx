import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CloudOff, FlaskConical, RefreshCw, Sparkles } from "lucide-react";
import { Header } from "./components/header";
import { ScopeSelector } from "./components/scope-selector";
import { Scoreboard } from "./components/scoreboard";
import { ProgressPanel } from "./components/progress-panel";
import { StatesOverview } from "./components/states-overview";
import { useElectionData, useElectionIdentity } from "./hooks/use-election-data";
import { useInView } from "./hooks/use-in-view";
import { useResultHistory } from "./hooks/use-history";
import { useUfActivity } from "./hooks/use-uf-activity";
import { formatTime, staleLabel } from "./lib/format";
import { UF_NAMES } from "./lib/constants";
import type { Municipality } from "./types/tse";

const HistoryChart = lazy(() => import("./components/history-chart").then((module) => ({ default: module.HistoryChart })));

function readLocation() {
  const params = new URLSearchParams(window.location.search);
  return {
    uf: params.get("uf")?.toLowerCase() || undefined,
    municipality: params.get("mun") || undefined,
    replay: params.get("demo") === "1" || import.meta.env.VITE_REPLAY === "true",
  };
}

function playAlert(frequency: number) {
  try {
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.35);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.36);
    oscillator.addEventListener("ended", () => context.close());
  } catch {
    // Áudio opcional: falhas de permissão não afetam a apuração.
  }
}

export default function App() {
  const initial = useMemo(readLocation, []);
  const [scope, setScope] = useState<{ uf?: string; municipality?: string }>({ uf: initial.uf, municipality: initial.municipality });
  const [sound, setSound] = useState(() => localStorage.getItem("radar-eleitoral:sound") === "on");
  const [replayTick, setReplayTick] = useState(0);
  const [alert, setAlert] = useState<string>();
  const { identity, query: identityQuery } = useElectionIdentity();
  const statesSection = useInView<HTMLElement>("500px");
  const data = useElectionData(identity, scope, { loadUfs: statesSection.visible, replay: initial.replay, replayTick });
  const active = data.active.data;
  const result = active?.result;
  const municipality = data.municipalities.find((item) => item.uf === scope.uf && item.code === scope.municipality);
  const scopeName = municipality?.name ?? (scope.uf ? UF_NAMES[scope.uf] ?? scope.uf.toUpperCase() : "Brasil");
  const history = useResultHistory(result, `${scope.uf ?? "br"}-${scope.municipality ?? ""}`);
  const ufActivities = useUfActivity(data.ufResults);
  const displayedUfActivities = useMemo(() => {
    if (!initial.replay) return ufActivities;
    const demoUfs = ["sp", "mg", "ba", "pr", "pe"];
    return demoUfs.map((uf, index) => ({
      uf,
      deltaSections: 120 + ((replayTick + index * 3) % 9) * 37,
      countedSections: 10_000 + replayTick * 300,
      percentage: Math.min(12 + replayTick * 12.2 - index * 0.7, 99.4),
      detectedAt: Date.now() - index * 12_000,
      tseUpdatedAt: null,
    }));
  }, [initial.replay, replayTick, ufActivities]);
  const previousLeader = useRef<string | undefined>(undefined);
  const confirmed = useRef(false);

  useEffect(() => {
    if (!initial.replay) return;
    const timer = window.setInterval(() => setReplayTick((tick) => tick + 1), 2_000);
    return () => window.clearInterval(timer);
  }, [initial.replay]);

  useEffect(() => {
    if (!result || result.waiting || result.candidates.length < 2) return;
    const leader = result.candidates[0].number;
    if (previousLeader.current && previousLeader.current !== leader) {
      setAlert(`Virada: ${result.candidates[0].name} assumiu a liderança em ${scopeName}.`);
      if (sound) playAlert(740);
    }
    previousLeader.current = leader;
    if (result.mathematicallyConfirmed && !confirmed.current) {
      setAlert(`Resultado matematicamente confirmado pelo TSE: ${result.candidates[0].name}.`);
      if (sound) playAlert(880);
    }
    confirmed.current = result.mathematicallyConfirmed;
  }, [result, scopeName, sound]);

  useEffect(() => {
    if (!alert) return;
    const timer = window.setTimeout(() => setAlert(undefined), 8_000);
    return () => window.clearTimeout(timer);
  }, [alert]);

  function syncLocation(next: { uf?: string; municipality?: string }) {
    setScope(next);
    const params = new URLSearchParams(window.location.search);
    if (next.uf) params.set("uf", next.uf); else params.delete("uf");
    if (next.municipality) params.set("mun", next.municipality); else params.delete("mun");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  }

  function selectUf(uf?: string) {
    syncLocation({ uf, municipality: undefined });
    if (uf) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function selectMunicipality(item?: Municipality) {
    syncLocation(item ? { uf: item.uf, municipality: item.code } : { uf: scope.uf });
  }

  function toggleSound() {
    setSound((enabled) => {
      const next = !enabled;
      localStorage.setItem("radar-eleitoral:sound", next ? "on" : "off");
      if (next) playAlert(620);
      return next;
    });
  }

  const error = identityQuery.error ?? data.active.error;

  return (
    <div className="min-h-screen">
      <Header sound={sound} onToggleSound={toggleSound} replay={initial.replay} round={identity?.round} />
      {initial.replay && (
        <div className="demo-banner"><FlaskConical size={15} /><strong>MODO DEMONSTRAÇÃO</strong><span>Dados simulados a partir da fixture real; não representam a apuração.</span></div>
      )}
      {alert && <div className="turn-alert" role="status" aria-live="polite"><Sparkles size={18} />{alert}</div>}

      <main className="mx-auto grid max-w-7xl gap-4 px-4 py-5 pb-28 sm:gap-5 sm:px-6 sm:py-7 lg:px-8">
        <ScopeSelector
          uf={scope.uf}
          municipality={scope.municipality}
          municipalities={data.municipalities}
          onSelectUf={selectUf}
          onSelectMunicipality={selectMunicipality}
        />

        {error && !result ? (
          <section className="panel error-state">
            <CloudOff size={30} />
            <h2>Não foi possível obter os dados agora</h2>
            <p>{error instanceof Error ? error.message : "Falha temporária na comunicação com o TSE."}</p>
            <button type="button" className="primary-button" onClick={() => data.active.refetch()}><RefreshCw size={15} /> Tentar novamente</button>
          </section>
        ) : !identity || !result ? (
          <section className="panel loading-state" aria-busy="true"><RefreshCw className="animate-spin" size={24} /> Carregando configuração e dados oficiais…</section>
        ) : (
          <>
            {active.stale && <div className="stale-warning"><AlertTriangle size={17} /><strong>{staleLabel(active.fetchedAt)}</strong><span>Exibindo a última leitura válida salva neste navegador.</span></div>}
            <Scoreboard result={result} identity={identity} scopeName={scopeName} />
            <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr] sm:gap-5">
              <ProgressPanel result={result} />
              <Suspense fallback={<div className="panel loading-state">Carregando histórico…</div>}>
                <HistoryChart history={history} candidates={result.candidates.slice(0, 2)} />
              </Suspense>
            </div>
          </>
        )}

        <section ref={statesSection.ref}>
          {identity && (
            <StatesOverview
              rows={data.ufResults}
              nationalCandidates={data.national.data?.result.candidates.slice(0, 2) ?? result?.candidates.slice(0, 2) ?? []}
              activities={displayedUfActivities}
              onSelectUf={selectUf}
            />
          )}
        </section>
      </main>

      <footer className="fixed-footer">
        <div>
          <span>Dados: TSE — Divulgação de Resultados.</span>
          <span className="hidden sm:inline"> Painel independente, sem vínculo oficial.</span>
        </div>
        <div className="footer-update" aria-live="polite">
          <span className={result?.final ? "final" : "partial"}>{result?.final ? "final" : "resultado parcial"}</span>
          <strong>Atualizado {formatTime(result?.updatedAt)}</strong>
        </div>
      </footer>
    </div>
  );
}

