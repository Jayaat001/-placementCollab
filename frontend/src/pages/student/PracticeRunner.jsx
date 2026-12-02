import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Clock, Flag, ListChecks, Send, Timer } from "lucide-react";
import { DifficultyBadge } from "../../components/Badges";
import ErrorState from "../../components/ErrorState";
import Modal from "../../components/Modal";
import { PageLoader } from "../../components/Spinner";
import Spinner from "../../components/Spinner";
import { toast } from "../../components/Toast";
import useApi from "../../hooks/useApi";
import { getSet, submitAttempt } from "../../services/practiceService";
import { formatClock } from "../../utils/dates";
import { practiceCategoryLabel } from "../../utils/format";

const LETTERS = ["A", "B", "C", "D", "E", "F"];

function IntroScreen({ set, onStart }) {
  const count = set.questions?.length || set.questionCount || 0;
  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/student/practice" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-subtle hover:text-ink">
        <ArrowLeft aria-hidden="true" size={15} /> Back to practice
      </Link>
      <div className="card overflow-hidden">
        <div className="border-b border-line bg-gradient-to-b from-primary-50/60 to-white p-6 sm:p-8">
          <p className="eyebrow">{practiceCategoryLabel(set.category)}</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-heading text-ink sm:text-[28px]">{set.title}</h1>
          {set.description && <p className="mt-2 text-[15px] leading-7 text-ink-subtle">{set.description}</p>}
          <div className="mt-5 grid grid-cols-3 gap-3">
            {[
              { icon: Clock, label: "Duration", value: `${set.durationMinutes || 0} min` },
              { icon: ListChecks, label: "Questions", value: count },
              { icon: Timer, label: "Difficulty", value: <DifficultyBadge difficulty={set.difficulty} /> },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-xl border border-line bg-white p-3 sm:p-4">
                <p className="flex items-center gap-1.5 text-xs font-medium text-ink-subtle">
                  <Icon aria-hidden="true" size={13} /> {label}
                </p>
                <div className="mt-1.5 text-base font-semibold tabular-nums text-ink sm:text-lg">{value}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="p-6 sm:p-8">
          <h2 className="section-title">Before you begin</h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-6 text-ink-muted">
            {[
              "Questions are shown one at a time. Move freely between them with Previous/Next or the question palette.",
              "Use “Mark for review” to flag a question you want to revisit before submitting.",
              "Unanswered questions count as incorrect, and there is no negative marking.",
              "The timer starts when you press Start, and the test auto-submits when time runs out.",
            ].map((t) => (
              <li key={t} className="flex gap-2.5">
                <CheckCircle2 aria-hidden="true" size={16} className="mt-1 shrink-0 text-emerald-600" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="btn-primary btn-lg" onClick={onStart} disabled={count === 0}>
              <Timer aria-hidden="true" size={17} /> Start test
            </button>
            <Link to="/student/practice" className="btn-secondary btn-lg">
              Cancel
            </Link>
          </div>
          {count === 0 && <p className="mt-3 text-sm text-ink-subtle">This set has no questions yet.</p>}
        </div>
      </div>
    </div>
  );
}

export default function PracticeRunner() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { data: set, loading, error, refetch } = useApi(() => getSet(slug), [slug]);
  const [started, setStarted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState({});
  const [remaining, setRemaining] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const startedAt = useRef(0);
  const submittingRef = useRef(false);

  const questions = useMemo(() => (Array.isArray(set?.questions) ? set.questions : []), [set]);
  const minutes = Number(set?.durationMinutes) || 0;
  const durationSec = minutes > 0 ? Math.round(minutes * 60) : 600;

  const submit = useCallback(
    async (auto = false) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      const timeTakenSec = Math.min(durationSec, Math.max(0, Math.round((Date.now() - startedAt.current) / 1000)));
      try {
        const attempt = await submitAttempt(slug, {
          answers: questions.map((q) => ({ questionId: q._id, selectedIndex: answers[q._id] ?? null })),
          timeTakenSec,
        });
        if (auto) toast("Time's up — your test was submitted automatically");
        else toast.success("Test submitted");
        setConfirmOpen(false);
        navigate(`/student/practice/attempts/${attempt?._id}`, { state: { attempt } });
      } catch (err) {
        toast.error(err?.message || "Could not submit your test. Please try again.");
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [answers, questions, slug, durationSec, navigate]
  );

  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  });

  // Countdown
  useEffect(() => {
    if (!started) return undefined;
    const tick = () => {
      const left = durationSec - Math.floor((Date.now() - startedAt.current) / 1000);
      setRemaining(Math.max(0, left));
      if (left <= 0) submitRef.current(true);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [started, durationSec]);

  // Warn before leaving mid-test
  useEffect(() => {
    if (!started) return undefined;
    const onBeforeUnload = (e) => {
      if (submittingRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [started]);

  if (loading && !set) return <PageLoader label="Loading test" cards={3} />;
  if (error) return <ErrorState title={error.status === 404 ? "Test not found" : undefined} message={error.message} onRetry={refetch} />;
  if (!set) return null;

  if (!started) {
    return (
      <IntroScreen
        set={set}
        onStart={() => {
          startedAt.current = Date.now();
          setRemaining(durationSec);
          setStarted(true);
        }}
      />
    );
  }

  const q = questions[current];
  const answeredCount = questions.filter((x) => answers[x._id] !== undefined && answers[x._id] !== null).length;
  const unanswered = questions.length - answeredCount;
  const markedCount = questions.filter((x) => marked[x._id]).length;
  const lowTime = remaining <= 60;
  const isMarked = !!marked[q._id];

  const paletteCls = (x, i) => {
    const answered = answers[x._id] !== undefined && answers[x._id] !== null;
    const base = "relative flex h-10 items-center justify-center rounded-lg text-sm font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1";
    let tone = "bg-white text-ink-muted ring-1 ring-inset ring-line-strong hover:bg-slate-50";
    if (marked[x._id]) tone = "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-300";
    else if (answered) tone = "bg-primary text-white";
    const cur = i === current ? "ring-2 ring-offset-2 ring-navy" : "";
    return `${base} ${tone} ${cur}`;
  };

  return (
    <div className="space-y-5">
      <div className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-subtle">{practiceCategoryLabel(set.category)}</p>
          <h1 className="truncate text-lg font-semibold tracking-heading text-ink">{set.title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <div
            role="timer"
            aria-label={`Time remaining ${formatClock(remaining)}`}
            className={`flex items-center gap-2 rounded-lg px-3 py-1.5 font-mono text-lg font-semibold tabular-nums ring-1 ring-inset ${
              lowTime ? "bg-red-50 text-red-700 ring-red-200" : "bg-slate-50 text-ink ring-line"
            }`}
          >
            <Clock aria-hidden="true" size={17} />
            {formatClock(remaining)}
          </div>
          <button type="button" className="btn-primary" onClick={() => setConfirmOpen(true)} disabled={submitting}>
            <Send aria-hidden="true" size={15} /> Submit test
          </button>
        </div>
        {lowTime && (
          <p className="sr-only" aria-live="assertive">
            Less than one minute remaining
          </p>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <section className="card p-5 sm:p-7" aria-label={`Question ${current + 1} of ${questions.length}`}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-ink-subtle">
              Question <span className="tabular-nums text-ink">{current + 1}</span> of <span className="tabular-nums">{questions.length}</span>
            </p>
            <button
              type="button"
              className={`btn-sm btn ${isMarked ? "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-300 hover:bg-amber-100" : "btn-ghost"}`}
              aria-pressed={isMarked}
              onClick={() => setMarked((m) => ({ ...m, [q._id]: !m[q._id] }))}
            >
              <Flag aria-hidden="true" size={13} /> {isMarked ? "Marked for review" : "Mark for review"}
            </button>
          </div>
          <fieldset>
            <legend className="mb-5 whitespace-pre-line text-[17px] font-medium leading-7 text-ink">{q.question}</legend>
            <div className="space-y-2.5">
              {(q.options || []).map((opt, i) => {
                const checked = answers[q._id] === i;
                return (
                  <label
                    key={i}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-1 sm:p-4 ${
                      checked ? "border-primary bg-primary-50/70" : "border-line-strong hover:border-slate-400 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`q-${q._id}`}
                      value={i}
                      checked={checked}
                      onChange={() => setAnswers((a) => ({ ...a, [q._id]: i }))}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${checked ? "bg-primary text-white" : "bg-slate-100 text-ink-muted"}`}
                    >
                      {LETTERS[i] || i + 1}
                    </span>
                    <span className="pt-0.5 text-[15px] leading-6 text-ink">{opt}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <button type="button" className="btn-secondary" onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0}>
              <ArrowLeft aria-hidden="true" size={15} /> Previous
            </button>
            {answers[q._id] !== undefined && (
              <button type="button" className="btn-ghost btn-sm" onClick={() => setAnswers((a) => ({ ...a, [q._id]: undefined }))}>
                Clear response
              </button>
            )}
            {current < questions.length - 1 ? (
              <button type="button" className="btn-primary" onClick={() => setCurrent((c) => Math.min(questions.length - 1, c + 1))}>
                Next <ArrowRight aria-hidden="true" size={15} />
              </button>
            ) : (
              <button type="button" className="btn-primary" onClick={() => setConfirmOpen(true)} disabled={submitting}>
                Review &amp; submit <Send aria-hidden="true" size={15} />
              </button>
            )}
          </div>
        </section>

        <aside className="card h-fit p-5" aria-label="Question palette">
          <div className="flex items-center justify-between">
            <h2 className="section-title">Questions</h2>
            <span className="text-xs tabular-nums text-ink-subtle">
              {answeredCount}/{questions.length} answered
            </span>
          </div>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {questions.map((x, i) => {
              const answered = answers[x._id] !== undefined && answers[x._id] !== null;
              const state = [answered ? "answered" : "not answered", marked[x._id] ? "marked for review" : null, i === current ? "current" : null].filter(Boolean).join(", ");
              return (
                <button
                  key={x._id}
                  type="button"
                  className={paletteCls(x, i)}
                  aria-label={`Question ${i + 1} (${state})`}
                  aria-current={i === current ? "step" : undefined}
                  onClick={() => setCurrent(i)}
                >
                  {i + 1}
                  {marked[x._id] && answered && <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-white" />}
                </button>
              );
            })}
          </div>
          <ul className="mt-5 space-y-2 border-t border-line pt-4 text-xs text-ink-subtle" aria-label="Legend">
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="h-3.5 w-3.5 rounded bg-primary" /> Answered
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="h-3.5 w-3.5 rounded bg-amber-50 ring-1 ring-inset ring-amber-300" /> Marked for review
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="h-3.5 w-3.5 rounded bg-white ring-1 ring-inset ring-line-strong" /> Not answered
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="h-3.5 w-3.5 rounded bg-white ring-2 ring-navy" /> Current question
            </li>
          </ul>
        </aside>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => !submitting && setConfirmOpen(false)}
        title="Submit your test?"
        icon={Send}
        size="sm"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setConfirmOpen(false)} disabled={submitting}>
              Keep working
            </button>
            <button type="button" className="btn-primary" onClick={() => submit(false)} disabled={submitting}>
              {submitting && <Spinner size={14} label="Submitting" className="[&_svg]:text-white" />}
              Submit
            </button>
          </>
        }
      >
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-lg font-semibold tabular-nums text-ink">{answeredCount}</p>
            <p className="text-xs text-ink-subtle">answered</p>
          </div>
          <div className={`rounded-lg p-3 ${unanswered ? "bg-red-50" : "bg-slate-50"}`}>
            <p className={`text-lg font-semibold tabular-nums ${unanswered ? "text-red-700" : "text-ink"}`}>{unanswered}</p>
            <p className="text-xs text-ink-subtle">unanswered</p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-lg font-semibold tabular-nums text-ink">{markedCount}</p>
            <p className="text-xs text-ink-subtle">marked</p>
          </div>
        </div>
        {unanswered > 0 ? (
          <p className="mt-4 flex items-start gap-2 text-sm text-ink-muted">
            <AlertTriangle aria-hidden="true" size={16} className="mt-0.5 shrink-0 text-amber-600" />
            You have {unanswered} unanswered question{unanswered === 1 ? "" : "s"}. Unanswered questions are marked incorrect.
          </p>
        ) : (
          <p className="mt-4 text-sm text-ink-muted">All questions answered. You can't change your answers after submitting.</p>
        )}
      </Modal>
    </div>
  );
}
