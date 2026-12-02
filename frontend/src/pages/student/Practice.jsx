import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Award, Clock, History, ListChecks, RotateCcw, Target, Timer, TrendingUp } from "lucide-react";
import { DifficultyBadge } from "../../components/Badges";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import PageHeader from "../../components/PageHeader";
import ProgressBar from "../../components/ProgressBar";
import ScoreRing from "../../components/ScoreRing";
import { scoreTone } from "../../utils/color";
import { CardGridSkeleton, Skeleton } from "../../components/Spinner";
import StatCard from "../../components/StatCard";
import Tabs from "../../components/Tabs";
import useApi from "../../hooks/useApi";
import { getAttempts, getPracticeSummary, getSets } from "../../services/practiceService";
import { relativeTime } from "../../utils/dates";
import { PRACTICE_CATEGORIES, practiceCategoryLabel } from "../../utils/format";

const pct = (v) => (v == null || Number.isNaN(Number(v)) ? null : Math.round(Number(v)));

function SetCard({ set }) {
  const best = pct(set.bestPercent);
  const attempted = (Number(set.attempts) || 0) > 0;
  return (
    <article className="card-interactive flex h-full flex-col gap-4 p-5" aria-labelledby={`set-${set._id}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-subtle">{practiceCategoryLabel(set.category, true)}</p>
          <h3 id={`set-${set._id}`} className="mt-1 font-semibold leading-snug text-ink">
            {set.title}
          </h3>
        </div>
        {best != null ? <ScoreRing value={best} size={52} stroke={5} label={`Best score for ${set.title}`} /> : null}
      </div>
      {set.description && <p className="line-clamp-2 text-sm leading-6 text-ink-subtle">{set.description}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <DifficultyBadge difficulty={set.difficulty} />
        <span className="chip">
          <Clock aria-hidden="true" size={12} /> {set.durationMinutes || 0} min
        </span>
        <span className="chip">
          <ListChecks aria-hidden="true" size={12} /> {set.questionCount || 0} questions
        </span>
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-xs text-ink-subtle">
          {attempted ? (
            <>
              <span className="font-semibold tabular-nums text-ink">{set.attempts}</span> attempt{set.attempts === 1 ? "" : "s"}
              {best != null && (
                <>
                  {" "}· best <span className="font-semibold tabular-nums text-ink">{best}%</span>
                </>
              )}
            </>
          ) : (
            "Not attempted"
          )}
        </p>
        <Link
          to={`/student/practice/${set.slug}`}
          className={attempted ? "btn-secondary btn-sm" : "btn-primary btn-sm"}
          aria-label={`${attempted ? "Retake" : "Start test"}: ${set.title}`}
        >
          {attempted ? <RotateCcw aria-hidden="true" size={13} /> : <Timer aria-hidden="true" size={13} />}
          {attempted ? "Retake" : "Start test"}
        </Link>
      </div>
    </article>
  );
}

function RecentAttempts({ query }) {
  const list = query.data || [];
  return (
    <section className="card p-5 sm:p-6" aria-labelledby="recent-attempts-heading">
      <div className="mb-4 flex items-center gap-2">
        <History aria-hidden="true" size={17} className="text-primary" />
        <h2 id="recent-attempts-heading" className="section-title">
          Recent attempts
        </h2>
      </div>
      {query.error ? (
        <p className="text-sm text-ink-subtle">Recent attempts could not be loaded.</p>
      ) : query.loading && !query.data ? (
        <div className="space-y-3" aria-hidden="true">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <p className="rounded-lg bg-slate-50 px-4 py-6 text-center text-sm text-ink-subtle">Your completed tests will appear here.</p>
      ) : (
        <ul className="-mx-2 divide-y divide-line">
          {list.map((a) => {
            const p = pct(a.percent) ?? 0;
            return (
              <li key={a._id}>
                <Link
                  to={`/student/practice/attempts/${a._id}`}
                  className="flex items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span
                    className="flex h-10 w-12 shrink-0 items-center justify-center rounded-lg text-sm font-semibold tabular-nums"
                    style={{ color: scoreTone(p), backgroundColor: `${scoreTone(p)}14` }}
                  >
                    {p}%
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{a.set?.title || "Practice test"}</span>
                    <span className="block text-xs text-ink-subtle">
                      {a.score ?? 0}/{a.total ?? 0} correct · {relativeTime(a.createdAt)}
                    </span>
                  </span>
                  <ArrowRight aria-hidden="true" size={15} className="shrink-0 text-ink-faint" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function Practice() {
  const [category, setCategory] = useState("");
  const setsQ = useApi(() => getSets(), []);
  const summaryQ = useApi(getPracticeSummary, []);
  const attemptsQ = useApi(() => getAttempts({ limit: 5 }), []);

  const sets = useMemo(() => (Array.isArray(setsQ.data) ? setsQ.data : []), [setsQ.data]);
  const visible = category ? sets.filter((s) => s.category === category) : sets;
  const tabs = [
    { value: "", label: "All", count: sets.length },
    ...PRACTICE_CATEGORIES.map((c) => ({ value: c.value, label: c.short, count: sets.filter((s) => s.category === c.value).length })),
  ];

  const s = summaryQ.data || {};
  const avg = pct(s.avgPercent);
  const best = pct(s.bestPercent);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Prepare"
        title="Aptitude practice"
        description="Timed multiple-choice tests for quantitative aptitude, logical reasoning, verbal ability and technical fundamentals. Review every answer with explanations once you submit."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summaryQ.loading && !summaryQ.data ? (
          [1, 2, 3, 4].map((i) => (
            <div key={i} className="card space-y-3 p-5" aria-hidden="true">
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-7 w-1/3" />
            </div>
          ))
        ) : (
          <>
            <StatCard icon={ListChecks} label="Tests taken" value={s.attempts ?? 0} hint="Across all practice sets" />
            <StatCard
              icon={Target}
              tone="lavender"
              label="Sets attempted"
              value={`${s.setsAttempted ?? 0} / ${s.totalSets ?? sets.length}`}
              hint="Unique sets you've tried"
            >
              <ProgressBar value={s.setsAttempted || 0} max={s.totalSets || sets.length || 1} showValue={false} hideLabel label="Sets attempted" size="sm" color="lavender" />
            </StatCard>
            <StatCard icon={TrendingUp} tone="green" label="Average score" value={avg == null ? "—" : `${avg}%`} hint={avg == null ? "Take a test to see your average" : "Mean of all attempts"} />
            <StatCard icon={Award} tone="amber" label="Best score" value={best == null ? "—" : `${best}%`} hint="Your highest single attempt" />
          </>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          <Tabs label="Practice categories" tabs={tabs} value={category} onChange={setCategory} />
          {setsQ.error ? (
            <ErrorState message={setsQ.error.message} onRetry={setsQ.refetch} />
          ) : setsQ.loading && !setsQ.data ? (
            <CardGridSkeleton count={4} label="Loading practice sets" className="grid gap-4 md:grid-cols-2" />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={ListChecks}
              title={category ? "No tests in this category yet" : "No practice tests yet"}
              description={category ? "Try another category — new sets are added regularly." : "Practice sets will appear here once an admin publishes them."}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visible.map((set) => (
                <SetCard key={set._id} set={set} />
              ))}
            </div>
          )}
        </div>
        <aside className="space-y-4">
          <RecentAttempts query={attemptsQ} />
          <div className="rounded-card border border-lavender-200 bg-lavender-50 p-5 text-sm text-lavender-700">
            <p className="font-semibold">How scoring works</p>
            <p className="mt-1 leading-6">Each correct answer scores one point. Unanswered questions count as incorrect, so attempt every question before time runs out.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
