import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BookOpen, Code2, FileText, MessagesSquare, Target } from "lucide-react";
import ChartCard from "../../components/ChartCard";
import ErrorState from "../../components/ErrorState";
import PageHeader from "../../components/PageHeader";
import ProgressBar from "../../components/ProgressBar";
import StatCard from "../../components/StatCard";
import { PageLoader } from "../../components/Spinner";
import { CHART, SERIES, STATUS_COLORS } from "../../config/chartTheme";
import useApi from "../../hooks/useApi";
import { getStudentDashboard } from "../../services/dashboardService";
import { getSummary as getDsaSummary } from "../../services/dsaService";
import { getSummary as getInterviewSummary } from "../../services/interviewService";
import { APPLICATION_STATUSES, percent } from "../../utils/format";

const loadAll = async () => {
  const [dsa, interview, dashboard] = await Promise.all([getDsaSummary(), getInterviewSummary(), getStudentDashboard()]);
  return { dsa, interview, dashboard };
};

const legend2 = [
  { label: "Completed", color: SERIES[0] },
  { label: "Remaining", color: CHART.muted },
];

export default function Progress() {
  const { data, loading, error, refetch } = useApi(loadAll, []);

  if (loading && !data) return <PageLoader label="Loading your progress" />;
  if (error) return <ErrorState message={error.message} onRetry={refetch} />;

  const dsa = data?.dsa || { total: 0, solved: 0, attempted: 0, byTopic: [], byDifficulty: {} };
  const interview = data?.interview || { total: 0, completed: 0, byCategory: [] };
  const dash = data?.dashboard || {};

  const byTopic = (dsa.byTopic || []).map((t) => ({ name: t.topicName, solved: t.solved || 0, remaining: Math.max(0, (t.total || 0) - (t.solved || 0)), total: t.total || 0 }));
  const byDifficulty = ["Easy", "Medium", "Hard"].map((d) => ({ name: d, solved: dsa.byDifficulty?.[d]?.solved || 0, total: dsa.byDifficulty?.[d]?.total || 0 }));
  const byCategory = (interview.byCategory || []).map((c) => ({ name: c.categoryName, completed: c.completed || 0, remaining: Math.max(0, (c.total || 0) - (c.completed || 0)), total: c.total || 0 }));
  const weekly = dash.weeklyActivity || [];
  const byStatus = APPLICATION_STATUSES.map((s) => ({ name: s, count: dash.placement?.byStatus?.[s] || 0 }));
  const trackedTotal = byStatus.reduce((s, x) => s + x.count, 0);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="My progress" title="Progress analytics" description="Topic-wise DSA completion, interview preparation, weekly activity, resume and placement progress." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard icon={Target} label="Placement readiness" value={`${dash.readiness ?? 0}%`} />
        <StatCard icon={Code2} label="DSA solved" value={`${dsa.solved} / ${dsa.total}`} hint={`${dsa.attempted || 0} attempted`} />
        <StatCard icon={MessagesSquare} tone="lavender" label="Interview completed" value={`${interview.completed} / ${interview.total}`} hint={`${percent(interview.completed, interview.total)}%`} />
        <StatCard icon={FileText} tone="amber" label="Resume completion" value={`${dash.resumeCompletion ?? 0}%`} />
        <StatCard icon={BookOpen} tone="green" label="Learning topics" value={`${dash.learning?.completed ?? 0} / ${dash.learning?.total ?? 0}`} />
      </div>

      <ChartCard
        title="DSA completion by topic"
        description="Solved vs remaining questions in each topic"
        legend={[{ label: "Solved", color: SERIES[0] }, legend2[1]]}
        isEmpty={byTopic.length === 0 || dsa.total === 0}
        height={Math.max(260, byTopic.length * 30)}
        table={{ columns: [{ key: "name", label: "Topic" }, { key: "solved", label: "Solved" }, { key: "total", label: "Total" }], rows: byTopic }}
      >
        <ResponsiveContainer>
          <BarChart data={byTopic} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }} barCategoryGap={6}>
            <CartesianGrid horizontal={false} stroke={CHART.grid} />
            <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={CHART.tick} />
            <YAxis type="category" dataKey="name" width={130} tickLine={false} axisLine={false} tick={CHART.tick} />
            <Tooltip cursor={{ fill: "#F1F5F9" }} contentStyle={CHART.tooltipStyle} />
            <Bar dataKey="solved" name="Solved" stackId="a" fill={SERIES[0]} stroke="#fff" strokeWidth={2} />
            <Bar dataKey="remaining" name="Remaining" stackId="a" fill={CHART.muted} stroke="#fff" strokeWidth={2} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Weekly learning activity"
          description="Actions logged per day, last 7 days"
          isEmpty={weekly.length === 0 || weekly.every((w) => !w.count)}
          table={{ columns: [{ key: "day", label: "Day" }, { key: "count", label: "Activities" }], rows: weekly }}
        >
          <ResponsiveContainer>
            <LineChart data={weekly} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={CHART.grid} />
              <XAxis dataKey="day" tickLine={false} axisLine={false} tick={CHART.tick} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={CHART.tick} />
              <Tooltip contentStyle={CHART.tooltipStyle} />
              <Line type="monotone" dataKey="count" name="Activities" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, fill: "#fff" }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="DSA by difficulty"
          description="Solved out of total per difficulty"
          isEmpty={byDifficulty.every((d) => d.total === 0)}
          table={{ columns: [{ key: "name", label: "Difficulty" }, { key: "solved", label: "Solved" }, { key: "total", label: "Total" }], rows: byDifficulty }}
        >
          <div className="flex h-full flex-col justify-center gap-6 px-2">
            {byDifficulty.map((d, i) => (
              <ProgressBar key={d.name} value={d.solved} max={d.total || 1} label={`${d.name}: ${d.solved} of ${d.total}`} color={["green", "amber", "lavender"][i]} />
            ))}
          </div>
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Interview completion by category"
          legend={[{ label: "Completed", color: SERIES[0] }, legend2[1]]}
          isEmpty={byCategory.length === 0 || interview.total === 0}
          height={Math.max(260, byCategory.length * 28)}
          table={{ columns: [{ key: "name", label: "Category" }, { key: "completed", label: "Completed" }, { key: "total", label: "Total" }], rows: byCategory }}
        >
          <ResponsiveContainer>
            <BarChart data={byCategory} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }} barCategoryGap={6}>
              <CartesianGrid horizontal={false} stroke={CHART.grid} />
              <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={CHART.tick} />
              <YAxis type="category" dataKey="name" width={120} tickLine={false} axisLine={false} tick={CHART.tick} />
              <Tooltip cursor={{ fill: "#F1F5F9" }} contentStyle={CHART.tooltipStyle} />
              <Bar dataKey="completed" name="Completed" stackId="a" fill={SERIES[0]} stroke="#fff" strokeWidth={2} />
              <Bar dataKey="remaining" name="Remaining" stackId="a" fill={CHART.muted} stroke="#fff" strokeWidth={2} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Placement tracker by status"
          description="Applications you are tracking (sample opportunities)"
          isEmpty={trackedTotal === 0}
          emptyMessage="You aren't tracking any applications yet."
          table={{ columns: [{ key: "name", label: "Status" }, { key: "count", label: "Applications" }], rows: byStatus }}
        >
          <ResponsiveContainer>
            <BarChart data={byStatus} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={CHART.grid} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={CHART.tick} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={CHART.tick} />
              <Tooltip cursor={{ fill: "#F1F5F9" }} contentStyle={CHART.tooltipStyle} formatter={(v) => [v, "Applications"]} />
              <Bar dataKey="count" name="Applications" radius={[4, 4, 0, 0]} maxBarSize={40}>
                {byStatus.map((s) => (
                  <Cell key={s.name} fill={STATUS_COLORS[s.name]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
