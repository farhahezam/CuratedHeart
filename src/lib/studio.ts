import type { Detail } from "./matching/score";
import type { Person } from "./imports/normalize";
export type Run = {
  id: string;
  stats?: {
    ageBlocked?: number;
    mandatory: number;
    below: number;
    priority: number;
    excellent: number;
    strong: number;
    fallback: number;
  };
  started: string;
  finished: string | null;
  status: string;
  eligible: number;
  excluded: number;
  generated: number;
  unmatched: number;
  combinations: number;
  mode: string;
};
export type Pair = {
  run?: string;
  locked?: boolean;
  delivery?: { person: string; permission: string; delivery: string }[];
  id: string;
  a: string;
  b: string;
  notes: string;
  status: string;
  detail: Detail & {
    category?: string;
    fallback?: boolean;
    selection?: string;
  };
};
export type Snapshot = {
  id: string;
  name: string;
  revision: number;
  days: number | null;
  status: string;
  people: Person[];
  layouts?: import("./imports/headers").Layout[];
  pairs: Pair[];
  last?: unknown;
  runs?: Run[];
  presets: Record<string, unknown>;
  batches: { date: string; counts: Record<string, number> }[];
};
export type Save = (op: string, input: unknown) => void;
export const active = (p: Pair) =>
  ["suggested", "locked", "approved"].includes(p.status);
