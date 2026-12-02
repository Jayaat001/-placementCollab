import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Code2, ExternalLink, Eye, EyeOff, FileCode2, SearchX } from "lucide-react";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import FilterDropdown from "../../components/FilterDropdown";
import PageHeader from "../../components/PageHeader";
import Pagination from "../../components/Pagination";
import ProgressBar from "../../components/ProgressBar";
import QuestionCard from "../../components/QuestionCard";
import SearchBar from "../../components/SearchBar";
import { PageLoader, Skeleton } from "../../components/Spinner";
import { StatusBadge } from "../../components/Badges";
import { toast } from "../../components/Toast";
import useApi from "../../hooks/useApi";
import { toggleBookmark } from "../../services/bookmarkService";
import { getQuestions, getTopics, updateProgress } from "../../services/dsaService";
import { DIFFICULTIES, DSA_STATUSES } from "../../utils/format";

const LIMIT = 10;

function Solution({ q }) {
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-3">
      {q.description && <p className="whitespace-pre-line text-ink">{q.description}</p>}
      <div className="flex flex-wrap gap-2">
        {q.solution && (
          <button type="button" className="btn-secondary btn-sm" aria-expanded={show} onClick={() => setShow((s) => !s)}>
            {show ? <EyeOff aria-hidden="true" size={14} /> : <Eye aria-hidden="true" size={14} />}
            {show ? "Hide solution" : "Show solution"}
          </button>
        )}
        {q.problemLink && (
          <a href={q.problemLink} target="_blank" rel="noreferrer" className="btn-ghost btn-sm">
            <ExternalLink aria-hidden="true" size={14} /> Open problem<span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </div>
      {show && q.solution && (
        <div className="rounded-lg border border-line bg-white p-3">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-subtle">Solution</p>
          <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-ink">{q.solution}</pre>
        </div>
      )}
    </div>
  );
}

export default function DSATopic() {
  const { slug } = useParams();
  const topicsQ = useApi(getTopics, []);
  const topic = (topicsQ.data || []).find((t) => t.slug === slug);

  const [filters, setFilters] = useState({ q: "", difficulty: "", status: "", bookmarked: false, page: 1 });
  const [busy, setBusy] = useState({});
  const setFilter = (name, value) => setFilters((f) => ({ ...f, [name]: value, page: 1 }));

  const questionsQ = useApi(
    () =>
      getQuestions({
        topic: topic._id,
        q: filters.q,
        difficulty: filters.difficulty,
        status: filters.status,
        bookmarked: filters.bookmarked ? "true" : "",
        page: filters.page,
        limit: LIMIT,
      }),
    [topic?._id, filters.q, filters.difficulty, filters.status, filters.bookmarked, filters.page],
    { skip: !topic }
  );

  const patchQuestion = (id, changes) =>
    questionsQ.setData((d) => (d ? { ...d, items: d.items.map((q) => (q._id === id ? { ...q, ...changes } : q)) } : d));

  const solvedDelta = (prev, next) => (next === "Solved" ? 1 : 0) - (prev === "Solved" ? 1 : 0);

  const onStatusChange = async (q, status) => {
    const prev = q.status;
    patchQuestion(q._id, { status });
    try {
      await updateProgress(q._id, status);
      const delta = solvedDelta(prev, status);
      if (delta) topicsQ.setData((ts) => ts.map((t) => (t._id === topic._id ? { ...t, solvedCount: Math.max(0, (t.solvedCount || 0) + delta) } : t)));
      toast.success(`Marked as ${status}`);
    } catch (err) {
      patchQuestion(q._id, { status: prev });
      toast.error(err.message);
    }
  };

  const onBookmark = async (q) => {
    setBusy((b) => ({ ...b, [q._id]: true }));
    try {
      const res = await toggleBookmark("dsa", q._id);
      patchQuestion(q._id, { bookmarked: res?.bookmarked ?? !q.bookmarked });
      toast.success(res?.bookmarked ? "Bookmarked" : "Bookmark removed");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy((b) => ({ ...b, [q._id]: false }));
    }
  };

  if (topicsQ.loading && !topicsQ.data) return <PageLoader label="Loading topic" />;
  if (topicsQ.error) return <ErrorState message={topicsQ.error.message} onRetry={topicsQ.refetch} />;
  if (!topic)
    return (
      <EmptyState
        icon={SearchX}
        title="Topic not found"
        description="This DSA topic doesn't exist."
        action={
          <Link to="/student/dsa" className="btn-primary">
            Back to topics
          </Link>
        }
      />
    );

  const items = questionsQ.data?.items || [];
  const meta = questionsQ.data?.meta || { total: 0, page: 1, limit: LIMIT };

  return (
    <div className="space-y-6">
      <Link to="/student/dsa" className="link inline-flex items-center gap-1 text-sm">
        <ArrowLeft aria-hidden="true" size={15} /> All topics
      </Link>
      <PageHeader eyebrow="DSA practice" title={topic.topicName} description={topic.description} />
      <div className="card-pad">
        <ProgressBar value={topic.solvedCount || 0} max={topic.totalQuestions || 1} label={`${topic.solvedCount || 0} of ${topic.totalQuestions || 0} solved`} />
      </div>

      <div className="card-pad grid gap-3 md:grid-cols-[1fr_auto_auto_auto] md:items-end">
        <div>
          <span className="label">Search</span>
          <SearchBar label="Search questions by title" placeholder="Search questions…" value={filters.q} onSearch={(v) => setFilter("q", v)} />
        </div>
        <FilterDropdown label="Difficulty" value={filters.difficulty} onChange={(v) => setFilter("difficulty", v)} options={DIFFICULTIES} allLabel="All difficulties" />
        <FilterDropdown label="Status" value={filters.status} onChange={(v) => setFilter("status", v)} options={DSA_STATUSES} allLabel="Any status" />
        <label className="flex h-[38px] items-center gap-2 text-sm font-medium text-ink-muted">
          <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" checked={filters.bookmarked} onChange={(e) => setFilter("bookmarked", e.target.checked)} />
          Bookmarked only
        </label>
      </div>

      {questionsQ.error ? (
        <ErrorState message={questionsQ.error.message} onRetry={questionsQ.refetch} />
      ) : questionsQ.loading && !questionsQ.data ? (
        <div className="space-y-3" role="status" aria-label="Loading questions">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card-pad space-y-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={SearchX} title="No questions match" description="Try a different search or clear the filters." />
      ) : (
        <>
          <ul className="space-y-3" aria-label="Questions">
            {items.map((q) => (
              <li key={q._id}>
                <QuestionCard
                  title={q.title}
                  difficulty={q.difficulty}
                  tags={q.tags || []}
                  badges={
                    <>
                      <StatusBadge status={q.status || "Not Started"} />
                      {q.hasCode && (
                        <span className="badge bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-200" title="You have a saved code draft for this question">
                          <FileCode2 aria-hidden="true" size={12} /> Code saved
                        </span>
                      )}
                    </>
                  }
                  bookmarked={q.bookmarked}
                  bookmarkBusy={busy[q._id]}
                  onToggleBookmark={() => onBookmark(q)}
                  actions={
                    <>
                    <Link
                      to={`/student/dsa/${slug}/${q._id}`}
                      className={q.hasCode ? "btn-secondary btn-sm" : "btn-primary btn-sm"}
                      aria-label={`${q.hasCode ? "Open editor" : "Solve"}: ${q.title}`}
                    >
                      <Code2 aria-hidden="true" size={14} /> {q.hasCode ? "Open editor" : "Solve"}
                    </Link>
                    <FilterDropdown
                      hideLabel
                      label={`Status for ${q.title}`}
                      value={q.status || "Not Started"}
                      onChange={(v) => onStatusChange(q, v)}
                      options={DSA_STATUSES}
                      className="w-36"
                    />
                    </>
                  }
                >
                  <Solution q={q} />
                </QuestionCard>
              </li>
            ))}
          </ul>
          <Pagination page={meta.page || filters.page} limit={meta.limit || LIMIT} total={meta.total || 0} onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))} />
        </>
      )}
    </div>
  );
}
