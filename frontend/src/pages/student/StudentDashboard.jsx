import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, Award, BookOpen, Briefcase, Clock, Code2, FileText, MessagesSquare, Target } from "lucide-react";
import ChartCard from "../../components/ChartCard";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import PageHeader from "../../components/PageHeader";
import ProgressBar from "../../components/ProgressBar";
import StatCard from "../../components/StatCard";
import { PageLoader } from "../../components/Spinner";
import { CHART, SERIES } from "../../config/chartTheme";
import { useAuth } from "../../context/AuthContext";
import useApi from "../../hooks/useApi";
import { getStudentDashboard } from "../../services/dashboardService";
import { activityLabel, formatDateTime, percent } from "../../utils/format";

const readinessLabel = (r) => (r >= 75 ? "Placement ready" : r >= 50 ? "Getting there" : r >= 25 ? "Building momentum" : "Just getting started");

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
  const readiness = Number(d.readiness) || 0;
  const weekly = Array.isArray(d.weeklyActivity) ? d.weeklyActivity : [];
  const weeklyTotal = weekly.reduce((s, w) => s + (Number(w.count) || 0), 0);
  const recent = Array.isArray(d.recentActivity) ? d.recentActivity : [];
  const nextSteps = Array.isArray(d.nextSteps) ? d.nextSteps : [];

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Student dashboard" title={`Welcome back, ${firstName}`} description="Here's where your preparation stands today." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Code2} label="DSA questions solved" value={`${dsa.solved} / ${dsa.total}`} hint={`${percent(dsa.solved, dsa.total)}% of the question bank`}>
          <ProgressBar value={dsa.solved} max={dsa.total || 1} showValue={false} label="DSA progress" size="sm" />
        </StatCard>
        <StatCard icon={MessagesSquare} tone="lavender" label="Interview prep completed" value={`${percent(interview.completed, interview.total)}%`} hint={`${interview.completed} of ${interview.total} questions`}>
          <ProgressBar value={interview.completed} max={interview.total || 1} showValue={false} label="Interview progress" size="sm" color="lavender" />
        </StatCard>
        <StatCard icon={FileText} tone="amber" label="Resume completion" value={`${Number(d.resumeCompletion) || 0}%`} hint={d.resumeCompletion ? "Best of your saved resumes" : "No resume saved yet"}>
          <ProgressBar value={Number(d.resumeCompletion) || 0} showValue={false} label="Resume completion" size="sm" color="amber" />
        </StatCard>
        <StatCard icon={BookOpen} tone="green" label="Learning topics completed" value={`${learning.completed} / ${learning.total}`} hint={`${percent(learning.completed, learning.total)}% of learning topics`}>
          <ProgressBar value={learning.completed} max={learning.total || 1} showValue={false} label="Learning progress" size="sm" color="green" />
        </StatCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card-pad flex flex-col" aria-labelledby="readiness-heading">
          <div className="flex items-center gap-2">
            <Target aria-hidden="true" size={18} className="text-primary" />
            <h2 id="readiness-heading" className="section-title">
              Placement readiness
            </h2>
          </div>
          <div className="my-5 flex items-end gap-2">
            <span className="text-5xl font-extrabold tracking-tight text-ink">{readiness}%</span>
            <span className="mb-2 text-sm font-semibold text-primary">{readinessLabel(readiness)}</span>
          </div>
          <ProgressBar value={readiness} showValue={false} label="Placement readiness" />
          <p className="mt-4 text-xs text-ink-subtle">
            An indicative score weighted from DSA (35%), interview prep (25%), resume (20%) and learning (20%) progress. It is a guide, not a prediction.
          </p>
        </section>

        <ChartCard
          className="xl:col-span-2"
          title="Weekly learning activity"
          description="Actions logged per day over the last 7 days"
          isEmpty={weekly.length === 0 || weeklyTotal === 0}
          emptyMessage="No activity this week yet. Solve a question or complete a topic to see it here."
          table={{ columns: [{ key: "day", label: "Day" }, { key: "date", label: "Date" }, { key: "count", label: "Activities" }], rows: weekly }}
        >
          <ResponsiveContainer>
            <BarChart data={weekly} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={CHART.grid} />
              <XAxis dataKey="day" tickLine={false} axisLine={false} tick={CHART.tick} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={CHART.tick} />
              <Tooltip cursor={{ fill: "#EEF3FE" }} contentStyle={CHART.tooltipStyle} formatter={(v) => [v, "Activities"]} />
              <Bar dataKey="count" name="Activities" fill={SERIES[0]} radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card-pad" aria-labelledby="recent-heading">
          <h2 id="recent-heading" className="section-title mb-4">
            Recent activity
          </h2>
          {recent.length === 0 ? (
            <EmptyState icon={Clock} title="No activity yet" description="Your latest actions will show up here." />
          ) : (
            <ol className="space-y-3">
              {recent.map((a) => (
                <li key={a._id} className="flex items-start gap-3">
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />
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
        </section>

        <section className="card-pad" aria-labelledby="next-heading">
          <h2 id="next-heading" className="section-title mb-4">
            Suggested next steps
          </h2>
          {nextSteps.length === 0 ? (
            <EmptyState icon={Award} title="You're all caught up" description="Great work — keep practising to stay sharp." />
          ) : (
            <ul className="space-y-2">
              {nextSteps.map((s) => (
                <li key={`${s.label}-${s.link}`}>
                  <Link
                    to={s.link || "/student/dashboard"}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-ink transition-colors hover:border-primary hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {s.label}
                    <ArrowRight aria-hidden="true" size={16} className="text-primary" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link to="/student/placement" className="link mt-4 inline-flex items-center gap-1 text-sm">
            <Briefcase aria-hidden="true" size={15} /> Open placement tracker
          </Link>
        </section>
      </div>
    </div>
  );
}
