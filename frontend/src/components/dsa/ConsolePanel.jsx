import { AlertOctagon, AlertTriangle, Ban, CheckCircle2, Info, Play, Terminal, Timer, Trash2 } from "lucide-react";
import Spinner from "../Spinner";

const LEVEL = {
  log: { cls: "text-slate-100", icon: null },
  info: { cls: "text-sky-300", icon: Info },
  warn: { cls: "bg-amber-400/10 text-amber-200", icon: AlertTriangle },
  error: { cls: "bg-rose-500/10 text-rose-300", icon: AlertOctagon },
};

/**
 * Output console under the editor. `run`: null | { logs, hasResult, result, error, timedOut, durationMs }.
 * `runDisabledReason` explains why Run is disabled (non-JS languages).
 */
export default function ConsolePanel({ run, running, onRun, onClear, runDisabledReason = "", className = "" }) {
  const logs = run?.logs || [];
  return (
    <section className={`flex min-h-0 flex-col overflow-hidden rounded-xl border border-navy-700 bg-navy-950 ${className}`} aria-labelledby="console-heading">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3 py-2">
        <h2 id="console-heading" className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-slate-300">
          <Terminal aria-hidden="true" size={14} /> Console
        </h2>
        <div className="flex items-center gap-1.5">
          {run && !running && (
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] tabular-nums text-slate-400">
              <Timer aria-hidden="true" size={12} /> {Math.max(0, Math.round(run.durationMs || 0))} ms
            </span>
          )}
          <button
            type="button"
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 disabled:opacity-40"
            onClick={onClear}
            disabled={!run || running}
          >
            <Trash2 aria-hidden="true" size={12} /> Clear
          </button>
          <span title={runDisabledReason || undefined}>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-md bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
              onClick={onRun}
              disabled={!!runDisabledReason || running}
              aria-label="Run code (console)"
            >
              <Play aria-hidden="true" size={12} /> Run
            </button>
          </span>
        </div>
      </div>
      <div className="scrollbar-dark min-h-[120px] flex-1 overflow-auto px-3 py-2.5 font-mono text-[12.5px] leading-5" role="log" aria-live="polite" aria-label="Program output">
        {running ? (
          <p className="flex items-center gap-2 text-slate-400">
            <Spinner size={13} label="Running" className="[&_svg]:text-slate-300" /> Running…
          </p>
        ) : !run ? (
          <p className="text-slate-500">{runDisabledReason ? runDisabledReason : "Press Run to execute your JavaScript. console.log output and the return value appear here."}</p>
        ) : (
          <>
            {logs.length === 0 && !run.error && !run.hasResult && <p className="text-slate-500">No output. Use console.log() to print values.</p>}
            <ul className="space-y-0.5">
              {logs.map((l, i) => {
                const lv = LEVEL[l.level] || LEVEL.log;
                const Icon = lv.icon;
                return (
                  <li key={i} className={`flex items-start gap-1.5 whitespace-pre-wrap break-words rounded px-1 ${lv.cls}`}>
                    {Icon ? <Icon aria-hidden="true" size={12} className="mt-1 shrink-0" /> : <span aria-hidden="true" className="select-none text-slate-600">›</span>}
                    <span className="min-w-0">
                      {l.level !== "log" && <span className="sr-only">{l.level}: </span>}
                      {l.text}
                    </span>
                  </li>
                );
              })}
            </ul>
            {run.hasResult && !run.error && (
              <p className="mt-1.5 whitespace-pre-wrap break-words text-emerald-300">
                <span className="text-slate-500">← returned </span>
                {run.result}
              </p>
            )}
            {run.timedOut ? (
              <p className="mt-1.5 flex items-center gap-1.5 rounded bg-amber-400/10 px-1.5 py-1 font-sans text-xs font-semibold text-amber-200" role="alert">
                <Ban aria-hidden="true" size={13} /> Time limit exceeded — execution stopped after 3 seconds. Check for infinite loops.
              </p>
            ) : run.error ? (
              <p className="mt-1.5 whitespace-pre-wrap break-words rounded bg-rose-500/10 px-1.5 py-1 text-rose-300" role="alert">
                Uncaught {run.error.name}: {run.error.message}
                {run.error.line ? <span className="text-rose-400/80"> (line {run.error.line}{run.error.column ? `:${run.error.column}` : ""})</span> : null}
              </p>
            ) : (
              <p className="mt-1.5 flex items-center gap-1.5 font-sans text-[11px] text-slate-500">
                <CheckCircle2 aria-hidden="true" size={12} className="text-emerald-400" /> Finished
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
