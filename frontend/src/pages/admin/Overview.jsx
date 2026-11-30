import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BookOpen, Briefcase, Code2, FileText, GraduationCap, MessagesSquare, UserCheck, Users } from "lucide-react";
import ChartCard from "../../components/ChartCard";
import ErrorState from "../../components/ErrorState";
import PageHeader from "../../components/PageHeader";
import StatCard from "../../components/StatCard";
import { PageLoader } from "../../components/Spinner";
import { CHART, SERIES } from "../../config/chartTheme";
import useApi from "../../hooks/useApi";
import { getOverview } from "../../services/adminService";
import { percent } from "../../utils/format";

export default function Overview() {
  const { data, loading, error, refetch } = useApi(getOverview, []);
  if (loading && !data) return <PageLoader label="Loading platform overview" />;
  if (error) return <ErrorState message={error.message} onRetry={refetch} />;
  const o = data || {};

  const roles = [
    { name: "Students", value: o.totalStudents || 0 },
    { name: "General users", value: o.totalGeneralUsers || 0 },
    { name: "Admins", value: o.totalAdmins || 0 },
  ];
  const content = [
    { name: "DSA questions", value: o.dsaQuestions || 0 },
    { name: "Interview Qs", value: o.interviewQuestions || 0 },
    { name: "Learning topics", value: o.learningTopics || 0 },
    { name: "Placement resources", value: o.placementResources || 0 },
    { name: "Resumes", value: o.resumes || 0 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin overview"
        title="Platform overview"
        description="Live counts across users and content."
        actions={
          <Link to="/admin/analytics" className="btn-secondary">
            View analytics
          </Link>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Registered users" value={o.totalUsers ?? 0} hint={`${o.totalAdmins ?? 0} admin${o.totalAdmins === 1 ? "" : "s"}`} />
        <StatCard icon={GraduationCap} tone="lavender" label="Students" value={o.totalStudents ?? 0} hint={`${o.totalGeneralUsers ?? 0} general users`} />
        <StatCard icon={UserCheck} tone="green" label="Active users" value={o.activeUsers ?? 0} hint={`${percent(o.activeUsers, o.totalUsers)}% of all accounts`} />
        <StatCard icon={FileText} tone="amber" label="Resumes created" value={o.resumes ?? 0} />
        <StatCard icon={Code2} label="DSA questions" value={o.dsaQuestions ?? 0} />
        <StatCard icon={MessagesSquare} tone="lavender" label="Interview questions" value={o.interviewQuestions ?? 0} />
        <StatCard icon={BookOpen} tone="green" label="Learning topics" value={o.learningTopics ?? 0} />
        <StatCard icon={Briefcase} tone="slate" label="Placement resources" value={o.placementResources ?? 0} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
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
              <Bar dataKey="value" name="Items" fill={SERIES[0]} radius={[0, 4, 4, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
