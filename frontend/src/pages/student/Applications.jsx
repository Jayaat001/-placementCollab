import { useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Columns3, Info, List, PanelRightOpen, Search, Send, Trash2, Undo2 } from "lucide-react";
import { APP_STATUS_STYLES } from "../../utils/statusStyles";
import { ApplicationStatusBadge } from "../../components/Badges";
import CompanyLogo from "../../components/CompanyLogo";
import ConfirmDialog from "../../components/ConfirmDialog";
import DataTable from "../../components/DataTable";
import DeadlinePill from "../../components/DeadlinePill";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import PageHeader from "../../components/PageHeader";
import { Skeleton } from "../../components/Spinner";
import Tabs from "../../components/Tabs";
import { toast } from "../../components/Toast";
import ApplicationDrawer from "../../components/applications/ApplicationDrawer";
import useApi from "../../hooks/useApi";
import { applyApplication, deleteApplication, getApplications, updateApplication, withdrawApplication } from "../../services/placementService";
import { PIPELINE_COLUMNS, roundName, studentActions } from "../../utils/applicationWorkflow";
import { relativeTime } from "../../utils/dates";
import { applicationSubject } from "../../utils/format";
import { getNextSteps } from "../../utils/nextSteps";
import { STORAGE_KEYS, readJSON, writeJSON } from "../../utils/storage";

const VIEW_KEY = STORAGE_KEYS.applicationsView;

const subjectLabel = (app) => {
  const s = applicationSubject(app);
  return `${s.title} at ${s.company}`;
};

const columnOf = (status) => PIPELINE_COLUMNS.find((c) => c.statuses.includes(status))?.key || "Saved";

const roundLabel = (app) => {
  if (app.applicationStatus !== "Interview" && app.applicationStatus !== "Rejected") return "";
  const name = roundName(app.job?.rounds, app.currentRound);
  return name || (app.applicationStatus === "Interview" && Number.isInteger(app.currentRound) ? `Round ${app.currentRound + 1}` : "");
};

/** Apply / Withdraw / Remove — the only ways a student changes an application. */
function CardActions({ app, onAction, busy, size = "sm" }) {
  const a = studentActions(app);
  const label = subjectLabel(app);
  const btn = size === "sm" ? "btn-sm" : "";
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {a.canApply && (
        <span title={a.applyDisabledReason || undefined}>
          <button type="button" className={`btn-primary ${btn}`} onClick={() => onAction(app, "apply")} disabled={busy || !!a.applyDisabledReason} aria-label={`Apply: ${label}`}>
            <Send aria-hidden="true" size={12} /> Apply
          </button>
        </span>
      )}
      {a.canWithdraw && (
        <button type="button" className={`btn-secondary ${btn}`} onClick={() => onAction(app, "withdraw")} disabled={busy} aria-label={`Withdraw: ${label}`}>
          <Undo2 aria-hidden="true" size={12} /> Withdraw
        </button>
      )}
      {a.canRemove && (
        <button type="button" className={`btn-ghost ${btn} text-ink-subtle hover:text-red-600`} onClick={() => onAction(app, "remove")} disabled={busy} aria-label={`Remove: ${label}`}>
          <Trash2 aria-hidden="true" size={12} /> Remove
        </button>
      )}
      {a.applyDisabledReason && <span className="sr-only">{a.applyDisabledReason}</span>}
    </div>
  );
}

function BoardCard({ app, onOpen, onAction, busy }) {
  const s = applicationSubject(app);
  const withdrawn = app.applicationStatus === "Withdrawn";
  const rejected = app.applicationStatus === "Rejected";
  const round = roundLabel(app);
  const hint = getNextSteps(app, s.job);
  return (
    <li
      className={`relative rounded-xl border bg-white p-3 shadow-xs transition-shadow hover:shadow-card-hover ${
        withdrawn ? "border-dashed border-stone-300 bg-stone-50/60" : rejected ? "border-rose-200" : "border-line"
      }`}
    >
      <div className="flex items-start gap-2.5">
        <CompanyLogo name={s.company} size="sm" className={withdrawn ? "opacity-60" : ""} />
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onOpen(app)}
            className="block w-full rounded text-left text-sm font-semibold leading-snug text-ink hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={`Open details: ${subjectLabel(app)}`}
          >
            {s.title}
          </button>
          <p className="truncate text-xs text-ink-subtle">{s.company}</p>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {(rejected || withdrawn) && <ApplicationStatusBadge status={app.applicationStatus} />}
        {round && <span className="chip">{round}</span>}
        {s.job ? <DeadlinePill deadline={s.job.deadline} status={s.job.status} /> : <span className="chip">Prep resource</span>}
      </div>
      {s.job && <p className="mt-2 line-clamp-2 text-[11.5px] leading-4 text-ink-muted">{hint.title}</p>}
      <div className="mt-2.5 space-y-2 border-t border-line pt-2.5">
        <p className="text-[11.5px] text-ink-subtle">Updated {relativeTime(app.updatedAt) || "recently"}</p>
        <CardActions app={app} onAction={onAction} busy={busy} />
      </div>
    </li>
  );
}

function Board({ apps, onOpen, onAction, busyId }) {
  return (
    <div className="scrollbar-thin -mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
      <div className="grid min-w-[1180px] grid-cols-6 gap-3">
        {PIPELINE_COLUMNS.map((col) => {
          const items = apps.filter((a) => columnOf(a.applicationStatus) === col.key);
          const dot = col.key === "Closed" ? "bg-slate-400" : APP_STATUS_STYLES[col.key]?.dot;
          return (
            <section key={col.key} aria-label={`${col.label} column`} className="flex min-h-[320px] min-w-0 flex-col rounded-2xl border border-line bg-slate-50/80 p-2.5">
              <header className="mb-3 px-1">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <span aria-hidden="true" className={`h-2 w-2 rounded-full ${dot}`} />
                    {col.label}
                  </h2>
                  <span className="rounded-full bg-white px-2 py-px text-xs font-semibold tabular-nums text-ink-subtle ring-1 ring-inset ring-line">{items.length}</span>
                </div>
                <p className="mt-0.5 text-[11.5px] text-ink-subtle">{col.hint}</p>
              </header>
              {items.length === 0 ? (
                <p className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-line-strong px-3 py-6 text-center text-xs text-ink-faint">Nothing here yet</p>
              ) : (
                <ul className="space-y-2.5" aria-label={`${col.label} applications`}>
                  {items.map((app) => (
                    <BoardCard key={app._id} app={app} onOpen={onOpen} onAction={onAction} busy={busyId === app._id} />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function ListView({ apps, onOpen, onAction, busyId }) {
  return (
    <DataTable
      caption="Tracked applications"
      rows={apps}
      minWidth={920}
      columns={[
        {
          key: "opportunity",
          header: "Opportunity",
          render: (app) => {
            const s = applicationSubject(app);
            return (
              <div className="flex items-center gap-3">
                <CompanyLogo name={s.company} size="sm" />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{s.title}</p>
                  <p className="truncate text-xs text-ink-subtle">{s.company}</p>
                </div>
              </div>
            );
          },
        },
        {
          key: "status",
          header: "Status",
          render: (app) => (
            <div className="flex flex-col items-start gap-1">
              <ApplicationStatusBadge status={app.applicationStatus} />
              {roundLabel(app) && <span className="text-xs text-ink-subtle">{roundLabel(app)}</span>}
            </div>
          ),
        },
        {
          key: "next",
          header: "Next step",
          render: (app) => <span className="line-clamp-2 max-w-[240px] text-xs text-ink-muted">{getNextSteps(app, app.job).title}</span>,
        },
        {
          key: "deadline",
          header: "Deadline",
          render: (app) => {
            const s = applicationSubject(app);
            return s.job ? <DeadlinePill deadline={s.job.deadline} status={s.job.status} /> : <span className="text-xs text-ink-subtle">—</span>;
          },
        },
        { key: "updated", header: "Updated", render: (app) => <span className="whitespace-nowrap text-ink-subtle">{relativeTime(app.updatedAt) || "—"}</span> },
        {
          key: "actions",
          header: <span className="sr-only">Actions</span>,
          className: "w-px whitespace-nowrap text-right",
          render: (app) => (
            <div className="flex items-center justify-end gap-1.5">
              <CardActions app={app} onAction={onAction} busy={busyId === app._id} />
              <button type="button" className="btn-ghost btn-sm" onClick={() => onOpen(app)} aria-label={`Open details: ${subjectLabel(app)}`}>
                <PanelRightOpen aria-hidden="true" size={14} /> Details
              </button>
            </div>
          ),
        },
      ]}
    />
  );
}

/** Personal, job-based application tracker. Status is driven by actions (student) and the recruiter (admin). */
export default function Applications() {
  const query = useApi(getApplications, []);
  const [view, setView] = useState(() => (readJSON(VIEW_KEY, "board") === "list" ? "list" : "board"));
  const [openId, setOpenId] = useState(null);
  const [confirm, setConfirm] = useState(null); // { app, kind: "remove" | "withdraw" }
  const [working, setWorking] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [search, setSearch] = useState("");
  const apps = Array.isArray(query.data) ? query.data : [];
  const openApp = apps.find((a) => a._id === openId) || null;

  const changeView = (v) => {
    setView(v);
    writeJSON(VIEW_KEY, v);
  };

  const replace = (updated) =>
    query.setData((list) => (list || []).map((a) => (a._id === updated._id ? { ...a, ...updated, job: updated.job || a.job, resource: updated.resource || a.resource } : a)));

  const apply = async (app) => {
    setBusyId(app._id);
    try {
      const updated = await applyApplication(app._id);
      replace(updated && typeof updated === "object" && updated._id ? updated : { _id: app._id, applicationStatus: "Applied", updatedAt: new Date().toISOString() });
      toast.success(`Applied to ${applicationSubject(app).company}`);
    } catch (err) {
      toast.error(err.message || "Couldn't apply");
    } finally {
      setBusyId(null);
    }
  };

  const onAction = (app, action) => {
    if (action === "apply") apply(app);
    else if (action === "withdraw" || action === "remove") {
      // close the drawer first so only one dialog traps focus
      setOpenId(null);
      setConfirm({ app, kind: action });
    }
  };

  const saveNotes = async (app, notes) => {
    try {
      const updated = await updateApplication(app._id, { notes });
      replace(updated && typeof updated === "object" && updated._id ? updated : { _id: app._id, notes });
      toast.success("Notes saved");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const runConfirmed = async () => {
    if (!confirm) return;
    const { app, kind } = confirm;
    setWorking(true);
    try {
      if (kind === "remove") {
        await deleteApplication(app._id);
        query.setData((list) => (list || []).filter((a) => a._id !== app._id));
        if (openId === app._id) setOpenId(null);
        toast.success("Removed from your applications");
      } else {
        const updated = await withdrawApplication(app._id);
        replace(updated && typeof updated === "object" && updated._id ? updated : { _id: app._id, applicationStatus: "Withdrawn", updatedAt: new Date().toISOString() });
        toast.success("Application withdrawn");
      }
      setConfirm(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWorking(false);
    }
  };

  const q = search.trim().toLowerCase();
  const visible = q
    ? apps.filter((a) => {
        const s = applicationSubject(a);
        return `${s.title} ${s.company}`.toLowerCase().includes(q);
      })
    : apps;
  const counts = Object.fromEntries(PIPELINE_COLUMNS.map((c) => [c.key, apps.filter((a) => columnOf(a.applicationStatus) === c.key).length]));
  const active = counts.Applied + counts.Shortlisted + counts.Interview;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Placements"
        title="My applications"
        description="Follow every drive from saved to offer. Apply or withdraw here — the recruiter moves you through shortlisting, interview rounds and the final decision."
        actions={
          <Link to="/student/jobs" className="btn-primary">
            <Briefcase aria-hidden="true" size={16} /> Find opportunities
          </Link>
        }
      />

      {query.error ? (
        <ErrorState message={query.error.message} onRetry={query.refetch} />
      ) : query.loading && !query.data ? (
        <div className="space-y-4" role="status" aria-label="Loading applications">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="card space-y-2 p-4">
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-6 w-1/3" />
              </div>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-64 rounded-2xl" />
            ))}
          </div>
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7" aria-label="Applications by status">
            <li className="card flex flex-col gap-1 bg-navy p-4 text-white">
              <span className="text-xs font-medium text-slate-300">Total tracked</span>
              <span className="stat-value text-2xl text-white">{apps.length}</span>
              <span className="text-[11.5px] text-slate-400">{active} in progress</span>
            </li>
            {PIPELINE_COLUMNS.map((c) => (
              <li key={c.key} className="card flex flex-col gap-1 p-4">
                <span className="flex items-center gap-1.5 text-xs font-medium text-ink-subtle">
                  <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${c.key === "Closed" ? "bg-slate-400" : APP_STATUS_STYLES[c.key].dot}`} />
                  {c.label}
                </span>
                <span className="stat-value text-2xl">{counts[c.key]}</span>
              </li>
            ))}
          </ul>

          {apps.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No applications yet"
              description="Browse Jobs & Drives, then save the roles you like or apply straight away. They'll appear here with next steps for each stage."
              action={
                <Link to="/student/jobs" className="btn-primary">
                  Browse jobs & drives
                </Link>
              }
            />
          ) : (
            <>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Tabs
                  variant="segmented"
                  label="Tracker view"
                  value={view}
                  onChange={changeView}
                  tabs={[
                    { value: "board", label: "Board", icon: Columns3 },
                    { value: "list", label: "List", icon: List },
                  ]}
                />
                <div className="relative sm:w-72">
                  <label htmlFor="app-search" className="sr-only">
                    Filter applications
                  </label>
                  <Search aria-hidden="true" size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
                  <input id="app-search" type="search" className="input pl-9" placeholder="Filter by company or role…" value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
              </div>

              <div role="tabpanel" aria-label={view === "board" ? "Board view" : "List view"}>
                {visible.length === 0 ? (
                  <EmptyState compact icon={Search} title="No applications match your filter" description="Try a different company or role name." />
                ) : view === "board" ? (
                  <Board apps={visible} onOpen={(a) => setOpenId(a._id)} onAction={onAction} busyId={busyId} />
                ) : (
                  <ListView apps={visible} onOpen={(a) => setOpenId(a._id)} onAction={onAction} busyId={busyId} />
                )}
              </div>
              <p className="flex items-start gap-2 text-xs text-ink-subtle">
                <Info aria-hidden="true" size={14} className="mt-px shrink-0" />
                Sample opportunities only — applying or withdrawing updates your CareerPath tracker and the sample recruiter's view; nothing is sent to a real employer.
              </p>
            </>
          )}
        </>
      )}

      <ApplicationDrawer app={openApp} open={!!openApp} onClose={() => setOpenId(null)} onAction={onAction} onSaveNotes={saveNotes} busy={busyId === openApp?._id} />

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.kind === "withdraw" ? "Withdraw your application?" : "Remove from your applications?"}
        message={
          confirm?.kind === "withdraw"
            ? `${subjectLabel(confirm.app)} will be marked as Withdrawn and the recruiter will stop considering it. You can't re-apply to this drive afterwards.`
            : `${confirm ? subjectLabel(confirm.app) : "This entry"} will be removed from your tracker, including its notes and timeline.`
        }
        confirmLabel={confirm?.kind === "withdraw" ? "Withdraw" : "Remove"}
        loading={working}
        onConfirm={runConfirmed}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
