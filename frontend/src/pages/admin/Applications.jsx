import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ClipboardCheck, FilterX, Info, PencilLine } from "lucide-react";
import Avatar from "../../components/Avatar";
import { ApplicationStatusBadge } from "../../components/Badges";
import CompanyLogo from "../../components/CompanyLogo";
import DataTable from "../../components/DataTable";
import ErrorState from "../../components/ErrorState";
import FilterDropdown from "../../components/FilterDropdown";
import PageHeader from "../../components/PageHeader";
import SearchBar from "../../components/SearchBar";
import ApplicationStatusDrawer from "../../components/admin/ApplicationStatusDrawer";
import useApi from "../../hooks/useApi";
import { getAdminApplications, jobsAdmin } from "../../services/adminService";
import { recruiterTransitions, roundName } from "../../utils/applicationWorkflow";
import { relativeTime } from "../../utils/dates";
import { formatDate } from "../../utils/format";

const LIMIT = 20;
// Saved rows are private shortlists and never reach the recruiter
const STATUS_OPTIONS = ["Applied", "Shortlisted", "Interview", "Selected", "Rejected", "Withdrawn"];

const roundLabel = (a) => {
  if (a.applicationStatus !== "Interview" && a.applicationStatus !== "Rejected") return "";
  const n = roundName(a.job?.rounds, a.currentRound);
  if (n) return `Round ${a.currentRound + 1}: ${n}`;
  return a.applicationStatus === "Interview" && Number.isInteger(a.currentRound) ? `Round ${a.currentRound + 1}` : "";
};

/** Recruiter pipeline: every student application (except private "Saved" rows), with status updates. */
export default function AdminApplications() {
  const [searchParams, setSearchParams] = useSearchParams();
  const job = searchParams.get("job") || "";
  const status = searchParams.get("status") || "";
  const q = searchParams.get("q") || "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const [searchKey, setSearchKey] = useState(0);
  const [editingId, setEditingId] = useState(null);

  const setParam = (changes) => {
    const next = { job, status, q, page: "1", ...changes };
    const clean = Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== "" && !(k === "page" && v === "1")));
    setSearchParams(clean, { replace: true });
  };

  const jobsQ = useApi(() => jobsAdmin.list({ status: "all", limit: 100, page: 1 }), []);
  const listQ = useApi(() => getAdminApplications({ job, status, q, page, limit: LIMIT }), [job, status, q, page]);

  const jobOptions = useMemo(
    () => (jobsQ.data?.items || []).map((j) => ({ value: j._id, label: `${j.company} — ${j.title}` })),
    [jobsQ.data]
  );
  const rows = listQ.data?.items || [];
  const meta = listQ.data?.meta || { total: 0, page, limit: LIMIT };
  const editing = rows.find((r) => r._id === editingId) || null;
  const filtered = !!(job || status || q);
  const jobName = jobOptions.find((o) => o.value === job)?.label;

  const onUpdated = (updated) => {
    listQ.setData((d) =>
      d ? { ...d, items: d.items.map((r) => (r._id === updated._id ? { ...r, ...updated, user: updated.user || r.user, job: updated.job && typeof updated.job === "object" ? updated.job : r.job } : r)) } : d
    );
    setEditingId(null);
    listQ.refetch();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Placements"
        title="Applications"
        icon={ClipboardCheck}
        description="Review student applications to your sample drives and move them through shortlisting, interview rounds and the final decision."
      />
      <p className="flex items-start gap-2 rounded-xl border border-lavender-200 bg-lavender-50 px-4 py-3 text-sm text-lavender-700">
        <Info aria-hidden="true" size={17} className="mt-0.5 shrink-0" />
        Status changes appear instantly in the student's tracker, timeline and notifications. Saved (not yet applied) entries are private to students and aren't listed.
      </p>

      <section aria-label="Filters" className="card p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1.4fr)_minmax(0,1fr)] md:items-end">
          <div>
            <span className="label">Search</span>
            <SearchBar key={searchKey} label="Search applications" placeholder="Student name, email, company or role…" value={q} onSearch={(v) => setParam({ q: v })} />
          </div>
          <FilterDropdown label="Job" value={job} onChange={(v) => setParam({ job: v })} options={job && !jobName ? [{ value: job, label: "Selected job" }, ...jobOptions] : jobOptions} allLabel="All jobs" />
          <FilterDropdown label="Status" value={status} onChange={(v) => setParam({ status: v })} options={STATUS_OPTIONS} allLabel="All statuses" />
        </div>
        {filtered && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <p className="text-sm text-ink-subtle" aria-live="polite">
              <span className="font-semibold tabular-nums text-ink">{meta.total ?? rows.length}</span> matching application{meta.total === 1 ? "" : "s"}
            </p>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={() => {
                setSearchParams({}, { replace: true });
                setSearchKey((k) => k + 1);
              }}
            >
              <FilterX aria-hidden="true" size={14} /> Clear filters
            </button>
          </div>
        )}
      </section>

      {listQ.error ? (
        <ErrorState message={listQ.error.message} onRetry={listQ.refetch} />
      ) : (
        <DataTable
          caption="Student applications"
          loading={listQ.loading && !listQ.data}
          rows={rows}
          minWidth={980}
          emptyIcon={ClipboardCheck}
          emptyTitle={filtered ? "No applications match these filters" : "No applications yet"}
          emptyDescription={filtered ? "Try another job, status or search term." : "When students apply to your sample drives, they'll appear here for review."}
          pagination={{ page: meta.page || page, limit: meta.limit || LIMIT, total: meta.total || 0, onPageChange: (p) => setParam({ page: String(p) }) }}
          columns={[
            {
              key: "student",
              header: "Student",
              render: (a) => (
                <div className="flex min-w-[180px] items-center gap-3">
                  <Avatar user={a.user} size={32} ring={false} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{a.user?.name || "Deleted user"}</p>
                    <p className="truncate text-xs text-ink-subtle">{a.user?.email}</p>
                  </div>
                </div>
              ),
            },
            {
              key: "job",
              header: "Job",
              render: (a) => (
                <div className="flex min-w-[200px] items-center gap-3">
                  <CompanyLogo name={a.job?.company || "?"} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{a.job?.title || "Removed job"}</p>
                    <p className="truncate text-xs text-ink-subtle">{a.job?.company}</p>
                  </div>
                </div>
              ),
            },
            { key: "status", header: "Status", render: (a) => <ApplicationStatusBadge status={a.applicationStatus} /> },
            { key: "round", header: "Round", render: (a) => <span className="whitespace-nowrap text-ink-muted">{roundLabel(a) || "—"}</span> },
            { key: "applied", header: "Applied", render: (a) => <span className="whitespace-nowrap text-ink-subtle">{a.appliedAt ? formatDate(a.appliedAt) : "—"}</span> },
            {
              key: "updated",
              header: "Updated",
              render: (a) => (
                <span className="whitespace-nowrap text-ink-subtle" title={formatDate(a.updatedAt)}>
                  {relativeTime(a.updatedAt) || "—"}
                </span>
              ),
            },
            {
              key: "actions",
              header: <span className="sr-only">Actions</span>,
              className: "w-px whitespace-nowrap text-right",
              render: (a) => {
                const none = recruiterTransitions(a).length === 0;
                return (
                  <button
                    type="button"
                    className={none ? "btn-ghost btn-sm" : "btn-secondary btn-sm"}
                    onClick={() => setEditingId(a._id)}
                    aria-label={`${none ? "View" : "Update status"}: ${a.user?.name || "student"} — ${a.job?.title || "job"}`}
                  >
                    <PencilLine aria-hidden="true" size={13} /> {none ? "View" : "Update status"}
                  </button>
                );
              },
            },
          ]}
        />
      )}

      <ApplicationStatusDrawer application={editing} open={!!editing} onClose={() => setEditingId(null)} onUpdated={onUpdated} />
    </div>
  );
}
