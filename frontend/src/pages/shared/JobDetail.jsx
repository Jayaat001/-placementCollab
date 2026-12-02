import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  IndianRupee,
  Info,
  Kanban,
  ListChecks,
  Lock,
  MapPin,
  Plus,
  Send,
  Undo2,
  Users,
} from "lucide-react";
import ConfirmDialog from "../../components/ConfirmDialog";
import ApplicationTimeline from "../../components/applications/ApplicationTimeline";
import NextStepsCard from "../../components/applications/NextStepsCard";
import SelectionStepper from "../../components/applications/SelectionStepper";
import CompanyLogo from "../../components/CompanyLogo";
import DeadlinePill from "../../components/DeadlinePill";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import { ApplicationStatusBadge, JobTypeBadge, SampleBadge } from "../../components/Badges";
import Spinner, { Skeleton } from "../../components/Spinner";
import { toast } from "../../components/Toast";
import JobCard from "../../components/jobs/JobCard";
import { useAuth } from "../../context/AuthContext";
import useApi from "../../hooks/useApi";
import useJobBookmark from "../../hooks/useJobBookmark";
import { getJob } from "../../services/jobService";
import { applyApplication, createApplication, deleteApplication, getApplications, withdrawApplication } from "../../services/placementService";
import { isJobOpen, studentActions } from "../../utils/applicationWorkflow";
import { getNextSteps } from "../../utils/nextSteps";
import { deadlineInfo } from "../../utils/dates";
import { formatDate } from "../../utils/format";

function Section({ title, icon: Icon, children }) {
  return (
    <section className="card p-5 sm:p-6" aria-labelledby={`sec-${title}`}>
      <h2 id={`sec-${title}`} className="section-title mb-4 flex items-center gap-2">
        {Icon && <Icon aria-hidden="true" size={17} className="text-primary" />}
        {title}
      </h2>
      {children}
    </section>
  );
}

function Fact({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 py-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-ink-subtle ring-1 ring-inset ring-line">
        <Icon aria-hidden="true" size={15} />
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-ink-subtle">{label}</dt>
        <dd className="mt-0.5 text-sm font-semibold text-ink">{children}</dd>
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading job details">
      <div className="card flex gap-4 p-6">
        <Skeleton className="h-16 w-16 rounded-2xl" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-5 w-2/3" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="card space-y-3 p-6">
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
          <Skeleton className="h-3 w-4/6" />
        </div>
        <div className="card space-y-3 p-6">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    </div>
  );
}

/** Primary call-to-action area for the header: save/apply/withdraw (students) or bookmark-only (general users). */
function JobActions({ job, role, onAction, busy, onBookmark, bookmarkBusy }) {
  const closed = !isJobOpen(job);
  const status = job.application?.applicationStatus;
  const isStudent = role === "student";
  const bookmarkBtn = isStudent ? (
    <button
      type="button"
      className={`btn-icon h-10 w-10 border border-line-strong bg-white shadow-xs ${job.bookmarked ? "text-primary" : ""}`}
      onClick={onBookmark}
      disabled={bookmarkBusy}
      aria-pressed={!!job.bookmarked}
      aria-label={job.bookmarked ? "Remove bookmark" : "Bookmark"}
      title={job.bookmarked ? "Bookmarked" : "Bookmark"}
    >
      {job.bookmarked ? <BookmarkCheck aria-hidden="true" size={17} /> : <Bookmark aria-hidden="true" size={17} />}
    </button>
  ) : (
    <button
      type="button"
      className={`btn-secondary ${job.bookmarked ? "border-primary-200 bg-primary-50 text-primary-700 hover:bg-primary-50" : ""}`}
      onClick={onBookmark}
      disabled={bookmarkBusy}
      aria-pressed={!!job.bookmarked}
    >
      {job.bookmarked ? <BookmarkCheck aria-hidden="true" size={16} /> : <Bookmark aria-hidden="true" size={16} />}
      {job.bookmarked ? "Saved" : "Save"}
    </button>
  );
  if (!isStudent) return <div className="flex flex-wrap gap-2">{bookmarkBtn}</div>;

  if (status) {
    const acts = studentActions({ applicationStatus: status, job });
    return (
      <div className="flex flex-col items-start gap-1.5 sm:items-end">
        <div className="flex flex-wrap items-center gap-2">
          {bookmarkBtn}
          {acts.canWithdraw && (
            <button type="button" className="btn-secondary" onClick={() => onAction("withdraw")} disabled={busy}>
              <Undo2 aria-hidden="true" size={16} /> Withdraw
            </button>
          )}
          {acts.canApply ? (
            <button type="button" className="btn-primary" onClick={() => onAction("apply")} disabled={busy || closed} aria-describedby={closed ? "apply-closed-reason" : undefined}>
              {busy ? <Spinner size={15} label="Applying" className="[&_svg]:text-white" /> : closed ? <Lock aria-hidden="true" size={16} /> : <Send aria-hidden="true" size={16} />}
              {closed ? "Applications closed" : "Apply now"}
            </button>
          ) : (
            <Link to="/student/applications" className="btn-primary">
              <Kanban aria-hidden="true" size={16} /> View in tracker
            </Link>
          )}
        </div>
        {acts.canApply && closed && (
          <p id="apply-closed-reason" className="text-xs text-ink-subtle">
            The deadline for this drive has passed.
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="flex flex-col items-start gap-1.5 sm:items-end">
      <div className="flex flex-wrap gap-2">
        {bookmarkBtn}
        <button type="button" className="btn-secondary" onClick={() => onAction("save")} disabled={closed || busy} aria-describedby={closed ? "apply-closed-reason" : undefined}>
          <Plus aria-hidden="true" size={16} /> Save
        </button>
        <button type="button" className="btn-primary" onClick={() => onAction("apply")} disabled={closed || busy} aria-describedby={closed ? "apply-closed-reason" : undefined}>
          {busy ? <Spinner size={15} label="Applying" className="[&_svg]:text-white" /> : closed ? <Lock aria-hidden="true" size={16} /> : <Send aria-hidden="true" size={16} />}
          {closed ? "Applications closed" : "Apply now"}
        </button>
      </div>
      {closed && (
        <p id="apply-closed-reason" className="text-xs text-ink-subtle">
          The deadline for this drive has passed.
        </p>
      )}
    </div>
  );
}

export default function JobDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const role = user?.role;
  const basePath = `/${role}/jobs`;
  const { data: job, setData, loading, error, refetch } = useApi(() => getJob(id), [id]);
  const isStudent = role === "student";
  const [busy, setBusyAction] = useState(false);
  const [confirm, setConfirm] = useState(null); // "withdraw" | "remove"
  const [working, setWorking] = useState(false);
  const appId = job?.application?._id;
  // Full tracker row (timeline + recruiter messages) for this job's application
  const fullQ = useApi(
    async () => {
      const list = await getApplications();
      return (Array.isArray(list) ? list : []).find((a) => a._id === appId || a.job?._id === id) || null;
    },
    [appId, id],
    { skip: !isStudent || !appId }
  );
  const { busy: bmBusy, toggle } = useJobBookmark((jobId, bookmarked) =>
    setData((j) => {
      if (!j) return j;
      if (j._id === jobId) return { ...j, bookmarked };
      return { ...j, similar: (j.similar || []).map((s) => (s._id === jobId ? { ...s, bookmarked } : s)) };
    })
  );

  if (loading && !job) return <DetailSkeleton />;
  if (error) {
    return error.status === 404 ? (
      <EmptyState
        title="This opportunity isn't available"
        description="It may have been removed or the link is incorrect."
        action={
          <Link to={basePath} className="btn-primary">
            Browse jobs & drives
          </Link>
        }
      />
    ) : (
      <ErrorState message={error.message} onRetry={refetch} />
    );
  }
  if (!job) return null;

  const setApplication = (row, fallbackStatus) => {
    if (!row || typeof row !== "object" || !row._id) {
      setData((j) => ({ ...j, application: j.application ? { ...j.application, applicationStatus: fallbackStatus } : j.application }));
      return;
    }
    setData((j) => ({
      ...j,
      application: { _id: row._id, applicationStatus: row.applicationStatus || fallbackStatus, currentRound: row.currentRound ?? null },
    }));
    fullQ.setData({ ...row, job: row.job && typeof row.job === "object" ? row.job : job });
  };

  const onAction = async (action) => {
    if (action === "withdraw" || action === "remove") {
      setConfirm(action);
      return;
    }
    setBusyAction(true);
    try {
      if (action === "apply" && job.application?._id) {
        setApplication(await applyApplication(job.application._id), "Applied");
        toast.success(`Applied to ${job.company}`);
      } else {
        const created = await createApplication({ jobId: job._id, action: action === "apply" ? "apply" : "save" });
        setData((j) => ({ ...j, applicantCount: (Number(j.applicantCount) || 0) + (action === "apply" ? 1 : 0) }));
        if (created && created._id) setApplication(created, action === "apply" ? "Applied" : "Saved");
        else setData((j) => ({ ...j, application: { _id: undefined, applicationStatus: action === "apply" ? "Applied" : "Saved", currentRound: null } }));
        toast.success(action === "apply" ? `Applied to ${job.company}` : "Saved to your applications");
      }
    } catch (err) {
      if (err.status === 409) {
        toast.error("This job is already in your applications");
        refetch();
      } else toast.error(err.message || "Couldn't update your application");
    } finally {
      setBusyAction(false);
    }
  };

  const runConfirmed = async () => {
    setWorking(true);
    try {
      if (confirm === "remove") {
        await deleteApplication(job.application._id);
        setData((j) => ({ ...j, application: null }));
        fullQ.setData(null);
        toast.success("Removed from your applications");
      } else {
        setApplication(await withdrawApplication(job.application._id), "Withdrawn");
        toast.success("Application withdrawn");
      }
      setConfirm(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setWorking(false);
    }
  };

  const trackedApp = job.application ? { ...(fullQ.data || {}), ...job.application, job } : null;
  const nextSteps = isStudent ? getNextSteps(trackedApp, job) : null;
  const showProgress = !!trackedApp && trackedApp.applicationStatus !== "Saved";

  const elig = job.eligibility || {};
  const branches = Array.isArray(elig.branches) ? elig.branches : [];
  const batches = Array.isArray(elig.batches) ? elig.batches : [];
  const skills = Array.isArray(job.skills) ? job.skills : [];
  const responsibilities = Array.isArray(job.responsibilities) ? job.responsibilities : [];
  const rounds = Array.isArray(job.rounds) ? job.rounds : [];
  const similar = Array.isArray(job.similar) ? job.similar : [];
  const dl = deadlineInfo(job.deadline, { closed: job.status === "closed" });

  return (
    <div className="space-y-6">
      <Link to={basePath} className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-ink-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <ArrowLeft aria-hidden="true" size={15} /> All jobs & drives
      </Link>

      <header className="card overflow-hidden">
        <div className="h-16 bg-gradient-to-r from-navy to-navy-600 sm:h-20" aria-hidden="true">
          <div className="bg-grid-dark h-full w-full" />
        </div>
        <div className="flex flex-col gap-5 px-5 pb-5 sm:px-6 sm:pb-6 md:flex-row md:items-end md:justify-between">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
            <CompanyLogo name={job.company} size="xl" className="-mt-8 ring-4 ring-white" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink-subtle">{job.company}</p>
              <h1 className="text-2xl font-semibold tracking-heading text-ink sm:text-[26px]">{job.title}</h1>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <JobTypeBadge type={job.type} />
                <span className="chip">
                  <MapPin aria-hidden="true" size={12} /> {job.location || "Location TBA"}
                </span>
                {job.workMode && job.workMode !== job.location && <span className="chip">{job.workMode}</span>}
                {job.isSample && <SampleBadge />}
                {job.application && <ApplicationStatusBadge status={job.application.applicationStatus} prefix="Your application" />}
              </div>
            </div>
          </div>
          <JobActions job={job} role={role} onAction={onAction} busy={busy} onBookmark={() => toggle(job)} bookmarkBusy={bmBusy[job._id]} />
        </div>
      </header>

      <p className="flex items-start gap-2.5 rounded-xl border border-lavender-200 bg-lavender-50 px-4 py-3 text-sm text-lavender-700">
        <Info aria-hidden="true" size={17} className="mt-0.5 shrink-0" />
        <span>
          Sample data: {job.company} is a fictional company and nothing is sent to a real employer.
          {role === "student" ? " Applying only updates your CareerPath tracker and the sample recruiter's view." : " Application tracking is available on student accounts."}
        </span>
      </p>

      {isStudent && (
        <NextStepsCard
          steps={nextSteps}
          busy={busy}
          onAction={onAction}
          disabledActions={dl.state === "closed" ? { apply: "Applications for this drive are closed", save: "Applications for this drive are closed" } : {}}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0 space-y-6">
          {showProgress && (
            <Section title="Your application" icon={Kanban}>
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.06em] text-ink-subtle">Selection progress</h3>
                  <SelectionStepper application={trackedApp} job={job} />
                </div>
                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.06em] text-ink-subtle">Timeline</h3>
                  {fullQ.loading && !fullQ.data ? (
                    <div className="space-y-2" role="status" aria-label="Loading timeline">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  ) : fullQ.error ? (
                    <p className="text-sm text-ink-subtle">
                      Couldn't load the timeline.{" "}
                      <button type="button" className="link" onClick={fullQ.refetch}>
                        Try again
                      </button>
                    </p>
                  ) : (
                    <ApplicationTimeline application={trackedApp} job={job} />
                  )}
                </div>
              </div>
            </Section>
          )}
          <Section title="About the role">
            <p className="whitespace-pre-line text-[15px] leading-7 text-ink-muted">{job.description || "The company hasn't added a description for this role yet."}</p>
          </Section>

          {responsibilities.length > 0 && (
            <Section title="Responsibilities" icon={CheckCircle2}>
              <ul className="space-y-2.5">
                {responsibilities.map((r) => (
                  <li key={r} className="flex items-start gap-2.5 text-[15px] leading-6 text-ink-muted">
                    <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    {r}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Eligibility" icon={GraduationCap}>
            <dl className="grid gap-4 sm:grid-cols-3">
              <div className="panel-muted p-4">
                <dt className="text-xs font-medium text-ink-subtle">Branches</dt>
                <dd className="mt-1.5 flex flex-wrap gap-1.5">
                  {branches.length ? branches.map((b) => <span key={b} className="chip bg-white ring-1 ring-inset ring-line">{b}</span>) : <span className="text-sm font-semibold text-ink">All branches</span>}
                </dd>
              </div>
              <div className="panel-muted p-4">
                <dt className="text-xs font-medium text-ink-subtle">Minimum CGPA</dt>
                <dd className="stat-value mt-1 text-xl">{elig.minCgpa ? Number(elig.minCgpa).toFixed(1) : "No cut-off"}</dd>
              </div>
              <div className="panel-muted p-4">
                <dt className="text-xs font-medium text-ink-subtle">Batches</dt>
                <dd className="mt-1 text-sm font-semibold tabular-nums text-ink">{batches.length ? batches.join(", ") : "Any batch"}</dd>
              </div>
            </dl>
          </Section>

          {skills.length > 0 && (
            <Section title="Skills">
              <ul className="flex flex-wrap gap-2" aria-label="Required skills">
                {skills.map((s) => (
                  <li key={s} className="rounded-lg bg-primary-50 px-2.5 py-1 text-[13px] font-medium text-primary-700 ring-1 ring-inset ring-primary-100">
                    {s}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Selection process" icon={ListChecks}>
            {rounds.length === 0 ? (
              <p className="text-sm text-ink-subtle">The selection rounds will be shared closer to the drive date.</p>
            ) : (
              <ol className="relative" aria-label="Selection rounds">
                {rounds.map((r, i) => (
                  <li key={`${r}-${i}`} className="relative flex gap-4 pb-5 last:pb-0">
                    {i < rounds.length - 1 && <span aria-hidden="true" className="absolute left-[15px] top-8 h-[calc(100%-2rem)] w-px bg-line-strong" />}
                    <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold tabular-nums text-primary ring-2 ring-primary-200">
                      {i + 1}
                    </span>
                    <div className="pt-1">
                      <p className="text-[15px] font-semibold text-ink">{r}</p>
                      <p className="text-xs text-ink-subtle">Round {i + 1} of {rounds.length}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24" aria-label="Key facts">
          <div className="card p-5">
            <h2 className="section-title">Key facts</h2>
            <dl className="mt-1 divide-y divide-line">
              <Fact icon={IndianRupee} label={job.type === "Full-time" ? "CTC" : "Stipend / CTC"}>
                <span className="tabular-nums">{job.ctc || "Not disclosed"}</span>
              </Fact>
              <Fact icon={Users} label="Openings">
                <span className="tabular-nums">{job.openings ?? "—"}</span>
              </Fact>
              <Fact icon={Clock} label="Application deadline">
                <span className="block">{formatDate(job.deadline, { day: "numeric", month: "short", year: "numeric" })}</span>
                <span className="mt-1.5 block">
                  <DeadlinePill deadline={job.deadline} status={job.status} />
                </span>
              </Fact>
              <Fact icon={CalendarDays} label="Drive date">
                {job.driveDate ? formatDate(job.driveDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "To be announced"}
              </Fact>
              <Fact icon={Users} label="Applicants on CareerPath">
                <span className="tabular-nums">{job.applicantCount ?? 0}</span>
              </Fact>
            </dl>
            {role === "student" && !job.application && dl.state !== "closed" && (
              <button type="button" className="btn-soft mt-3 w-full" onClick={() => onAction("apply")} disabled={busy}>
                <Send aria-hidden="true" size={16} /> Apply to this drive
              </button>
            )}
            {role === "student" && job.application && (
              <Link to="/student/applications" className="btn-soft mt-3 w-full">
                Open my tracker <ArrowRight aria-hidden="true" size={15} />
              </Link>
            )}
          </div>
        </aside>
      </div>

      <section aria-labelledby="similar-heading">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="similar-heading" className="text-lg font-semibold tracking-tight">
            Similar opportunities
          </h2>
          <Link to={basePath} className="link text-sm">
            View all
          </Link>
        </div>
        {similar.length === 0 ? (
          <EmptyState compact title="No similar open roles right now" description="Browse the full board to find other drives." />
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {similar.map((s) => (
              <li key={s._id}>
                <JobCard job={s} basePath={basePath} compact onToggleBookmark={toggle} bookmarkBusy={bmBusy[s._id]} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={!!confirm}
        title={confirm === "withdraw" ? "Withdraw your application?" : "Remove from your applications?"}
        message={
          confirm === "withdraw"
            ? `Your application to ${job.company} will be marked as Withdrawn and the recruiter will stop considering it.`
            : `${job.title} at ${job.company} will be removed from your tracker, including its notes and timeline.`
        }
        confirmLabel={confirm === "withdraw" ? "Withdraw" : "Remove"}
        loading={working}
        onConfirm={runConfirmed}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
