import { useState } from "react";
import { Bookmark, BookmarkCheck, Brain, Building2, ChevronDown, Code2, Compass, Info, MessageSquareQuote, Route, Sigma, SpellCheck, UserRoundCheck } from "lucide-react";
import { SampleBadge } from "../Badges";
import EmptyState from "../EmptyState";
import ErrorState from "../ErrorState";
import { CardGridSkeleton } from "../Spinner";
import Tabs from "../Tabs";
import { toast } from "../Toast";
import useApi from "../../hooks/useApi";
import { getBookmarks, toggleBookmark } from "../../services/bookmarkService";
import { getResources } from "../../services/placementService";
import { PLACEMENT_CATEGORIES, placementCategoryLabel } from "../../utils/format";

const TABS = [{ value: "", label: "All" }, ...PLACEMENT_CATEGORIES];

const CATEGORY_STYLE = {
  aptitude: { icon: Sigma, cls: "bg-sky-50 text-sky-700 ring-sky-100" },
  reasoning: { icon: Brain, cls: "bg-lavender-50 text-lavender-700 ring-lavender-200" },
  verbal: { icon: SpellCheck, cls: "bg-amber-50 text-amber-700 ring-amber-100" },
  technical: { icon: Code2, cls: "bg-primary-50 text-primary ring-primary-100" },
  hr: { icon: UserRoundCheck, cls: "bg-emerald-50 text-emerald-700 ring-emerald-100" },
  company: { icon: Building2, cls: "bg-slate-100 text-slate-700 ring-slate-200" },
  experience: { icon: MessageSquareQuote, cls: "bg-rose-50 text-rose-700 ring-rose-100" },
  roadmap: { icon: Route, cls: "bg-teal-50 text-teal-700 ring-teal-100" },
};

function ResourceCard({ resource, bookmarked, onBookmark, busy, onView }) {
  const [open, setOpen] = useState(false);
  const style = CATEGORY_STYLE[resource.category] || { icon: Compass, cls: "bg-slate-100 text-slate-700 ring-slate-200" };
  const Icon = style.icon;
  const toggle = () => {
    if (!open) onView?.(resource);
    setOpen((o) => !o);
  };
  return (
    <article className="card-interactive flex h-full flex-col gap-3 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${style.cls}`}>
            <Icon aria-hidden="true" size={19} />
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold leading-snug text-ink">{resource.companyName}</h3>
            <p className="text-sm text-ink-subtle">{resource.role}</p>
          </div>
        </div>
        <button
          type="button"
          className={`btn-icon -mr-1.5 -mt-1.5 ${bookmarked ? "text-primary hover:text-primary-700" : ""}`}
          onClick={() => onBookmark(resource)}
          disabled={busy}
          aria-pressed={bookmarked}
          aria-label={bookmarked ? `Remove bookmark: ${resource.companyName}` : `Bookmark: ${resource.companyName}`}
        >
          {bookmarked ? <BookmarkCheck aria-hidden="true" size={18} /> : <Bookmark aria-hidden="true" size={18} />}
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <span className="badge bg-slate-100 text-slate-700" data-category>
          {placementCategoryLabel(resource.category)}
        </span>
        {resource.isSample && <SampleBadge />}
      </div>
      <p className={`text-sm leading-6 text-ink-muted ${open ? "whitespace-pre-line" : "line-clamp-3"}`}>{resource.description}</p>
      <div className="mt-auto pt-1">
        <button type="button" className="btn-ghost btn-sm -ml-2" aria-expanded={open} onClick={toggle}>
          <ChevronDown aria-hidden="true" size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} /> {open ? "Show less" : "View details"}
        </button>
      </div>
    </article>
  );
}

/** Placement prep resources by category with bookmarks. */
export default function ResourceBrowser({ onView }) {
  const [category, setCategory] = useState("");
  const resourcesQ = useApi(() => getResources(category), [category]);
  const bookmarksQ = useApi(() => getBookmarks("placement"), []);
  const [busy, setBusy] = useState({});

  const bookmarkedIds = new Set((bookmarksQ.data || []).map((b) => String(b.resourceId)));

  const onBookmark = async (r) => {
    setBusy((b) => ({ ...b, [r._id]: true }));
    try {
      const res = await toggleBookmark("placement", r._id);
      bookmarksQ.setData((list) => {
        const rest = (list || []).filter((b) => String(b.resourceId) !== String(r._id));
        return res?.bookmarked ? [...rest, res.bookmark || { _id: `tmp-${r._id}`, resourceType: "placement", resourceId: r._id }] : rest;
      });
      toast.success(res?.bookmarked ? "Saved to your bookmarks" : "Bookmark removed");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy((b) => ({ ...b, [r._id]: false }));
    }
  };

  const items = resourcesQ.data || [];

  return (
    <div className="space-y-5">
      <p className="flex items-start gap-2.5 rounded-xl border border-lavender-200 bg-lavender-50 px-4 py-3 text-sm text-lavender-700">
        <Info aria-hidden="true" size={17} className="mt-0.5 shrink-0" />
        Companies and opportunities marked “Sample data” are illustrative examples for practice. Nothing here submits an application to a real employer.
      </p>
      <Tabs label="Placement categories" tabs={TABS} value={category} onChange={setCategory} />
      {resourcesQ.error ? (
        <ErrorState message={resourcesQ.error.message} onRetry={resourcesQ.refetch} />
      ) : resourcesQ.loading && !resourcesQ.data ? (
        <CardGridSkeleton count={3} label="Loading resources" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" />
      ) : items.length === 0 ? (
        <EmptyState title="No resources in this category yet" description="Try another category — new guides are added regularly." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((r) => (
            <ResourceCard key={r._id} resource={r} bookmarked={bookmarkedIds.has(String(r._id))} busy={busy[r._id]} onBookmark={onBookmark} onView={onView} />
          ))}
        </div>
      )}
    </div>
  );
}
