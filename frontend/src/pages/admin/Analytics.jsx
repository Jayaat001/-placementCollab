import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ChartCard from "../../components/ChartCard";
import ErrorState from "../../components/ErrorState";
import PageHeader from "../../components/PageHeader";
import { PageLoader } from "../../components/Spinner";
import { CHART, SERIES } from "../../config/chartTheme";
import useApi from "../../hooks/useApi";
import { getAnalytics } from "../../services/adminService";
import { formatMonth, formatShortDay } from "../../utils/format";

// One colour per module (fixed by name, never by rank). Practice (v2) gets a sixth hue.
const MODULE_COLORS = { DSA: SERIES[0], Interview: SERIES[1], Resume: SERIES[2], Learning: SERIES[3], Placement: SERIES[4], Practice: "#6D4FD8" };
const MODULE_ORDER = ["DSA", "Interview", "Practice", "Learning", "Resume", "Placement"];

const sum = (arr, key) => arr.reduce((s, x) => s + (Number(x[key]) || 0), 0);

export default function Analytics() {
  const { data, loading, error, refetch } = useApi(getAnalytics, []);
  if (loading && !data) return <PageLoader label="Loading analytics" />;
  if (error) return <ErrorState message={error.message} onRetry={refetch} />;

  const growth = (data?.monthlyGrowth || []).map((m) => ({ ...m, label: formatMonth(m.month) }));
  const modules = [...(data?.moduleEngagement || [])].sort(
    (a, b) => (MODULE_ORDER.indexOf(a.module) + 99) % 99 - (MODULE_ORDER.indexOf(b.module) + 99) % 99
  );
  const daily = (data?.dailyActivity || []).map((d) => ({ ...d, label: formatShortDay(d.date) }));
  const resumes = (data?.resumeActivity || []).map((m) => ({ ...m, label: formatMonth(m.month) }));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Overview" title="Analytics" description="Registration trend, module engagement and platform activity computed from real activity records." />
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Monthly user growth"
          description="New registrations per month, last 6 months"
          legend={[
            { label: "All users", color: SERIES[0] },
            { label: "Students", color: SERIES[1] },
          ]}
          isEmpty={growth.length === 0 || sum(growth, "users") + sum(growth, "students") === 0}
          table={{ columns: [{ key: "label", label: "Month" }, { key: "users", label: "All users" }, { key: "students", label: "Students" }], rows: growth }}
        >
          <ResponsiveContainer>
            <LineChart data={growth} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={CHART.grid} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={CHART.tick} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={CHART.tick} />
              <Tooltip contentStyle={CHART.tooltipStyle} />
              <Line type="monotone" dataKey="users" name="All users" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, fill: "#fff" }} />
              <Line type="monotone" dataKey="students" name="Students" stroke={SERIES[1]} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, fill: "#fff" }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Module engagement"
          description="Logged actions per module"
          isEmpty={modules.length === 0 || sum(modules, "count") === 0}
          table={{ columns: [{ key: "module", label: "Module" }, { key: "count", label: "Actions" }], rows: modules }}
        >
          <ResponsiveContainer>
            <BarChart data={modules} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={CHART.grid} />
              <XAxis dataKey="module" tickLine={false} axisLine={false} tick={CHART.tick} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={CHART.tick} />
              <Tooltip cursor={{ fill: "#F1F5F9" }} contentStyle={CHART.tooltipStyle} formatter={(v) => [v, "Actions"]} />
              <Bar dataKey="count" name="Actions" radius={[4, 4, 0, 0]} maxBarSize={48}>
                {modules.map((m) => (
                  <Cell key={m.module} fill={MODULE_COLORS[m.module] || SERIES[0]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard
        title="Daily platform activity"
        description="All logged actions per day, last 30 days"
        isEmpty={daily.length === 0 || sum(daily, "count") === 0}
        table={{ columns: [{ key: "date", label: "Date" }, { key: "count", label: "Actions" }], rows: daily }}
      >
        <ResponsiveContainer>
          <AreaChart data={daily} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <defs>
              <linearGradient id="dailyFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={SERIES[0]} stopOpacity={0.25} />
                <stop offset="100%" stopColor={SERIES[0]} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={CHART.grid} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={CHART.tick} interval="preserveStartEnd" minTickGap={24} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={CHART.tick} />
            <Tooltip contentStyle={CHART.tooltipStyle} formatter={(v) => [v, "Actions"]} />
            <Area type="monotone" dataKey="count" name="Actions" stroke={SERIES[0]} strokeWidth={2} fill="url(#dailyFill)" />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Resume activity"
        description="Resumes saved per month, last 6 months"
        isEmpty={resumes.length === 0 || sum(resumes, "count") === 0}
        table={{ columns: [{ key: "label", label: "Month" }, { key: "count", label: "Resumes saved" }], rows: resumes }}
      >
        <ResponsiveContainer>
          <BarChart data={resumes} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={CHART.grid} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={CHART.tick} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={CHART.tick} />
            <Tooltip cursor={{ fill: "#F1F5F9" }} contentStyle={CHART.tooltipStyle} formatter={(v) => [v, "Resumes saved"]} />
            <Bar dataKey="count" name="Resumes saved" fill={SERIES[2]} radius={[4, 4, 0, 0]} maxBarSize={48} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
