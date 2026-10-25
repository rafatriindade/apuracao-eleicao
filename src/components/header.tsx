import { BellRing, BellOff, CircleDot, FlaskConical, ShieldCheck } from "lucide-react";

interface HeaderProps {
  sound: boolean;
  onToggleSound: () => void;
  replay: boolean;
  round?: "1" | "2";
}

export function Header({ sound, onToggleSound, replay, round = "2" }: HeaderProps) {
  return (
    <header className="site-header">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="brand-mark"><CircleDot size={22} /></div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-black tracking-[0.16em] text-white sm:text-base">RADAR ELEITORAL</h1>
              {replay ? <span className="demo-pill"><FlaskConical size={11} /> DEMO</span> : <span className="live-pill"><i /> AO VIVO</span>}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Presidencial 2026 · {round}º turno · {round === "2" ? "25 de outubro" : "4 de outubro"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 text-xs text-slate-500 md:flex"><ShieldCheck size={14} /> fonte oficial TSE</span>
          <button className={`icon-button ${sound ? "active" : ""}`} type="button" onClick={onToggleSound} aria-pressed={sound} aria-label={`${sound ? "Desativar" : "Ativar"} alertas sonoros`}>
            {sound ? <BellRing size={17} /> : <BellOff size={17} />}
          </button>
        </div>
      </div>
    </header>
  );
}

