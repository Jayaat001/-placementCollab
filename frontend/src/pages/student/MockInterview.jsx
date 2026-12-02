import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Eye, Mic, RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";
import { DifficultyBadge } from "../../components/Badges";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import FilterDropdown from "../../components/FilterDropdown";
import PageHeader from "../../components/PageHeader";
import ProgressBar from "../../components/ProgressBar";
import Spinner from "../../components/Spinner";
import { toast } from "../../components/Toast";
import useApi from "../../hooks/useApi";
import { getCategories, getMock, updateProgress } from "../../services/interviewService";

const COUNTS = ["3", "5", "10"];

export default function MockInterview() {
  const categoriesQ = useApi(getCategories, []);
  const [setup, setSetup] = useState({ category: "", count: "5" });
  const [questions, setQuestions] = useState(null);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [marks, setMarks] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const start = async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = await getMock({ category: setup.category, count: Number(setup.count) });
      setQuestions(qs);
      setIndex(0);
      setRevealed(false);
      setMarks({});
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const mark = (value) => {
    const q = questions[index];
    setMarks((m) => ({ ...m, [q._id]: value }));
    setRevealed(false);
    setIndex((i) => i + 1);
  };

  const reset = () => {
    setQuestions(null);
    setIndex(0);
    setMarks({});
  };

  const saveConfident = async () => {
    const ids = questions.filter((q) => marks[q._id] === "got" && !q.completed).map((q) => q._id);
    if (!ids.length) return toast("Nothing new to mark as completed");
    setSaving(true);
    try {
      await Promise.all(ids.map((id) => updateProgress(id, true)));
      setQuestions((qs) => qs.map((q) => (ids.includes(q._id) ? { ...q, completed: true } : q)));
      toast.success(`${ids.length} question${ids.length === 1 ? "" : "s"} marked as completed`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <>
      <Link to="/student/interview" className="link mb-4 inline-flex items-center gap-1 text-sm">
        <ArrowLeft aria-hidden="true" size={15} /> Back to questions
      </Link>
      <PageHeader eyebrow="Interview prep" title="Mock interview practice" description="Answer each question out loud or on paper, reveal the model answer, then mark yourself honestly. There is no AI evaluation — this is self-paced practice." />
    </>
  );

  if (!questions) {
    return (
      <div>
        {header}
        <section className="card-pad max-w-xl space-y-4" aria-label="Set up your mock interview">
          <FilterDropdown
            label="Category"
            value={setup.category}
            onChange={(v) => setSetup((s) => ({ ...s, category: v }))}
            options={(categoriesQ.data || []).map((c) => ({ value: c._id, label: c.categoryName }))}
            allLabel="Mixed (all categories)"
          />
          <FilterDropdown label="Number of questions" value={setup.count} onChange={(v) => setSetup((s) => ({ ...s, count: v }))} options={COUNTS} />
          {error && <ErrorState title="Couldn't start the mock interview" message={error.message} />}
          <button type="button" className="btn-primary" onClick={start} disabled={loading}>
            {loading ? <Spinner size={16} className="[&_svg]:text-white" label="Preparing questions" /> : <Mic aria-hidden="true" size={16} />}
            Start practice
          </button>
        </section>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div>
        {header}
        <EmptyState title="No questions available" description="Try another category." action={<button type="button" className="btn-primary" onClick={reset}>Choose again</button>} />
      </div>
    );
  }

  if (index >= questions.length) {
    const got = questions.filter((q) => marks[q._id] === "got");
    const practice = questions.filter((q) => marks[q._id] === "practice");
    return (
      <div>
        {header}
        <section className="card-pad max-w-3xl space-y-5" aria-label="Mock interview summary">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Session complete</h2>
            <p className="mt-1 text-ink-subtle">
              You felt confident on {got.length} of {questions.length} questions.
            </p>
          </div>
          <ProgressBar value={got.length} max={questions.length} label="Confidence" color="green" />
          {practice.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">Needs more practice</h3>
              <ul className="list-inside list-disc space-y-1 text-sm text-ink-muted">
                {practice.map((q) => (
                  <li key={q._id}>{q.question}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={saveConfident} disabled={saving || got.length === 0}>
              <CheckCircle2 aria-hidden="true" size={16} /> Mark confident answers as completed
            </button>
            <button type="button" className="btn-secondary" onClick={reset}>
              <RotateCcw aria-hidden="true" size={16} /> New session
            </button>
          </div>
        </section>
      </div>
    );
  }

  const q = questions[index];
  return (
    <div>
      {header}
      <section className="card-pad max-w-3xl space-y-5" aria-label={`Question ${index + 1} of ${questions.length}`}>
        <ProgressBar value={index} max={questions.length} label={`Question ${index + 1} of ${questions.length}`} showValue={false} />
        <div className="flex flex-wrap items-center gap-2">
          <DifficultyBadge difficulty={q.difficulty} />
          {q.category?.categoryName && <span className="text-xs font-medium text-ink-subtle">{q.category.categoryName}</span>}
        </div>
        <h2 className="text-xl font-semibold leading-snug">{q.question}</h2>
        {revealed ? (
          <div className="rounded-xl border border-line bg-slate-50 p-4">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-subtle">Model answer</p>
            <p className="whitespace-pre-line text-sm text-ink">{q.answer}</p>
          </div>
        ) : (
          <button type="button" className="btn-secondary" onClick={() => setRevealed(true)}>
            <Eye aria-hidden="true" size={16} /> Reveal answer
          </button>
        )}
        {revealed && (
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <p className="w-full text-sm font-medium text-ink-muted">How did you do?</p>
            <button type="button" className="btn bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => mark("got")}>
              <ThumbsUp aria-hidden="true" size={16} /> I got it
            </button>
            <button type="button" className="btn-secondary" onClick={() => mark("practice")}>
              <ThumbsDown aria-hidden="true" size={16} /> Needs practice
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
