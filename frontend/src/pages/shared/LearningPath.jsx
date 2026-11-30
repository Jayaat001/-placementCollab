import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Bookmark, BookmarkCheck, CheckCircle2, ChevronDown, Circle, SearchX } from "lucide-react";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import PageHeader from "../../components/PageHeader";
import ProgressBar from "../../components/ProgressBar";
import { PageLoader } from "../../components/Spinner";
import { toast } from "../../components/Toast";
import { useAuth } from "../../context/AuthContext";
import useApi from "../../hooks/useApi";
import { getBookmarks, toggleBookmark } from "../../services/bookmarkService";
import { getPath, updateProgress } from "../../services/learningService";
import { addRecentlyViewed } from "../../utils/storage";

function TopicItem({ topic, index, onToggleComplete, busy, bookmarked, onBookmark }) {
  const [open, setOpen] = useState(index === 0);
  const bodyId = `topic-body-${topic._id}`;
  return (
    <li className="card overflow-hidden">
      <div className="flex items-center gap-3 p-4">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${topic.completed ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-ink-muted"}`} aria-hidden="true">
          {topic.completed ? <CheckCircle2 size={18} /> : index + 1}
        </span>
        <h3 className="min-w-0 flex-1 font-semibold">
          <button type="button" className="flex w-full items-center justify-between gap-2 rounded text-left hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((o) => !o)}>
            <span>
              {topic.title}
              {topic.completed && <span className="sr-only"> (completed)</span>}
            </span>
            <ChevronDown aria-hidden="true" size={18} className={`shrink-0 text-ink-subtle transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        </h3>
        <button type="button" className={`btn-icon ${bookmarked ? "text-primary" : ""}`} onClick={onBookmark} aria-pressed={bookmarked} aria-label={bookmarked ? `Remove bookmark: ${topic.title}` : `Bookmark: ${topic.title}`}>
          {bookmarked ? <BookmarkCheck aria-hidden="true" size={18} /> : <Bookmark aria-hidden="true" size={18} />}
        </button>
      </div>
      <div id={bodyId} hidden={!open} className="space-y-4 border-t border-slate-100 bg-slate-50/60 p-4 text-sm">
        {topic.notes && (
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-subtle">Notes</p>
            <p className="whitespace-pre-line text-ink">{topic.notes}</p>
          </div>
        )}
        {topic.exercises?.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-subtle">Practice exercises</p>
            <ol className="list-inside list-decimal space-y-1 text-ink-muted">
              {topic.exercises.map((ex, i) => (
                <li key={i}>{ex}</li>
              ))}
            </ol>
          </div>
        )}
        <button
          type="button"
          className={topic.completed ? "btn btn-sm bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "btn-primary btn-sm"}
          aria-pressed={!!topic.completed}
          onClick={onToggleComplete}
          disabled={busy}
        >
          {topic.completed ? <CheckCircle2 aria-hidden="true" size={15} /> : <Circle aria-hidden="true" size={15} />}
          {topic.completed ? "Completed — mark as not done" : "Mark complete"}
        </button>
      </div>
    </li>
  );
}

export default function LearningPath() {
  const { slug } = useParams();
  const { user } = useAuth();
  const base = `/${user?.role}/learning`;
  const pathQ = useApi(() => getPath(slug), [slug]);
  const canTrack = user?.role === "student" || user?.role === "user";
  const bookmarksQ = useApi(() => getBookmarks("learning"), [], { skip: !canTrack });
  const [busy, setBusy] = useState({});
  const path = pathQ.data;

  useEffect(() => {
    if (path && user?.role === "user") {
      addRecentlyViewed({ key: `learning:${path.slug}`, type: "learning", title: `${path.language} learning path`, subtitle: `${path.totalTopics ?? path.topics?.length ?? 0} topics`, link: `${base}/${path.slug}` });
    }
  }, [path, user?.role, base]);

  if (pathQ.loading && !path) return <PageLoader label="Loading learning path" cards={2} />;
  if (pathQ.error)
    return pathQ.error.status === 404 ? (
      <EmptyState icon={SearchX} title="Learning path not found" action={<Link to={base} className="btn-primary">All learning paths</Link>} />
    ) : (
      <ErrorState message={pathQ.error.message} onRetry={pathQ.refetch} />
    );
  if (!path) return null;

  const topics = path.topics || [];
  const completed = topics.filter((t) => t.completed).length;
  const bookmarkedIds = new Set((bookmarksQ.data || []).map((b) => String(b.resourceId)));

  const onToggleComplete = async (t) => {
    if (!canTrack) return;
    const next = !t.completed;
    setBusy((b) => ({ ...b, [t._id]: true }));
    pathQ.setData((p) => ({ ...p, topics: p.topics.map((x) => (x._id === t._id ? { ...x, completed: next } : x)) }));
    try {
      await updateProgress(t._id, next);
      toast.success(next ? "Topic completed" : "Marked as not completed");
    } catch (err) {
      pathQ.setData((p) => ({ ...p, topics: p.topics.map((x) => (x._id === t._id ? { ...x, completed: !next } : x)) }));
      toast.error(err.message);
    } finally {
      setBusy((b) => ({ ...b, [t._id]: false }));
    }
  };

  const onBookmark = async (t) => {
    try {
      const res = await toggleBookmark("learning", t._id);
      bookmarksQ.setData((list) => {
        const rest = (list || []).filter((b) => String(b.resourceId) !== String(t._id));
        return res?.bookmarked ? [...rest, res.bookmark || { _id: `tmp-${t._id}`, resourceId: t._id }] : rest;
      });
      toast.success(res?.bookmarked ? "Saved to your bookmarks" : "Bookmark removed");
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <Link to={base} className="link inline-flex items-center gap-1 text-sm">
        <ArrowLeft aria-hidden="true" size={15} /> All learning paths
      </Link>
      <PageHeader eyebrow="Learning path" title={path.language} description={path.overview} />
      <div className="card-pad">
        <ProgressBar value={completed} max={topics.length || 1} label={`${completed} of ${topics.length} topics completed`} color="green" />
      </div>
      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <section className="card-pad h-fit" aria-labelledby="roadmap-heading">
          <h2 id="roadmap-heading" className="section-title mb-4">
            Learning roadmap
          </h2>
          {(path.roadmap || []).length === 0 ? (
            <p className="text-sm text-ink-subtle">No roadmap available.</p>
          ) : (
            <ol className="relative space-y-4 border-l-2 border-primary-100 pl-5">
              {path.roadmap.map((step, i) => (
                <li key={i} className="relative text-sm text-ink">
                  <span className="absolute -left-[29px] flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-white" aria-hidden="true">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          )}
        </section>
        <section aria-labelledby="topics-heading" className="min-w-0">
          <h2 id="topics-heading" className="section-title mb-3">
            Topics
          </h2>
          {topics.length === 0 ? (
            <EmptyState title="No topics yet" />
          ) : (
            <ol className="space-y-3">
              {topics.map((t, i) => (
                <TopicItem key={t._id} topic={t} index={i} busy={busy[t._id]} onToggleComplete={() => onToggleComplete(t)} bookmarked={bookmarkedIds.has(String(t._id))} onBookmark={() => onBookmark(t)} />
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
