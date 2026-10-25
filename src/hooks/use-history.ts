import { useEffect, useRef, useState } from "react";
import type { NormalizedResult } from "../types/tse";

export interface HistoryPoint {
  timestamp: number;
  label: string;
  counted: number;
  first: number;
  second: number;
  difference: number;
  leader: string;
}

export function useResultHistory(result: NormalizedResult | undefined, scopeKey: string) {
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const previousHash = useRef<string | undefined>(undefined);

  useEffect(() => {
    setHistory([]);
    previousHash.current = undefined;
  }, [scopeKey]);

  useEffect(() => {
    if (!result || result.waiting || result.candidates.length < 2 || previousHash.current === result.rawHash) return;
    previousHash.current = result.rawHash;
    const [first, second] = result.candidates;
    const timestamp = Date.now();
    setHistory((current) => [
      ...current,
      {
        timestamp,
        label: new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(timestamp),
        counted: result.sections.percentage,
        first: first.percentage,
        second: second.percentage,
        difference: first.votes - second.votes,
        leader: first.name,
      },
    ].slice(-120));
  }, [result]);

  return history;
}

