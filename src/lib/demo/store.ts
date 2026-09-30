import { useEffect, useState } from "react";
import { ALERTS, MAINTENANCE, RECOMMENDATIONS, type AlertState, type RecState } from "./ops";

/** Tiny client-side workflow store so operator actions persist across pages. */

interface WorkflowState {
  alerts: Record<string, AlertState>;
  recs: Record<string, RecState>;
  recNotes: Record<string, string>;
  jobs: Record<string, string>;
  log: { at: string; text: string }[];
}

const KEY = "welltwin.workflow.v1";

function initial(): WorkflowState {
  const state: WorkflowState = { alerts: {}, recs: {}, recNotes: {}, jobs: {}, log: [] };
  ALERTS.forEach((a) => (state.alerts[a.id] = a.state));
  RECOMMENDATIONS.forEach((r) => (state.recs[r.id] = r.state));
  MAINTENANCE.forEach((m) => (state.jobs[m.id] = m.status));
  return state;
}

let state: WorkflowState = initial();
let hydrated = false;
const listeners = new Set<() => void>();

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) state = { ...state, ...(JSON.parse(raw) as WorkflowState) };
  } catch {
    /* ignore corrupt demo state */
  }
}

function commit(next: WorkflowState) {
  state = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
  }
  listeners.forEach((l) => l());
}

export function useWorkflow() {
  const [, force] = useState(0);
  useEffect(() => {
    hydrate();
    const l = () => force((n) => n + 1);
    listeners.add(l);
    l();
    return () => {
      listeners.delete(l);
    };
  }, []);

  return {
    state,
    setAlertState(id: string, s: AlertState) {
      commit({
        ...state,
        alerts: { ...state.alerts, [id]: s },
        log: [{ at: new Date().toISOString(), text: `Alert ${id} set to ${s}` }, ...state.log].slice(0, 40),
      });
    },
    setRecState(id: string, s: RecState, note?: string) {
      commit({
        ...state,
        recs: { ...state.recs, [id]: s },
        recNotes: note ? { ...state.recNotes, [id]: note } : state.recNotes,
        log: [{ at: new Date().toISOString(), text: `Recommendation ${id} ${s}` }, ...state.log].slice(0, 40),
      });
    },
    setJobStatus(id: string, s: string) {
      commit({
        ...state,
        jobs: { ...state.jobs, [id]: s },
        log: [{ at: new Date().toISOString(), text: `Work order ${id} → ${s}` }, ...state.log].slice(0, 40),
      });
    },
    reset() {
      commit(initial());
    },
  };
}
