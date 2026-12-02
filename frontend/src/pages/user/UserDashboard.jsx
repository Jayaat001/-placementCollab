import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Bookmark, Briefcase, Building2, Clock, Compass, History } from "lucide-react";
import { SampleBadge } from "../../components/Badges";
import JobCard from "../../components/jobs/JobCard";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import PageHeader from "../../components/PageHeader";
import ProgressBar from "../../components/ProgressBar";
import StatCard from "../../components/StatCard";
import { PageLoader } from "../../components/Spinner";
import { useAuth } from "../../context/AuthContext";
import useApi from "../../hooks/useApi";
import { getUserDashboard } from "../../services/dashboardService";
import { formatDate, placementCategoryLabel } from "../../utils/format";
import { getRecentlyViewed } from "../../utils/storage";

function Panel({ title, icon: Icon, action, children, className = "" }) {
  return (
    <section className={`card p-5 sm:p-6 ${className}`} aria-label={title}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="section-title flex items-center gap-2">
          {Icon && <Icon aria-hidden="true" size={17} className="text-primary" />}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function UserDashboard() {
  const { user } = useAuth();
  const { data, loading, error, refetch } = useApi(getUserDashboard, []);
  const [recent] = useState(getRecentlyViewed);

  if (loading && !data) return <PageLoader label="Loading your dashboard" />;
  if (error) return <ErrorState message={error.message} onRetry={refetch} />;

  const d = data || {};
  const featured = d.featuredResources || [];
  const paths = d.recommendedPaths || [];
  const bookmarks = d.recentBookmarks || [];
  const learning = d.learning || { completed: 0, total: 0 };
  const latestJobs = Array.isArray(d.latestJobs) ? d.latestJobs : [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Career explorer"
        title={`Welcome, ${user?.name?.split(" ")[0] || "there"}`}
        description="Explore opportunities and career resources, follow a learning path and keep what you find useful."
        actions={
          <Link to="/user/jobs" className="btn-primary">
            <Briefcase aria-hidden="true" size={16} /> Explore jobs & drives
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Bookmark} label="Saved resources" value={d.savedCount ?? 0} hint="Across learning and career resources" />
        <StatCard icon={BookOpen} tone="green" label="Learning topics completed" value={`${learning.completed} / ${learning.total}`}>
          <ProgressBar value={learning.completed} max={learning.total || 1} showValue={false} hideLabel label="Learning progress" size="sm" color="green" />
        </StatCard>
        <StatCard icon={History} tone="lavender" label="Recently viewed" value={recent.length} hint="Stored in this browser" />
      </div>

      <Panel
        title="Latest opportunities"
        icon={Briefcase}
        action={
          <Link to="/user/jobs" className="link text-sm">
            View all
          </Link>
        }
      >
        {latestJobs.length === 0 ? (
          <EmptyState compact icon={Briefcase} title="No open opportunities right now" description="New sample drives are added regularly — check back soon." />
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {latestJobs.map((job) => (
              <li key={job._id}>
                <JobCard job={job} basePath="/user/jobs" compact />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Featured career resources" icon={Compass} action={<Link to="/user/resources" className="link text-sm">Browse all</Link>}>
          {featured.length === 0 ? (
            <EmptyState compact icon={Compass} title="No featured resources yet" />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {featured.map((r) => (
                <li key={r._id} className="rounded-xl border border-line bg-slate-50/50 p-4">
                  <div className="flex items-start gap-3">
                    <Building2 aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <p className="font-semibold leading-snug">{r.companyName}</p>
                      <p className="text-sm text-ink-subtle">{r.role}</p>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="badge bg-slate-100 text-slate-700">{placementCategoryLabel(r.category)}</span>
                    {r.isSample && <SampleBadge />}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recommended learning paths" icon={BookOpen} action={<Link to="/user/learning" className="link text-sm">All paths</Link>}>
          {paths.length === 0 ? (
            <EmptyState compact icon={BookOpen} title="No recommendations yet" />
          ) : (
            <ul className="space-y-3">
              {paths.map((p) => (
                <li key={p._id}>
                  <Link to={`/user/learning/${p.slug}`} className="block rounded-xl border border-line p-4 transition-colors hover:border-primary-200 hover:bg-primary-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="font-semibold">{p.language}</p>
                      <ArrowRight aria-hidden="true" size={16} className="text-primary" />
                    </div>
                    <ProgressBar value={p.completedTopics || 0} max={p.totalTopics || 1} label={`${p.completedTopics || 0} of ${p.totalTopics || 0} topics`} size="sm" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recently viewed" icon={Clock}>
          {recent.length === 0 ? (
            <EmptyState compact icon={History} title="Nothing viewed yet" description="Learning paths and resources you open will appear here." />
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((r) => (
                <li key={r.key} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <Link to={r.link || "/user/dashboard"} className="block truncate text-sm font-semibold text-ink hover:text-primary">
                      {r.title}
                    </Link>
                    {r.subtitle && <p className="truncate text-xs text-ink-subtle">{r.subtitle}</p>}
                  </div>
                  <span className="shrink-0 text-xs text-ink-subtle">{formatDate(r.viewedAt, { day: "numeric", month: "short" })}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recently saved" icon={Bookmark} action={<Link to="/user/saved" className="link text-sm">View saved</Link>}>
          {bookmarks.length === 0 ? (
            <EmptyState compact icon={Bookmark} title="No saved resources" description="Bookmark resources and learning topics to find them quickly." />
          ) : (
            <ul className="divide-y divide-line">
              {bookmarks.map((b) => (
                <li key={b._id} className="py-2.5">
                  {b.resourceType === "job" && b.resourceId ? (
                    <Link to={`/user/jobs/${b.resourceId}`} className="block truncate text-sm font-semibold text-ink hover:text-primary">
                      {b.title}
                    </Link>
                  ) : (
                    <p className="truncate text-sm font-semibold">{b.title}</p>
                  )}
                  <p className="truncate text-xs capitalize text-ink-subtle">
                    {b.resourceType} {b.subtitle ? `· ${b.subtitle}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
