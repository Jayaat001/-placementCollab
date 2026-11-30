import { useState } from "react";
import { Bookmark, BookmarkCheck, Building2, ChevronDown, Info, ListPlus } from "lucide-react";
import { SampleBadge } from "../Badges";
import EmptyState from "../EmptyState";
import ErrorState from "../ErrorState";
import { Skeleton } from "../Spinner";
import Tabs from "../Tabs";
import { toast } from "../Toast";
import useApi from "../../hooks/useApi";
import { getBookmarks, toggleBookmark } from "../../services/bookmarkService";
import { getResources } from "../../services/placementService";
import { PLACEMENT_CATEGORIES, placementCategoryLabel } from "../../utils/format";

const TABS = [{ value: "", label: "All" }, ...PLACEMENT_CATEGORIES];

function ResourceCard({ resource, bookmarked, onBookmark, busy, onTrack, tracked, onView }) {
  const [open, setOpen] = useState(false);
  const toggle = () => {
    if (!open) onView?.(resource);
    setOpen((o) => !o);
  };
  return (
    <article className="card-pad flex h-full flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
            <Building2 aria-hidden="true" size={19} />
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold leading-snug text-ink">{resource.companyName}</h3>
            <p className="text-sm text-ink-subtle">{resource.role}</p>
          </div>
        </div>
        <button
          type="button"
          className={`btn-icon ${bookmarked ? "text-primary" : ""}`}
          onClick={() => onBookmark(resource)}
          disabled={busy}
          aria-pressed={bookmarked}
          aria-label={bookmarked ? `Remove bookmark: ${resource.companyName}` : `Bookmark: ${resource.companyName}`}
        >
          {bookmarked ? <BookmarkCheck aria-hidden="true" size={18} /> : <Bookmark aria-hidden="true" size={18} />}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <span className="badge bg-slate-100 text-slate-700">{placementCategoryLabel(resource.category)}</span>
        {resource.isSample && <SampleBadge />}
      </div>
      <p className={`text-sm text-ink-muted ${open ? "whitespace-pre-line" : "line-clamp-3"}`}>{resource.description}</p>
      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        <button type="button" className="btn-ghost btn-sm" aria-expanded={open} onClick={toggle}>
          <ChevronDown aria-hidden="true" size={14} className={open ? "rotate-180" : ""} /> {open ? "Show less" : "View details"}
        </button>
        {onTrack && (
          <button type="button" className="btn-secondary btn-sm" onClick={() => onTrack(resource)} disabled={tracked}>
            <ListPlus aria-hidden="true" size={14} /> {tracked ? "In tracker" : "Add to tracker"}
          </button>
        )}
      </div>
    </article>
  );
}

/** Placement resources by category with bookmarks; optional "Add to tracker" for students. */
export default function ResourceBrowser({ onTrack, trackedIds = new Set(), onView }) {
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
    <div className="space-y-4">
      <p className="flex items-start gap-2 rounded-xl bg-lavender/70 px-4 py-3 text-sm text-lavender-700">
        <Info aria-hidden="true" size={17} className="mt-0.5 shrink-0" />
        Companies and opportunities marked “Sample data” are illustrative examples for practice. Nothing here submits an application to a real employer.
      </p>
      <Tabs label="Placement categories" tabs={TABS} value={category} onChange={setCategory} />
      {resourcesQ.error ? (
        <ErrorState message={resourcesQ.error.message} onRetry={resourcesQ.refetch} />
      ) : resourcesQ.loading && !resourcesQ.data ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading resources">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card-pad space-y-3">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState title="No resources in this category yet" description="Try another category." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((r) => (
            <ResourceCard
              key={r._id}
              resource={r}
              bookmarked={bookmarkedIds.has(String(r._id))}
              busy={busy[r._id]}
              onBookmark={onBookmark}
              onTrack={onTrack}
              tracked={trackedIds.has(String(r._id))}
              onView={onView}
            />
          ))}
        </div>
      )}
    </div>
  );
}
