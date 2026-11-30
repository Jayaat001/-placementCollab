import { useState } from "react";
import { Briefcase, Save, Trash2 } from "lucide-react";
import { ApplicationStatusBadge, SampleBadge } from "../Badges";
import ConfirmDialog from "../ConfirmDialog";
import EmptyState from "../EmptyState";
import ErrorState from "../ErrorState";
import FilterDropdown from "../FilterDropdown";
import { Skeleton } from "../Spinner";
import { toast } from "../Toast";
import { deleteApplication, updateApplication } from "../../services/placementService";
import { APPLICATION_STATUSES, formatDate } from "../../utils/format";

function NotesEditor({ app, onSave }) {
  const [notes, setNotes] = useState(app.notes || "");
  const [saving, setSaving] = useState(false);
  const dirty = notes !== (app.notes || "");
  const id = `notes-${app._id}`;
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <label htmlFor={id} className="sr-only">
        Notes for {app.resource?.companyName}
      </label>
      <textarea id={id} rows={2} className="input min-h-[40px] text-xs" value={notes} placeholder="Add notes (rounds, contacts, dates)…" onChange={(e) => setNotes(e.target.value)} />
      <button
        type="button"
        className="btn-secondary btn-sm shrink-0"
        disabled={!dirty || saving}
        onClick={async () => {
          setSaving(true);
          await onSave(notes);
          setSaving(false);
        }}
      >
        <Save aria-hidden="true" size={13} /> Save notes
      </button>
    </div>
  );
}

/** Personal application tracker. `query` is a useApi result for getApplications. */
export default function ApplicationTracker({ query }) {
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const apps = query.data || [];

  const replace = (updated) => query.setData((list) => (list || []).map((a) => (a._id === updated._id ? { ...a, ...updated, resource: updated.resource || a.resource } : a)));

  const changeStatus = async (app, applicationStatus) => {
    const prev = app.applicationStatus;
    replace({ _id: app._id, applicationStatus });
    try {
      const updated = await updateApplication(app._id, { applicationStatus });
      if (updated) replace(updated);
      toast.success(`Status changed to ${applicationStatus}`);
    } catch (err) {
      replace({ _id: app._id, applicationStatus: prev });
      toast.error(err.message);
    }
  };

  const saveNotes = async (app, notes) => {
    try {
      const updated = await updateApplication(app._id, { notes });
      replace(updated || { _id: app._id, notes });
      toast.success("Notes saved");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteApplication(toDelete._id);
      query.setData((list) => (list || []).filter((a) => a._id !== toDelete._id));
      toast.success("Removed from tracker");
      setToDelete(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  if (query.error) return <ErrorState message={query.error.message} onRetry={query.refetch} />;
  if (query.loading && !query.data)
    return (
      <div className="card-pad space-y-3" role="status" aria-label="Loading applications">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    );

  const counts = APPLICATION_STATUSES.map((s) => ({ s, n: apps.filter((a) => a.applicationStatus === s).length }));

  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-5" aria-label="Applications by status">
        {counts.map(({ s, n }) => (
          <li key={s} className="card flex items-center justify-between px-4 py-3">
            <ApplicationStatusBadge status={s} />
            <span className="text-lg font-bold">{n}</span>
          </li>
        ))}
      </ul>
      {apps.length === 0 ? (
        <EmptyState icon={Briefcase} title="Your tracker is empty" description="Add sample opportunities from the Resources tab to track your preparation status." />
      ) : (
        <ul className="space-y-3" aria-label="Tracked applications">
          {apps.map((app) => (
            <li key={app._id} className="card-pad grid gap-4 lg:grid-cols-[1.2fr_180px_1.6fr_auto] lg:items-start">
              <div className="min-w-0">
                <p className="font-semibold">{app.resource?.companyName || "Removed resource"}</p>
                <p className="text-sm text-ink-subtle">{app.resource?.role}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <ApplicationStatusBadge status={app.applicationStatus} />
                  {app.resource?.isSample && <SampleBadge />}
                  <span className="text-xs text-ink-subtle">Updated {formatDate(app.updatedAt)}</span>
                </div>
              </div>
              <FilterDropdown
                label={`Status for ${app.resource?.companyName || "application"}`}
                hideLabel
                value={app.applicationStatus}
                onChange={(v) => changeStatus(app, v)}
                options={APPLICATION_STATUSES}
              />
              <NotesEditor app={app} onSave={(notes) => saveNotes(app, notes)} />
              <button type="button" className="btn-ghost btn-sm justify-self-start text-red-600 hover:bg-red-50" onClick={() => setToDelete(app)} aria-label={`Remove ${app.resource?.companyName || "application"} from tracker`}>
                <Trash2 aria-hidden="true" size={14} /> Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={!!toDelete}
        title="Remove from tracker?"
        message={`${toDelete?.resource?.companyName || "This entry"} will be removed from your application tracker.`}
        confirmLabel="Remove"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
