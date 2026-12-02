import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BookOpen, Bookmark, Briefcase, Code2, Compass, MessagesSquare, Trash2 } from "lucide-react";
import CompanyLogo from "../../components/CompanyLogo";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import PageHeader from "../../components/PageHeader";
import { Skeleton } from "../../components/Spinner";
import Tabs from "../../components/Tabs";
import { toast } from "../../components/Toast";
import useApi from "../../hooks/useApi";
import { deleteBookmark, getBookmarks } from "../../services/bookmarkService";
import { formatDate } from "../../utils/format";

const TYPES = [
  { value: "", label: "All" },
  { value: "job", label: "Jobs & drives" },
  { value: "placement", label: "Career resources" },
  { value: "learning", label: "Learning topics" },
  { value: "dsa", label: "DSA" },
  { value: "interview", label: "Interview" },
];
const TYPE_LABEL = Object.fromEntries(TYPES.filter((t) => t.value).map((t) => [t.value, t.label]));
const TYPE_ICON = { placement: Compass, learning: BookOpen, dsa: Code2, interview: MessagesSquare, job: Briefcase };

/** Where a saved item can be opened from a general user's account (jobs open their detail page). */
const linkFor = (b) => {
  if (b.resourceType === "job" && b.resourceId) return `/user/jobs/${b.resourceId}`;
  if (b.resourceType === "placement") return "/user/resources";
  if (b.resourceType === "learning") return "/user/learning";
  return null;
};

export default function SavedResources() {
  const [type, setType] = useState("");
  const { data, setData, loading, error, refetch } = useApi(() => getBookmarks(type), [type]);
  const [removing, setRemoving] = useState({});
  const list = data || [];

  const remove = async (b) => {
    setRemoving((r) => ({ ...r, [b._id]: true }));
    try {
      await deleteBookmark(b._id);
      setData((l) => (l || []).filter((x) => x._id !== b._id));
      toast.success("Removed from saved resources");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRemoving((r) => ({ ...r, [b._id]: false }));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Library" title="Saved resources" description="Everything you've bookmarked — opportunities, career resources and learning topics — newest first." />
      <Tabs label="Filter by type" tabs={TYPES} value={type} onChange={setType} />
      {error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : loading && !data ? (
        <div className="card-pad space-y-3" role="status" aria-label="Loading saved resources">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Nothing saved here yet"
          description="Use the bookmark icon on jobs, career resources and learning topics to save them."
          action={
            <Link to="/user/jobs" className="btn-secondary">
              Explore jobs & drives
            </Link>
          }
        />
      ) : (
        <ul className="card divide-y divide-line" aria-label="Saved items">
          {list.map((b) => {
            const Icon = TYPE_ICON[b.resourceType] || Bookmark;
            const href = linkFor(b);
            return (
            <li key={b._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="flex min-w-0 items-start gap-3.5">
                {b.resourceType === "job" ? (
                  <CompanyLogo name={b.title} size="md" />
                ) : (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-ink-subtle ring-1 ring-inset ring-line">
                    <Icon aria-hidden="true" size={19} />
                  </span>
                )}
                <div className="min-w-0">
                  {href ? (
                    <Link to={href} className="group inline-flex items-center gap-1 font-semibold text-ink hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
                      {b.title || "Untitled"}
                      <ArrowUpRight aria-hidden="true" size={14} className="text-ink-faint group-hover:text-primary" />
                    </Link>
                  ) : (
                    <p className="font-semibold text-ink">{b.title || "Untitled"}</p>
                  )}
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-subtle">
                    <span className="badge bg-slate-100 text-slate-700">{TYPE_LABEL[b.resourceType] || b.resourceType}</span>
                    {b.subtitle && <span>{b.subtitle}</span>}
                    <span className="text-ink-faint">· saved {formatDate(b.createdAt)}</span>
                  </p>
                </div>
              </div>
              <button type="button" className="btn-ghost btn-sm self-start text-red-600 hover:bg-red-50 sm:self-auto" onClick={() => remove(b)} disabled={removing[b._id]} aria-label={`Remove ${b.title || "item"} from saved`}>
                <Trash2 aria-hidden="true" size={14} /> Remove
              </button>
            </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
