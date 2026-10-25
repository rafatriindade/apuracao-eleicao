import { useMemo, useState } from "react";
import { ChevronDown, LocateFixed, Search, X } from "lucide-react";
import { UF_NAMES } from "../lib/constants";
import type { Municipality } from "../types/tse";

interface ScopeSelectorProps {
  uf?: string;
  municipality?: string;
  municipalities: Municipality[];
  onSelectUf: (uf?: string) => void;
  onSelectMunicipality: (municipality?: Municipality) => void;
}

export function ScopeSelector({ uf, municipality, municipalities, onSelectUf, onSelectMunicipality }: ScopeSelectorProps) {
  const [search, setSearch] = useState("");
  const municipalityData = municipalities.find((item) => item.uf === uf && item.code === municipality);
  const suggestions = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("pt-BR");
    if (!uf || term.length < 2) return [];
    return municipalities
      .filter((item) => item.uf === uf && item.name.toLocaleLowerCase("pt-BR").includes(term))
      .slice(0, 8);
  }, [municipalities, search, uf]);

  return (
    <section className="panel p-4 sm:p-5" aria-label="Selecionar abrangência">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Abrangência</p>
          <h2 className="mt-1 text-lg font-semibold text-white">
            {municipalityData?.name ?? (uf ? UF_NAMES[uf] : "Brasil")}
          </h2>
        </div>
        {(uf || municipality) && (
          <button className="ghost-button" type="button" onClick={() => onSelectUf(undefined)}>
            <X size={15} /> Limpar
          </button>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-[0.85fr_1.6fr]">
        <label className="field-label">
          Estado
          <span className="select-wrap">
            <LocateFixed size={16} />
            <select value={uf ?? ""} onChange={(event) => onSelectUf(event.target.value || undefined)}>
              <option value="">Brasil</option>
              {Object.entries(UF_NAMES).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </select>
            <ChevronDown size={15} />
          </span>
        </label>

        <label className="field-label relative">
          Município {uf ? <span className="text-slate-500">— opcional</span> : null}
          <span className={`search-wrap ${!uf ? "opacity-50" : ""}`}>
            <Search size={16} />
            <input
              value={municipalityData ? municipalityData.name : search}
              disabled={!uf}
              role="combobox"
              aria-expanded={suggestions.length > 0}
              aria-controls="municipality-list"
              placeholder={uf ? "Busque pelo nome" : "Escolha um estado primeiro"}
              onChange={(event) => {
                if (municipalityData) onSelectMunicipality(undefined);
                setSearch(event.target.value);
              }}
            />
          </span>
          {suggestions.length > 0 && (
            <div id="municipality-list" role="listbox" className="suggestions">
              {suggestions.map((item) => (
                <button
                  key={`${item.uf}-${item.code}`}
                  role="option"
                  aria-selected={false}
                  type="button"
                  onClick={() => { onSelectMunicipality(item); setSearch(""); }}
                >
                  <span>{item.name}</span><small>{item.uf.toUpperCase()}</small>
                </button>
              ))}
            </div>
          )}
        </label>
      </div>
    </section>
  );
}

