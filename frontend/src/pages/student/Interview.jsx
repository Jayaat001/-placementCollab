import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Circle, PlayCircle, SearchX } from "lucide-react";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import FilterDropdown from "../../components/FilterDropdown";
import PageHeader from "../../components/PageHeader";
import Pagination from "../../components/Pagination";
import ProgressBar from "../../components/ProgressBar";
import QuestionCard from "../../components/QuestionCard";
import SearchBar from "../../components/SearchBar";
import { PageLoader, Skeleton } from "../../components/Spinner";
import { toast } from "../../components/Toast";
import useApi from "../../hooks/useApi";
import { toggleBookmark } from "../../services/bookmarkService";
import { getCategories, getQuestions, updateProgress } from "../../services/interviewService";
import { DIFFICULTIES } from "../../utils/format";

const LIMIT = 10;

export default function Interview() {
  const categoriesQ = useApi(getCategories, []);
  const [filters, setFilters] = useState({ category: "", q: "", difficulty: "", completed: "", bookmarked: false, page: 1 });
  const [busy, setBusy] = useState({});
  const setFilter = (name, value) => setFilters((f) => ({ ...f, [name]: value, page: 1 }));

  const questionsQ = useApi(
    () =>
      getQuestions({
        category: filters.category,
        q: filters.q,
        difficulty: filters.difficulty,
        completed: filters.completed,
        bookmarked: filters.bookmarked ? "true" : "",
        page: filters.page,
        limit: LIMIT,
      }),
    [filters.category, filters.q, filters.difficulty, filters.completed, filters.bookmarked, filters.page]
  );

  const patchQuestion = (id, changes) =>
    questionsQ.setData((d) => (d ? { ...d, items: d.items.map((q) => (q._id === id ? { ...q, ...changes } : q)) } : d));

  const onToggleComplete = async (q) => {
    const next = !q.completed;
    patchQuestion(q._id, { completed: next });
    setBusy((b) => ({ ...b, [`c-${q._id}`]: true }));
    try {
      await updateProgress(q._id, next);
      const catId = q.category?._id;
      categoriesQ.setData((cs) =>
        (cs || []).map((c) => (c._id === catId ? { ...c, completedCount: Math.max(0, (c.completedCount || 0) + (next ? 1 : -1)) } : c))
      );
      toast.success(next ? "Marked as completed" : "Marked as not completed");
    } catch (err) {
      patchQuestion(q._id, { completed: q.completed });
      toast.error(err.message);
    } finally {
      setBusy((b) => ({ ...b, [`c-${q._id}`]: false }));
    }
  };

  const onBookmark = async (q) => {
    setBusy((b) => ({ ...b, [q._id]: true }));
    try {
      const res = await toggleBookmark("interview", q._id);
      patchQuestion(q._id, { bookmarked: res?.bookmarked ?? !q.bookmarked });
      toast.success(res?.bookmarked ? "Bookmarked" : "Bookmark removed");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy((b) => ({ ...b, [q._id]: false }));
    }
  };

  if (categoriesQ.loading && !categoriesQ.data) return <PageLoader label="Loading interview categories" />;
  if (categoriesQ.error) return <ErrorState message={categoriesQ.error.message} onRetry={categoriesQ.refetch} />;

  const categories = categoriesQ.data || [];
  const total = categories.reduce((s, c) => s + (c.totalQuestions || 0), 0);
  const completed = categories.reduce((s, c) => s + (c.completedCount || 0), 0);
  const items = questionsQ.data?.items || [];
  const meta = questionsQ.data?.meta || { total: 0, page: 1, limit: LIMIT };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Interview preparation"
        title="Interview questions"
        description="Expand a card to read the model answer, mark it complete once you can explain it confidently, and bookmark ones to revisit."
        actions={
          <Link to="/student/interview/mock" className="btn-primary">
            <PlayCircle aria-hidden="true" size={16} /> Start mock interview
          </Link>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <aside className="card-pad h-fit space-y-4" aria-label="Category progress">
          <ProgressBar value={completed} max={total || 1} label={`Overall: ${completed} of ${total}`} />
          <ul className="space-y-3 border-t border-slate-100 pt-4">
            {categories.map((c) => (
              <li key={c._id}>
                <button
                  type="button"
                  onClick={() => setFilter("category", filters.category === c._id ? "" : c._id)}
                  aria-pressed={filters.category === c._id}
                  className={`w-full rounded-lg p-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    filters.category === c._id ? "bg-primary-50 ring-1 ring-primary/30" : "hover:bg-slate-50"
                  }`}
                >
                  <ProgressBar value={c.completedCount || 0} max={c.totalQuestions || 1} label={c.categoryName} size="sm" />
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <div className="min-w-0 space-y-4">
          <div className="card-pad grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_auto_auto_auto]">
            <div className="md:col-span-2 xl:col-span-1">
              <span className="label">Search</span>
              <SearchBar label="Search interview questions" placeholder="Search questions…" value={filters.q} onSearch={(v) => setFilter("q", v)} />
            </div>
            <FilterDropdown
              label="Category"
              value={filters.category}
              onChange={(v) => setFilter("category", v)}
              options={categories.map((c) => ({ value: c._id, label: c.categoryName }))}
              allLabel="All categories"
            />
            <FilterDropdown label="Difficulty" value={filters.difficulty} onChange={(v) => setFilter("difficulty", v)} options={DIFFICULTIES} allLabel="All difficulties" />
            <FilterDropdown
              label="Completion"
              value={filters.completed}
              onChange={(v) => setFilter("completed", v)}
              options={[
                { value: "true", label: "Completed" },
                { value: "false", label: "Not completed" },
              ]}
              allLabel="All questions"
            />
            <label className="flex items-center gap-2 text-sm font-medium text-ink-muted md:col-span-2 xl:col-span-4">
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
              <ul className="space-y-3" aria-label="Interview questions">
                {items.map((q) => (
                  <li key={q._id}>
                    <QuestionCard
                      title={q.question}
                      difficulty={q.difficulty}
                      subtitle={q.category?.categoryName}
                      bookmarked={q.bookmarked}
                      bookmarkBusy={busy[q._id]}
                      onToggleBookmark={() => onBookmark(q)}
                      actions={
                        <button
                          type="button"
                          className={q.completed ? "btn btn-sm bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "btn-secondary btn-sm"}
                          aria-pressed={!!q.completed}
                          disabled={busy[`c-${q._id}`]}
                          onClick={() => onToggleComplete(q)}
                        >
                          {q.completed ? <CheckCircle2 aria-hidden="true" size={15} /> : <Circle aria-hidden="true" size={15} />}
                          {q.completed ? "Completed" : "Mark complete"}
                        </button>
                      }
                    >
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-subtle">Answer</p>
                      <p className="whitespace-pre-line text-ink">{q.answer}</p>
                    </QuestionCard>
                  </li>
                ))}
              </ul>
              <Pagination page={meta.page || filters.page} limit={meta.limit || LIMIT} total={meta.total || 0} onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
