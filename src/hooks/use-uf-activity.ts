import { useEffect, useRef, useState } from "react";
import type { ResultEnvelope } from "./use-election-data";

export interface UfActivity {
  uf: string;
  deltaSections: number;
  countedSections: number;
  percentage: number;
  detectedAt: number;
  tseUpdatedAt: string | null;
}

interface UfSnapshot {
  uf: string;
  data?: ResultEnvelope;
}

export function useUfActivity(rows: UfSnapshot[]) {
  const previous = useRef(new Map<string, number>());
  const [activities, setActivities] = useState<UfActivity[]>([]);

  useEffect(() => {
    const changes: UfActivity[] = [];
    const detectedAt = Date.now();

    for (const row of rows) {
      const counted = row.data?.result.sections.counted;
      if (counted === undefined) continue;
      const prior = previous.current.get(row.uf);
      previous.current.set(row.uf, counted);
      if (prior === undefined || counted <= prior) continue;
      changes.push({
        uf: row.uf,
        deltaSections: counted - prior,
        countedSections: counted,
        percentage: row.data?.result.sections.percentage ?? 0,
        detectedAt,
        tseUpdatedAt: row.data?.result.updatedAt ?? null,
      });
    }

    if (!changes.length) return;
    setActivities((current) => {
      const changedUfs = new Set(changes.map((activity) => activity.uf));
      return [...changes.sort((a, b) => b.deltaSections - a.deltaSections), ...current.filter((activity) => !changedUfs.has(activity.uf))].slice(0, 8);
    });
  }, [rows]);

  return activities;
}

