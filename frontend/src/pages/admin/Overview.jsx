import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  ClipboardCheck,
  ClipboardList,
  Code2,
  FileText,
  GraduationCap,
  Kanban,
  ListChecks,
  MessagesSquare,
  Timer,
  UserCheck,
  Users,
} from "lucide-react";
import ChartCard from "../../components/ChartCard";
import ErrorState from "../../components/ErrorState";
import PageHeader from "../../components/PageHeader";
import StatCard from "../../components/StatCard";
import PipelineCounts from "../../components/admin/PipelineCounts";
import { PageLoader } from "../../components/Spinner";
import { CHART, SERIES } from "../../config/chartTheme";
import useApi from "../../hooks/useApi";
import { getOverview } from "../../services/adminService";
import { percent } from "../../utils/format";

const QUICK_LINKS = [
  { to: "/admin/applications", label: "Review applications", text: "Shortlist, schedule rounds and decide", icon: ClipboardCheck },
  { to: "/admin/jobs", label: "Manage jobs & drives", text: "Publish sample drives and review applicants", icon: Briefcase },
  { to: "/admin/practice", label: "Manage practice tests", text: "Edit timed MCQ sets and answer keys", icon: ListChecks },
  { to: "/admin/users", label: "Manage users", text: "Roles, access and account status", icon: Users },
  { to: "/admin/dsa", label: "Manage DSA questions", text: "Topics, questions and solutions", icon: Code2 },
];

function SectionLabel({ children }) {
  return <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-ink-subtle">{children}</h2>;
}

export default function Overview() {
  const { data, loading, error, refetch } = useApi(getOverview, []);
  if (loading && !data) return <PageLoader label="Loading platform overview" />;
  if (error) return <ErrorState message={error.message} onRetry={refetch} />;
  const o = data || {};
  const n = (v) => Number(v) || 0;

  const roles = [
    { name: "Students", value: n(o.totalStudents) },
    { name: "General users", value: n(o.totalGeneralUsers) },
    { name: "Admins", value: n(o.totalAdmins) },
  ];
  const content = [
    { name: "DSA questions", value: n(o.dsaQuestions) },
    { name: "Interview Qs", value: n(o.interviewQuestions) },
    { name: "Learning topics", value: n(o.learningTopics) },
    { name: "Placement resources", value: n(o.placementResources) },
    { name: "Practice sets", value: n(o.practiceSets) },
    { name: "Jobs & drives", value: n(o.jobs) },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Admin console"
        title="Platform overview"
        description="Live counts across users, content and placement activity."
        actions={
          <Link to="/admin/analytics" className="btn-secondary">
            <BarChart3 aria-hidden="true" size={16} /> View analytics
          </Link>
        }
      />

      <section aria-label="People">
        <SectionLabel>People</SectionLabel>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={Users} label="Registered users" value={o.totalUsers ?? 0} hint={`${o.totalAdmins ?? 0} admin${o.totalAdmins === 1 ? "" : "s"}`} />
          <StatCard icon={GraduationCap} tone="lavender" label="Students" value={o.totalStudents ?? 0} hint={`${o.totalGeneralUsers ?? 0} general users`} />
          <StatCard icon={UserCheck} tone="green" label="Active users" value={o.activeUsers ?? 0} hint={`${percent(o.activeUsers, o.totalUsers)}% of all accounts`} />
          <StatCard icon={FileText} tone="amber" label="Resumes created" value={o.resumes ?? 0} />
        </div>
      </section>

      <section aria-label="Placements">
        <SectionLabel>Placements & practice</SectionLabel>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={Briefcase} label="Jobs & drives" value={o.jobs ?? 0} hint={`${o.openJobs ?? 0} open for applications`} />
          <StatCard icon={Kanban} tone="lavender" label="Tracked applications" value={o.applications ?? 0} hint="Across all student trackers (incl. saved)" />
          <StatCard icon={Timer} tone="green" label="Practice sets" value={o.practiceSets ?? 0} hint="Aptitude, reasoning, verbal, technical" />
          <StatCard icon={ClipboardCheck} tone="amber" label="Practice attempts" value={o.practiceAttempts ?? 0} hint="Submitted timed tests" />
        </div>
      </section>

      <PipelineCounts overviewCounts={o.applicationsByStatus || o.pipeline || null} />

      <section aria-label="Content">
        <SectionLabel>Content library</SectionLabel>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={Code2} label="DSA questions" value={o.dsaQuestions ?? 0} />
          <StatCard icon={MessagesSquare} tone="lavender" label="Interview questions" value={o.interviewQuestions ?? 0} />
          <StatCard icon={BookOpen} tone="green" label="Learning topics" value={o.learningTopics ?? 0} />
          <StatCard icon={ClipboardList} tone="slate" label="Placement resources" value={o.placementResources ?? 0} />
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <ChartCard
          title="Users by role"
          isEmpty={roles.every((r) => !r.value)}
          legend={roles.map((r, i) => ({ label: r.name, color: SERIES[i] }))}
          table={{ columns: [{ key: "name", label: "Role" }, { key: "value", label: "Users" }], rows: roles }}
        >
          <ResponsiveContainer>
            <BarChart data={roles} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={CHART.grid} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={CHART.tick} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={CHART.tick} />
              <Tooltip cursor={{ fill: "#F1F5F9" }} contentStyle={CHART.tooltipStyle} formatter={(v) => [v, "Users"]} />
              <Bar dataKey="value" name="Users" radius={[4, 4, 0, 0]} maxBarSize={56}>
                {roles.map((r, i) => (
                  <Cell key={r.name} fill={SERIES[i]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard
          title="Content library"
          description="Items available in each module"
          isEmpty={content.every((c) => !c.value)}
          table={{ columns: [{ key: "name", label: "Content" }, { key: "value", label: "Count" }], rows: content }}
        >
          <ResponsiveContainer>
            <BarChart data={content} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid horizontal={false} stroke={CHART.grid} />
              <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={CHART.tick} />
              <YAxis type="category" dataKey="name" width={130} tickLine={false} axisLine={false} tick={CHART.tick} />
              <Tooltip cursor={{ fill: "#F1F5F9" }} contentStyle={CHART.tooltipStyle} formatter={(v) => [v, "Items"]} />
              <Bar dataKey="value" name="Items" fill={SERIES[0]} radius={[0, 4, 4, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <section className="card-pad" aria-labelledby="quick-links-heading">
          <h2 id="quick-links-heading" className="section-title mb-4">
            Quick actions
          </h2>
          <ul className="space-y-2">
            {QUICK_LINKS.map(({ to, label, text, icon: Icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="group flex items-center gap-3 rounded-xl border border-line px-3.5 py-3 transition-colors hover:border-primary-200 hover:bg-primary-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary ring-1 ring-inset ring-primary-100">
                    <Icon aria-hidden="true" size={17} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{label}</span>
                    <span className="block truncate text-xs text-ink-subtle">{text}</span>
                  </span>
                  <ArrowRight aria-hidden="true" size={16} className="text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
