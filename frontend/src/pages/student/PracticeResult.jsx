import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, Check, CheckCircle2, Clock, Lightbulb, MinusCircle, RotateCcw, X, XCircle } from "lucide-react";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import ScoreRing from "../../components/ScoreRing";
import { PageLoader } from "../../components/Spinner";
import Tabs from "../../components/Tabs";
import useApi from "../../hooks/useApi";
import { getAttempt } from "../../services/practiceService";
import { formatDuration } from "../../utils/dates";
import { formatDateTime, practiceCategoryLabel } from "../../utils/format";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

const verdict = (p) =>
  p >= 80 ? "Excellent work" : p >= 60 ? "Good attempt" : p >= 40 ? "Keep practising" : "A good place to start";

function ReviewCard({ item, index }) {
  const skipped = item.selectedIndex === null || item.selectedIndex === undefined;
  const correct = !skipped && (item.correct ?? item.selectedIndex === item.answerIndex);
  const status = skipped ? "Skipped" : correct ? "Correct" : "Incorrect";
  const statusCls = skipped ? "bg-slate-100 text-slate-700 ring-slate-200" : correct ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-rose-50 text-rose-700 ring-rose-200";
  const StatusIcon = skipped ? MinusCircle : correct ? CheckCircle2 : XCircle;
  return (
    <article className="card p-5 sm:p-6" aria-labelledby={`rq-${index}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-subtle">Question {index + 1}</p>
        <span className={`badge ring-1 ring-inset ${statusCls}`}>
          <StatusIcon aria-hidden="true" size={12} /> {status}
        </span>
      </div>
      <h3 id={`rq-${index}`} className="whitespace-pre-line text-[15px] font-medium leading-7 text-ink">
        {item.question}
      </h3>
      <ul className="mt-4 space-y-2">
        {(item.options || []).map((opt, i) => {
          const isAnswer = i === item.answerIndex;
          const isChosen = i === item.selectedIndex;
          let cls = "border-line bg-white";
          if (isAnswer) cls = "border-emerald-300 bg-emerald-50/70";
          else if (isChosen) cls = "border-rose-300 bg-rose-50/70";
          return (
            <li key={i} className={`flex items-start gap-3 rounded-xl border px-3.5 py-3 ${cls}`}>
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                  isAnswer ? "bg-emerald-600 text-white" : isChosen ? "bg-rose-600 text-white" : "bg-slate-100 text-ink-muted"
                }`}
              >
                {isAnswer ? <Check size={13} /> : isChosen ? <X size={13} /> : LETTERS[i] || i + 1}
              </span>
              <span className="flex-1 text-sm leading-6 text-ink">{opt}</span>
              <span className="flex shrink-0 flex-wrap justify-end gap-1">
                {isChosen && <span className={`badge ${isAnswer ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>Your answer</span>}
                {isAnswer && <span className="badge bg-emerald-100 text-emerald-800">Correct answer</span>}
              </span>
            </li>
          );
        })}
      </ul>
      {item.explanation && (
        <div className="mt-4 flex gap-2.5 rounded-xl bg-primary-50/60 px-4 py-3 text-sm leading-6 text-ink-muted ring-1 ring-inset ring-primary-100">
          <Lightbulb aria-hidden="true" size={16} className="mt-1 shrink-0 text-primary" />
          <p>
            <span className="font-semibold text-ink">Explanation: </span>
            {item.explanation}
          </p>
        </div>
      )}
    </article>
  );
}

export default function PracticeResult() {
  const { id } = useParams();
  const location = useLocation();
  const fromState = location.state?.attempt;
  const usable = fromState && String(fromState._id) === String(id) && Array.isArray(fromState.review);
  const { data, loading, error, refetch } = useApi(() => getAttempt(id), [id], { skip: usable });
  const [filter, setFilter] = useState("all");

  const attempt = usable ? fromState : data;
  if (!usable && loading && !data) return <PageLoader label="Loading result" cards={4} />;
  if (!usable && error) return <ErrorState title={error.status === 404 ? "Result not found" : undefined} message={error.message} onRetry={refetch} />;
  if (!attempt) return null;

  const review = Array.isArray(attempt.review) ? attempt.review : [];
  const total = Number(attempt.total) || review.length;
  const score = Number(attempt.score) || 0;
  const percent = attempt.percent != null ? Math.round(Number(attempt.percent)) : total ? Math.round((score / total) * 100) : 0;
  const skipped = review.filter((r) => r.selectedIndex === null || r.selectedIndex === undefined).length;
  const correct = review.length ? review.filter((r) => r.selectedIndex != null && (r.correct ?? r.selectedIndex === r.answerIndex)).length : score;
  const wrong = review.length ? review.length - correct - skipped : Math.max(0, total - score);

  const filtered = review
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => {
      const isSkipped = r.selectedIndex === null || r.selectedIndex === undefined;
      const isCorrect = !isSkipped && (r.correct ?? r.selectedIndex === r.answerIndex);
      if (filter === "incorrect") return !isSkipped && !isCorrect;
      if (filter === "skipped") return isSkipped;
      return true;
    });

  const slug = attempt.set?.slug;

  return (
    <div className="space-y-6">
      <Link to="/student/practice" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-subtle hover:text-ink">
        <ArrowLeft aria-hidden="true" size={15} /> Back to practice
      </Link>

      <section className="card overflow-hidden" aria-labelledby="result-heading">
        <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
          <ScoreRing value={percent} size={128} stroke={11} label="Score" sublabel="score" />
          <div className="min-w-0 flex-1">
            <p className="eyebrow">{practiceCategoryLabel(attempt.set?.category)} · Result</p>
            <h1 id="result-heading" className="mt-1.5 text-2xl font-semibold tracking-heading text-ink sm:text-[28px]">
              {attempt.set?.title || "Practice test"}
            </h1>
            <p className="mt-1 text-[15px] text-ink-subtle">
              {verdict(percent)} — you scored{" "}
              <span className="font-semibold tabular-nums text-ink">
                {score}/{total}
              </span>
              {attempt.createdAt && <> on {formatDateTime(attempt.createdAt)}</>}.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {slug && (
                <Link to={`/student/practice/${slug}`} className="btn-primary">
                  <RotateCcw aria-hidden="true" size={15} /> Retake test
                </Link>
              )}
              <Link to="/student/practice" className="btn-secondary">
                Back to practice
              </Link>
            </div>
          </div>
        </div>
        <dl className="grid grid-cols-2 divide-x divide-y divide-line border-t border-line sm:grid-cols-4 sm:divide-y-0">
          {[
            { label: "Correct", value: correct, icon: CheckCircle2, cls: "text-emerald-600" },
            { label: "Wrong", value: wrong, icon: XCircle, cls: "text-rose-600" },
            { label: "Skipped", value: skipped, icon: MinusCircle, cls: "text-slate-500" },
            { label: "Time taken", value: formatDuration(attempt.timeTakenSec), icon: Clock, cls: "text-primary" },
          ].map(({ label, value, icon: Icon, cls }) => (
            <div key={label} className="px-5 py-4 sm:px-6">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-subtle">
                <Icon aria-hidden="true" size={14} className={cls} /> {label}
              </dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="review-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="review-heading" className="text-lg font-semibold tracking-heading text-ink">
            Answer review
          </h2>
          {review.length > 0 && (
            <Tabs
              variant="segmented"
              label="Filter questions"
              value={filter}
              onChange={setFilter}
              tabs={[
                { value: "all", label: "All", count: review.length },
                { value: "incorrect", label: "Incorrect", count: wrong },
                { value: "skipped", label: "Skipped", count: skipped },
              ]}
            />
          )}
        </div>
        {review.length === 0 ? (
          <EmptyState title="No answer review available" description="Detailed answers aren't available for this attempt." />
        ) : filtered.length === 0 ? (
          <EmptyState compact icon={CheckCircle2} title={filter === "skipped" ? "No skipped questions" : "No incorrect answers"} description="Nice — nothing to review in this filter." />
        ) : (
          filtered.map(({ r, i }) => <ReviewCard key={r.questionId || i} item={r} index={i} />)
        )}
      </section>
    </div>
  );
}
