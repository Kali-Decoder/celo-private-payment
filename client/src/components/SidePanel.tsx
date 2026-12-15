"use client";

import type {IndexerHealth, ServiceHealth} from "@/lib/indexer";
import {BACKEND_URL, INDEXER_URL} from "@/lib/config";

export type FlowStep = {
  id: string;
  label: string;
  hint: string;
  status: "done" | "active" | "todo";
};

type Props = {
  steps: FlowStep[];
  indexer: IndexerHealth;
  backend: ServiceHealth;
  onRefresh: () => void;
};

export function SidePanel({steps, indexer, backend, onRefresh}: Props) {
  return (
    <aside className="side">
      <section className="panel side-panel">
        <h2>Services</h2>
        <div className="blocks blocks-stack">
          <div className={`block svc-block ${indexer.ok ? "svc-up" : "svc-down"}`}>
            <div className="svc-top">
              <span className={`dot ${indexer.ok ? "dot-ok" : "dot-err"}`} />
              <span className="block-label">Indexer</span>
              <span className={`chip ${indexer.ok ? "good" : "bad"}`}>
                {indexer.ok ? "UP" : "DOWN"}
              </span>
            </div>
            <span className="block-value mono" style={{fontSize: "1rem"}}>
              {indexer.ok ? indexer.detail || "healthy" : indexer.error || "offline"}
            </span>
            <span className="block-sub mono">{INDEXER_URL}</span>
          </div>
          <div className={`block svc-block ${backend.ok ? "svc-up" : "svc-down"}`}>
            <div className="svc-top">
              <span className={`dot ${backend.ok ? "dot-ok" : "dot-err"}`} />
              <span className="block-label">Backend</span>
              <span className={`chip ${backend.ok ? "good" : "bad"}`}>
                {backend.ok ? "UP" : "DOWN"}
              </span>
            </div>
            <span className="block-value mono" style={{fontSize: "1rem"}}>
              {backend.ok ? backend.detail || "healthy" : backend.error || "offline"}
            </span>
            <span className="block-sub mono">{BACKEND_URL}</span>
          </div>
        </div>
        <button type="button" className="btn ghost btn-block" onClick={onRefresh}>
          Refresh status
        </button>
      </section>

      <section className="panel side-panel">
        <h2>Flow</h2>
        <ol className="steps">
          {steps.map((s, i) => (
            <li key={s.id} className={`step step-${s.status}`}>
              <span className="step-num">{i + 1}</span>
              <div>
                <div className="step-label">{s.label}</div>
                <div className="step-hint">{s.hint}</div>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </aside>
  );
}
