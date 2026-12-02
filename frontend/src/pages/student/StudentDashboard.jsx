import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, Award, BookOpen, Briefcase, CalendarClock, Clock, Code2, FileText, Inbox, MessagesSquare, Sparkles, Timer } from "lucide-react";
import { ApplicationStatusBadge } from "../../components/Badges";
import { APP_STATUS_STYLES } from "../../utils/statusStyles";
import ChartCard from "../../components/ChartCard";
import CompanyLogo from "../../components/CompanyLogo";
import DeadlinePill from "../../components/DeadlinePill";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import PageHeader from "../../components/PageHeader";
import ProgressBar from "../../components/ProgressBar";
import ScoreRing from "../../components/ScoreRing";
import StatCard from "../../components/StatCard";
import { PageLoader } from "../../components/Spinner";
import { CHART, SERIES } from "../../config/chartTheme";
import { useAuth } from "../../context/AuthContext";
import useApi from "../../hooks/useApi";
import { getStudentDashboard } from "../../services/dashboardService";
import { APPLICATION_STATUSES, activityLabel, formatDateTime, percent } from "../../utils/format";
import { relativeTime } from "../../utils/dates";

const readinessLabel = (r) => (r >= 75 ? "Placement ready" : r >= 50 ? "Getting there" : r >= 25 ? "Building momentum" : "Just getting started");

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

function Panel({ title, icon: Icon, action, children, className = "", id }) {
  return (
    <section className={`card flex flex-col p-5 sm:p-6 ${className}`} aria-labelledby={id}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={id} className="section-title flex items-center gap-2">
          {Icon && <Icon aria-hidden="true" size={17} className="text-primary" />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data, loading, error, refetch } = useApi(getStudentDashboard, []);
  const firstName = user?.name?.split(" ")[0] || "there";

  if (loading && !data) return <PageLoader label="Loading your dashboard" />;
  if (error) return <ErrorState message={error.message} onRetry={refetch} />;

  const d = data || {};
  const dsa = d.dsa || { solved: 0, total: 0 };
  const interview = d.interview || { completed: 0, total: 0 };
  const learning = d.learning || { completed: 0, total: 0 };
  const resume = Number(d.resumeCompletion) || 0;
  const readiness = Number(d.readiness) || 0;
  const weekly = Array.isArray(d.weeklyActivity) ? d.weeklyActivity : [];
  const weeklyTotal = weekly.reduce((s, w) => s + (Number(w.count) || 0), 0);
  const recent = Array.isArray(d.recentActivity) ? d.recentActivity : [];
  const nextSteps = Array.isArray(d.nextSteps) ? d.nextSteps : [];
  const deadlines = Array.isArray(d.upcomingDeadlines) ? d.upcomingDeadlines : [];
  const practice = d.practice || { attempts: 0, avgPercent: 0 };
  const placement = d.placement || { tracked: 0, byStatus: {} };
  const byStatus = placement.byStatus || {};
  const tracked = Number(placement.tracked) || 0;
  const updates = Array.isArray(d.recentUpdates) ? d.recentUpdates.slice(0, 5) : [];

  const breakdown = [
    { label: "DSA", weight: "35%", value: percent(dsa.solved, dsa.total), color: "primary" },
    { label: "Interview prep", weight: "25%", value: percent(interview.completed, interview.total), color: "lavender" },
    { label: "Resume", weight: "20%", value: resume, color: "amber" },
    { label: "Learning", weight: "20%", value: percent(learning.completed, learning.total), color: "green" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={greeting()}
        title={`Welcome back, ${firstName}`}
        description="Here's where your preparation stands today."
        actions={
          <>
            <Link to="/student/practice" className="btn-secondary">
              <Timer aria-hidden="true" size={16} /> Practice test
            </Link>
            <Link to="/student/jobs" className="btn-primary">
              <Briefcase aria-hidden="true" size={16} /> Browse jobs
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Code2} label="DSA questions solved" value={`${dsa.solved} / ${dsa.total}`} hint={`${percent(dsa.solved, dsa.total)}% of the question bank`}>
          <ProgressBar value={dsa.solved} max={dsa.total || 1} showValue={false} hideLabel label="DSA progress" size="sm" />
        </StatCard>
        <StatCard icon={MessagesSquare} tone="lavender" label="Interview prep completed" value={`${percent(interview.completed, interview.total)}%`} hint={`${interview.completed} of ${interview.total} questions`}>
          <ProgressBar value={interview.completed} max={interview.total || 1} showValue={false} hideLabel label="Interview progress" size="sm" color="lavender" />
        </StatCard>
        <StatCard icon={FileText} tone="amber" label="Resume completion" value={`${resume}%`} hint={resume ? "Best of your saved resumes" : "No resume saved yet"}>
          <ProgressBar value={resume} showValue={false} hideLabel label="Resume completion" size="sm" color="amber" />
        </StatCard>
        <StatCard icon={BookOpen} tone="green" label="Learning topics completed" value={`${learning.completed} / ${learning.total}`} hint={`${percent(learning.completed, learning.total)}% of learning topics`}>
          <ProgressBar value={learning.completed} max={learning.total || 1} showValue={false} hideLabel label="Learning progress" size="sm" color="green" />
        </StatCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card flex flex-col p-5 sm:p-6" aria-labelledby="readiness-heading">
          <h2 id="readiness-heading" className="section-title flex items-center gap-2">
            <Sparkles aria-hidden="true" size={17} className="text-primary" />
            Placement readiness
          </h2>
          <div className="my-5 flex items-center gap-5">
            <ScoreRing value={readiness} size={104} stroke={9} label="Placement readiness" color="#2554E8" />
            <div>
              <p className="text-lg font-semibold tracking-tight text-ink">{readinessLabel(readiness)}</p>
              <p className="mt-1 text-xs leading-5 text-ink-subtle">Weighted from your DSA, interview, resume and learning progress.</p>
            </div>
          </div>
          <ul className="space-y-3" aria-label="Readiness breakdown">
            {breakdown.map((b) => (
              <li key={b.label}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-ink-muted">
                    {b.label} <span className="text-ink-faint">· {b.weight}</span>
                  </span>
                  <span className="font-semibold tabular-nums text-ink-muted">{b.value}</span>
                </div>
                <ProgressBar value={b.value} showValue={false} hideLabel label={`${b.label} share`} size="sm" color={b.color} />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-ink-subtle">An indicative score, not a prediction.</p>
        </section>

        <ChartCard
          className="xl:col-span-2"
          title="Weekly learning activity"
          description={weeklyTotal ? `${weeklyTotal} actions logged over the last 7 days` : "Actions logged per day over the last 7 days"}
          isEmpty={weekly.length === 0 || weeklyTotal === 0}
          emptyMessage="No activity this week yet. Solve a question or complete a topic to see it here."
          table={{ columns: [{ key: "day", label: "Day" }, { key: "date", label: "Date" }, { key: "count", label: "Activities" }], rows: weekly }}
          height={280}
        >
          <ResponsiveContainer>
            <BarChart data={weekly} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={CHART.grid} />
              <XAxis dataKey="day" tickLine={false} axisLine={false} tick={CHART.tick} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={CHART.tick} />
              <Tooltip cursor={{ fill: "#EEF3FE" }} contentStyle={CHART.tooltipStyle} formatter={(v) => [v, "Activities"]} />
              <Bar dataKey="count" name="Activities" fill={SERIES[0]} radius={[5, 5, 0, 0]} maxBarSize={38} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel
          id="deadlines-heading"
          title="Upcoming deadlines"
          icon={CalendarClock}
          className="xl:col-span-2"
          action={
            <Link to="/student/jobs" className="link text-sm">
              All jobs
            </Link>
          }
        >
          {deadlines.length === 0 ? (
            <EmptyState compact icon={CalendarClock} title="No deadlines coming up" description="Open drives closing soon will appear here." action={<Link to="/student/jobs" className="btn-secondary btn-sm">Browse jobs & drives</Link>} />
          ) : (
            <ul className="-mx-2 divide-y divide-line">
              {deadlines.map((job) => (
                <li key={job._id}>
                  <Link
                    to={`/student/jobs/${job._id}`}
                    className="flex flex-col gap-2 rounded-lg px-2 py-3 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex-row sm:items-center"
                  >
                    <span className="flex min-w-0 flex-1 items-center gap-3">
                      <CompanyLogo name={job.company} size="sm" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-ink">{job.title}</span>
                        <span className="block truncate text-xs text-ink-subtle">
                          {job.company} · {job.location}
                          {job.ctc ? ` · ${job.ctc}` : ""}
                        </span>
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-wrap items-center gap-1.5 pl-11 sm:pl-0">
                      {job.application ? <ApplicationStatusBadge status={job.application.applicationStatus} /> : <span className="chip">Not tracked</span>}
                      <DeadlinePill deadline={job.deadline} status={job.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-auto pt-4">
            <div className="rounded-xl bg-slate-50 p-4 ring-1 ring-inset ring-line">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">Application pipeline</span>
                <Link to="/student/applications" className="link">
                  {tracked} tracked
                </Link>
              </div>
              <div className="flex h-2 overflow-hidden rounded-full bg-slate-200/80" aria-hidden="true">
                {tracked > 0 &&
                  APPLICATION_STATUSES.map((s) =>
                    byStatus[s] ? <span key={s} className={APP_STATUS_STYLES[s].bar || APP_STATUS_STYLES[s].dot} style={{ width: `${(byStatus[s] / tracked) * 100}%` }} /> : null
                  )}
              </div>
              <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-subtle" aria-label="Applications by status">
                {APPLICATION_STATUSES.map((s) => (
                  <li key={s} className="flex items-center gap-1.5">
                    <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${APP_STATUS_STYLES[s].dot}`} />
                    {s} <span className="font-semibold tabular-nums text-ink">{Number(byStatus[s]) || 0}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Panel>

        <Panel
          id="practice-heading"
          title="Practice performance"
          icon={Timer}
          action={
            <Link to="/student/practice" className="link text-sm">
              Open
            </Link>
          }
        >
          {Number(practice.attempts) > 0 ? (
            <div className="flex flex-1 flex-col">
              <div className="flex items-center gap-4">
                <ScoreRing value={practice.avgPercent} size={84} stroke={8} label="Average practice score" sublabel="avg" />
                <div>
                  <p className="stat-value text-2xl">{practice.attempts}</p>
                  <p className="text-xs text-ink-subtle">test{Number(practice.attempts) === 1 ? "" : "s"} completed</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-ink-muted">
                {Number(practice.avgPercent) >= 70
                  ? "Strong accuracy — try a harder set or a timed retake to build speed."
                  : "Review the explanations on your last attempt, then retake the set to lift your average."}
              </p>
              <Link to="/student/practice" className="btn-soft mt-auto w-full">
                Take another test <ArrowRight aria-hidden="true" size={15} />
              </Link>
            </div>
          ) : (
            <EmptyState compact icon={Timer} title="No practice tests yet" description="Timed aptitude, reasoning and verbal sets with instant explanations." action={<Link to="/student/practice" className="btn-primary btn-sm">Start a test</Link>} />
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Panel
          id="updates-heading"
          title="Application updates"
          icon={Inbox}
          className="lg:col-span-2 xl:col-span-1"
          action={
            <Link to="/student/applications" className="link text-sm">
              Tracker
            </Link>
          }
        >
          {updates.length === 0 ? (
            <EmptyState compact icon={Inbox} title="No recruiter updates yet" description="When a recruiter shortlists you or schedules a round, it will show up here." />
          ) : (
            <ul className="-mx-2 divide-y divide-line" aria-label="Recent application updates">
              {updates.map((u, i) => (
                <li key={`${u.applicationId}-${u.at}-${i}`}>
                  <Link
                    to={u.job?._id ? `/student/jobs/${u.job._id}` : "/student/applications"}
                    className="flex items-start gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <CompanyLogo name={u.job?.company || "?"} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="truncate text-sm font-semibold text-ink">{u.job?.company || "Application"}</span>
                        <ApplicationStatusBadge status={u.status} />
                      </span>
                      <span className="block truncate text-xs text-ink-subtle">
                        {u.job?.title}
                        {u.roundName ? ` · ${u.roundName}` : ""}
                      </span>
                      {u.message && <span className="mt-1 line-clamp-2 block text-xs leading-5 text-ink-muted">“{u.message}”</span>}
                      <span className="mt-0.5 block text-[11px] text-ink-faint">{relativeTime(u.at) || formatDateTime(u.at)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel id="recent-heading" title="Recent activity" icon={Clock}>
          {recent.length === 0 ? (
            <EmptyState compact icon={Clock} title="No activity yet" description="Your latest actions will show up here." />
          ) : (
            <ol className="relative space-y-4">
              {recent.map((a, i) => (
                <li key={a._id} className="relative flex items-start gap-3">
                  {i < recent.length - 1 && <span aria-hidden="true" className="absolute left-[4px] top-4 h-[calc(100%+0.25rem)] w-px bg-line" />}
                  <span className="relative mt-1.5 h-[9px] w-[9px] shrink-0 rounded-full bg-primary ring-[3px] ring-primary-50" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-sm text-ink">{activityLabel(a)}</p>
                    <p className="text-xs text-ink-subtle">
                      <time dateTime={a.timestamp}>{formatDateTime(a.timestamp)}</time>
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Panel>

        <Panel id="next-heading" title="Suggested next steps" icon={Award}>
          {nextSteps.length === 0 ? (
            <EmptyState compact icon={Award} title="You're all caught up" description="Great work — keep practising to stay sharp." />
          ) : (
            <ul className="space-y-2">
              {nextSteps.map((s, i) => (
                <li key={`${s.label}-${s.link}`}>
                  <Link
                    to={s.link || "/student/dashboard"}
                    className="group flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-sm font-medium text-ink transition-colors hover:border-primary-200 hover:bg-primary-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-semibold text-primary ring-1 ring-inset ring-primary-100">
                      {i + 1}
                    </span>
                    <span className="flex-1">{s.label}</span>
                    <ArrowRight aria-hidden="true" size={16} className="text-primary transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
