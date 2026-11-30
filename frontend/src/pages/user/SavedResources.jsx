import { useState } from "react";
import { Bookmark, Trash2 } from "lucide-react";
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
  { value: "placement", label: "Career resources" },
  { value: "learning", label: "Learning topics" },
  { value: "dsa", label: "DSA" },
  { value: "interview", label: "Interview" },
];
const TYPE_LABEL = Object.fromEntries(TYPES.filter((t) => t.value).map((t) => [t.value, t.label]));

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
      <PageHeader eyebrow="Saved resources" title="Saved resources" description="Everything you've bookmarked, newest first." />
      <Tabs label="Filter by type" tabs={TYPES} value={type} onChange={setType} />
      {error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : loading && !data ? (
        <div className="card-pad space-y-3" role="status" aria-label="Loading saved resources">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : list.length === 0 ? (
        <EmptyState icon={Bookmark} title="Nothing saved here yet" description="Use the bookmark icon on career resources and learning topics to save them." />
      ) : (
        <ul className="card divide-y divide-slate-100" aria-label="Saved items">
          {list.map((b) => (
            <li key={b._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="font-semibold text-ink">{b.title || "Untitled"}</p>
                <p className="text-sm text-ink-subtle">
                  <span className="badge mr-2 bg-slate-100 text-slate-700">{TYPE_LABEL[b.resourceType] || b.resourceType}</span>
                  {b.subtitle} · saved {formatDate(b.createdAt)}
                </p>
              </div>
              <button type="button" className="btn-ghost btn-sm self-start text-red-600 hover:bg-red-50 sm:self-auto" onClick={() => remove(b)} disabled={removing[b._id]} aria-label={`Remove ${b.title || "item"} from saved`}>
                <Trash2 aria-hidden="true" size={14} /> Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
