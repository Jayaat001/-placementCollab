import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Briefcase, FilterX, Info, Kanban, SlidersHorizontal } from "lucide-react";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import FilterDropdown from "../../components/FilterDropdown";
import PageHeader from "../../components/PageHeader";
import Pagination from "../../components/Pagination";
import SearchBar from "../../components/SearchBar";
import { CardGridSkeleton } from "../../components/Spinner";
import Tabs from "../../components/Tabs";
import JobCard from "../../components/jobs/JobCard";
import { useAuth } from "../../context/AuthContext";
import useApi from "../../hooks/useApi";
import useJobBookmark from "../../hooks/useJobBookmark";
import { getJobFilters, getJobs } from "../../services/jobService";
import { getNextSteps } from "../../utils/nextSteps";
import { JOB_SORTS, JOB_TYPES, WORK_MODES } from "../../utils/format";

const LIMIT = 12;
const STATUS_TABS = [
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
  { value: "all", label: "All" },
];
const DEFAULTS = { q: "", type: "", workMode: "", location: "", status: "open", sort: "deadline", page: "1" };

/** Jobs & Drives board (students and general users). Filters live in the URL so results are shareable. */
export default function JobBoard() {
  const { user } = useAuth();
  const role = user?.role;
  const basePath = `/${role}/jobs`;
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchKey, setSearchKey] = useState(0);
  const params = useMemo(() => Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, searchParams.get(k) ?? DEFAULTS[k]])), [searchParams]);
  const page = Math.max(1, Number(params.page) || 1);

  const setParam = (changes) => {
    const next = { ...params, page: "1", ...changes };
    const clean = Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== "" && v !== DEFAULTS[k]));
    setSearchParams(clean, { replace: true });
  };

  const filtersQ = useApi(getJobFilters, []);
  const jobsQ = useApi(
    () => getJobs({ q: params.q, type: params.type, workMode: params.workMode, location: params.location, status: params.status, sort: params.sort, page, limit: LIMIT }),
    [params.q, params.type, params.workMode, params.location, params.status, params.sort, page]
  );
  const { busy, toggle } = useJobBookmark((id, bookmarked) =>
    jobsQ.setData((d) => (d ? { ...d, items: d.items.map((j) => (j._id === id ? { ...j, bookmarked } : j)) } : d))
  );

  const f = filtersQ.data || {};
  const typeOptions = f.types?.length ? f.types : JOB_TYPES;
  const modeOptions = f.workModes?.length ? f.workModes : WORK_MODES;
  const locationOptions = f.locations || [];
  const items = jobsQ.data?.items || [];
  const meta = jobsQ.data?.meta || { total: 0, page, limit: LIMIT };
  const activeFilters = ["q", "type", "workMode", "location"].filter((k) => params[k]).length;
  const isStudent = role === "student";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={isStudent ? "Placements" : "Explore"}
        title="Jobs & drives"
        description="Campus drives, full-time roles and internships, with eligibility, selection rounds and deadlines in one place."
        actions={
          isStudent && (
            <Link to="/student/applications" className="btn-secondary">
              <Kanban aria-hidden="true" size={16} /> My applications
            </Link>
          )
        }
      />

      <p className="flex items-start gap-2.5 rounded-xl border border-lavender-200 bg-lavender-50 px-4 py-3 text-sm text-lavender-700">
        <Info aria-hidden="true" size={17} className="mt-0.5 shrink-0" />
        <span>
          These are <strong className="font-semibold">sample opportunities at fictional companies</strong> for practice.{" "}
          {isStudent ? "Saving or applying only updates your CareerPath tracker — nothing is sent to a real employer." : "Nothing here is sent to a real employer. Application tracking is available on student accounts."}
        </span>
      </p>

      <section aria-label="Search and filters" className="card p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
          <div>
            <span className="label">Search</span>
            <SearchBar key={searchKey} label="Search jobs" placeholder="Company, role or skill…" value={params.q} onSearch={(v) => setParam({ q: v })} />
          </div>
          <FilterDropdown label="Job type" value={params.type} onChange={(v) => setParam({ type: v })} options={typeOptions} allLabel="All types" />
          <FilterDropdown label="Work mode" value={params.workMode} onChange={(v) => setParam({ workMode: v })} options={modeOptions} allLabel="Any work mode" />
          <FilterDropdown label="Location" value={params.location} onChange={(v) => setParam({ location: v })} options={locationOptions} allLabel="All locations" />
        </div>
        <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs variant="segmented" label="Drive status" tabs={STATUS_TABS} value={params.status} onChange={(v) => setParam({ status: v })} />
          <div className="flex items-center gap-2">
            <SlidersHorizontal aria-hidden="true" size={15} className="text-ink-faint" />
            <FilterDropdown label="Sort by" hideLabel value={params.sort} onChange={(v) => setParam({ sort: v })} options={JOB_SORTS} className="w-44" />
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-subtle" aria-live="polite">
          {jobsQ.loading && !jobsQ.data ? (
            "Loading opportunities…"
          ) : (
            <>
              <span className="font-semibold tabular-nums text-ink">{meta.total ?? items.length}</span> {meta.total === 1 ? "opportunity" : "opportunities"}
              {params.status !== "all" ? ` ${params.status === "open" ? "open for applications" : "closed"}` : ""}
            </>
          )}
        </p>
        {activeFilters > 0 && (
          <button type="button" className="btn-ghost btn-sm" onClick={() => {
              setSearchParams(params.status !== "open" ? { status: params.status } : {}, { replace: true });
              setSearchKey((k) => k + 1);
            }}>
            <FilterX aria-hidden="true" size={14} /> Clear filters
          </button>
        )}
      </div>

      {jobsQ.error ? (
        <ErrorState message={jobsQ.error.message} onRetry={jobsQ.refetch} />
      ) : jobsQ.loading && !jobsQ.data ? (
        <CardGridSkeleton label="Loading jobs" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={activeFilters ? "No opportunities match your filters" : params.status === "closed" ? "No closed drives yet" : "No open drives right now"}
          description={activeFilters ? "Try a different keyword or clear a filter to see more roles." : "New sample drives are added regularly — check back soon."}
          action={
            activeFilters ? (
              <button type="button" className="btn-secondary" onClick={() => {
                  setSearchParams({}, { replace: true });
                  setSearchKey((k) => k + 1);
                }}>
                Clear filters
              </button>
            ) : null
          }
        />
      ) : (
        <>
          <ul className={`grid gap-4 sm:grid-cols-2 xl:grid-cols-3 ${jobsQ.loading ? "opacity-60 transition-opacity" : ""}`} aria-label="Job listings">
            {items.map((job) => (
              <li key={job._id}>
                <JobCard
                  job={job}
                  basePath={basePath}
                  onToggleBookmark={role === "admin" ? undefined : toggle}
                  bookmarkBusy={busy[job._id]}
                  hint={isStudent ? getNextSteps(job.application, job).title : ""}
                />
              </li>
            ))}
          </ul>
          <Pagination page={meta.page || page} limit={meta.limit || LIMIT} total={meta.total || 0} onPageChange={(p) => setParam({ page: String(p) })} />
        </>
      )}
    </div>
  );
}
