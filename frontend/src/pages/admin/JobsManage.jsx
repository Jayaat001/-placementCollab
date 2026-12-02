import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Briefcase, Info, PencilLine, Users } from "lucide-react";
import Avatar from "../../components/Avatar";
import { ApplicationStatusBadge, JobTypeBadge } from "../../components/Badges";
import { APP_STATUS_STYLES } from "../../utils/statusStyles";
import CompanyLogo from "../../components/CompanyLogo";
import DeadlinePill from "../../components/DeadlinePill";
import Drawer from "../../components/Drawer";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import PageHeader from "../../components/PageHeader";
import { Skeleton } from "../../components/Spinner";
import ApplicationStatusDrawer from "../../components/admin/ApplicationStatusDrawer";
import CrudManager from "../../components/admin/CrudManager";
import useApi from "../../hooks/useApi";
import { getJobApplicants, jobsAdmin } from "../../services/adminService";
import { recruiterTransitions, roundName } from "../../utils/applicationWorkflow";
import { JOB_TYPES, WORK_MODES, formatDate } from "../../utils/format";

const STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
];

const JOB_FIELDS = [
  { name: "basics", type: "section", label: "Role" },
  { name: "company", label: "Company", required: true, placeholder: "e.g. Northwind Labs" },
  { name: "title", label: "Job title", required: true, placeholder: "e.g. Associate Software Engineer" },
  { name: "type", label: "Type", type: "select", options: JOB_TYPES, required: true, default: "Full-time" },
  { name: "workMode", label: "Work mode", type: "select", options: WORK_MODES, required: true, default: "On-site" },
  { name: "location", label: "Location", required: true, placeholder: "e.g. Bengaluru" },
  { name: "openings", label: "Openings", type: "number", min: 0, step: 1 },
  { name: "ctc", label: "CTC (display)", placeholder: "₹6.5 LPA or ₹25,000/month" },
  { name: "ctcLpa", label: "CTC in LPA (for sorting)", type: "number", min: 0, step: 0.1, hint: "Annual value; internships: stipend × 12 ÷ 100000" },
  { name: "dates", type: "section", label: "Dates" },
  { name: "deadline", label: "Application deadline", type: "date", required: true },
  { name: "driveDate", label: "Drive date", type: "date", hint: "Optional" },
  { name: "elig", type: "section", label: "Eligibility" },
  { name: "eligibility.branches", label: "Eligible branches", type: "list", placeholder: "CSE, IT, ECE" },
  { name: "eligibility.minCgpa", label: "Minimum CGPA", type: "number", min: 0, max: 10, step: 0.1 },
  { name: "eligibility.batches", label: "Eligible batches", type: "list", numeric: true, placeholder: "2026, 2027" },
  { name: "details", type: "section", label: "Details" },
  { name: "skills", label: "Skills", type: "list", wide: true, placeholder: "JavaScript, React, SQL" },
  { name: "description", label: "About the role", type: "textarea" },
  { name: "responsibilities", label: "Responsibilities", type: "lines" },
  { name: "rounds", label: "Selection rounds", type: "lines", hint: "One round per line, in order" },
];

/** Contract checks beyond "required". */
const validateJob = (form) => {
  const e = {};
  const num = (v) => (v === "" || v == null ? null : Number(v));
  const cgpa = num(form["eligibility.minCgpa"]);
  if (cgpa !== null && (Number.isNaN(cgpa) || cgpa < 0 || cgpa > 10)) e["eligibility.minCgpa"] = "Minimum CGPA must be between 0 and 10";
  const openings = num(form.openings);
  if (openings !== null && (Number.isNaN(openings) || openings < 0 || !Number.isInteger(openings))) e.openings = "Openings must be a whole number of 0 or more";
  const ctcLpa = num(form.ctcLpa);
  if (ctcLpa !== null && (Number.isNaN(ctcLpa) || ctcLpa < 0)) e.ctcLpa = "CTC must be 0 or more";
  const batches = String(form["eligibility.batches"] || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (batches.some((b) => !/^\d{4}$/.test(b))) e["eligibility.batches"] = "Batches must be 4-digit years, e.g. 2026, 2027";
  if (form.driveDate && form.deadline && form.driveDate < form.deadline) e.driveDate = "Drive date should be after the deadline";
  return e;
};

const PIPELINE = ["Applied", "Shortlisted", "Interview", "Selected", "Rejected", "Withdrawn"];

function ApplicantsDrawer({ job, open, onClose, onUpdate, refreshKey }) {
  const q = useApi(() => getJobApplicants(job._id), [job._id, refreshKey]);
  const list = Array.isArray(q.data) ? q.data : [];
  const counts = PIPELINE.map((s) => ({ s, n: list.filter((a) => a.applicationStatus === s).length }));
  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="lg"
      title={job ? `Applicants for ${job.title}` : "Applicants"}
      header={
        job && (
          <div className="flex items-center gap-3">
            <CompanyLogo name={job.company} size="md" />
            <div className="min-w-0">
              <p className="truncate text-[17px] font-semibold text-ink">{job.title}</p>
              <p className="truncate text-sm text-ink-subtle">
                {job.company} · Applicants
              </p>
            </div>
          </div>
        )
      }
      footer={
        <>
          <span className="text-xs text-ink-subtle">Saved (not applied) entries stay private to students.</span>
          <Link to={`/admin/applications?job=${job._id}`} className="btn-secondary btn-sm">
            Open in Applications <ArrowRight aria-hidden="true" size={13} />
          </Link>
        </>
      }
    >
      {q.error ? (
        <ErrorState message={q.error.message} onRetry={q.refetch} />
      ) : q.loading && !q.data ? (
        <div className="space-y-3" role="status" aria-label="Loading applicants">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState icon={Users} title="No applicants yet" description="Students who apply to this drive will appear here." compact />
      ) : (
        <div className="space-y-5">
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label="Applicants by status">
            {counts.map(({ s, n }) => (
              <li key={s} className="rounded-lg border border-line bg-slate-50/70 px-2.5 py-2">
                <p className="flex items-center gap-1.5 truncate text-[10.5px] font-semibold uppercase tracking-wide text-ink-subtle">
                  <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${APP_STATUS_STYLES[s].dot}`} />
                  {s}
                </p>
                <p className="stat-value text-lg">{n}</p>
              </li>
            ))}
          </ul>
          <ul className="divide-y divide-line rounded-xl border border-line" aria-label="Applicants">
            {list.map((a) => {
              const round = a.applicationStatus === "Interview" || a.applicationStatus === "Rejected" ? roundName(job.rounds || a.job?.rounds, a.currentRound) : "";
              const none = recruiterTransitions({ ...a, job: a.job && a.job.rounds ? a.job : job }).length === 0;
              return (
                <li key={a._id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <Avatar user={a.user} size={36} ring={false} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{a.user?.name || "Deleted user"}</p>
                    <p className="truncate text-xs text-ink-subtle">{a.user?.email}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="flex flex-wrap items-center justify-end gap-1.5">
                      {round && <span className="chip">{round}</span>}
                      <ApplicationStatusBadge status={a.applicationStatus} />
                    </span>
                    <span className="text-[11px] text-ink-subtle">Updated {formatDate(a.updatedAt)}</span>
                  </div>
                  <button
                    type="button"
                    className={none ? "btn-ghost btn-sm" : "btn-secondary btn-sm"}
                    onClick={() => onUpdate({ ...a, job: a.job && typeof a.job === "object" && a.job.rounds ? a.job : { ...job, ...(a.job || {}) } })}
                    aria-label={`${none ? "View" : "Update status"}: ${a.user?.name || "student"}`}
                  >
                    <PencilLine aria-hidden="true" size={13} /> {none ? "View" : "Update"}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Drawer>
  );
}

export default function JobsManage() {
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Placements"
        title="Jobs & drives"
        description="Publish sample opportunities for students to explore and apply to, then review applicants and update their status."
      />
      <p className="flex items-start gap-2 rounded-xl border border-lavender-200 bg-lavender-50 px-4 py-3 text-sm text-lavender-700">
        <Info aria-hidden="true" size={17} className="mt-0.5 shrink-0" />
        Jobs are clearly labelled sample opportunities at fictional companies. Nothing is submitted to a real employer.
      </p>
      <CrudManager
        entityName="Job"
        service={jobsAdmin}
        emptyIcon={Briefcase}
        searchPlaceholder="Search by company, title or skill…"
        filters={[
          { name: "status", label: "Status", options: STATUS_OPTIONS, allLabel: "All statuses" },
          { name: "type", label: "Type", options: JOB_TYPES, allLabel: "All types" },
        ]}
        validate={validateJob}
        rowActions={(row) => (
          <button type="button" className="btn-icon" onClick={() => setViewing(row)} aria-label={`View applicants for ${row.title}`} title="View applicants">
            <Users aria-hidden="true" size={16} />
          </button>
        )}
        columns={[
          {
            key: "title",
            header: "Role",
            render: (r) => (
              <div className="flex min-w-[220px] items-center gap-3">
                <CompanyLogo name={r.company} size="sm" />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{r.title}</p>
                  <p className="truncate text-xs text-ink-subtle">{r.company}</p>
                </div>
              </div>
            ),
          },
          { key: "type", header: "Type", render: (r) => <JobTypeBadge type={r.type} /> },
          {
            key: "location",
            header: "Location",
            render: (r) => (
              <span className="whitespace-nowrap text-ink-muted">
                {r.location || "—"}
                {r.workMode && r.workMode !== r.location ? ` · ${r.workMode}` : ""}
              </span>
            ),
          },
          { key: "ctc", header: "CTC", className: "whitespace-nowrap tabular-nums", render: (r) => r.ctc || "—" },
          { key: "deadline", header: "Deadline", render: (r) => <DeadlinePill deadline={r.deadline} status={r.status} /> },
          { key: "applicantCount", header: "Applicants", className: "tabular-nums text-center", headerClassName: "text-center", render: (r) => r.applicantCount ?? 0 },
        ]}
        fields={JOB_FIELDS}
      />
      {viewing && (
        <ApplicantsDrawer
          key={viewing._id}
          job={viewing}
          open={!editing}
          refreshKey={refreshKey}
          onClose={() => setViewing(null)}
          onUpdate={(app) => setEditing(app)}
        />
      )}
      {/* The status drawer replaces the applicants list; closing it returns to the list */}
      <ApplicationStatusDrawer
        application={editing}
        open={!!editing}
        onClose={() => setEditing(null)}
        onUpdated={() => {
          setEditing(null);
          setRefreshKey((k) => k + 1);
        }}
      />
    </div>
  );
}
