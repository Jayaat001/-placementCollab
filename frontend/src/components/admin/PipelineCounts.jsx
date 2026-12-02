import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Skeleton } from "../Spinner";
import useApi from "../../hooks/useApi";
import { getAdminApplications } from "../../services/adminService";
import { APP_STATUS_STYLES } from "../../utils/statusStyles";

const PIPELINE = ["Applied", "Shortlisted", "Interview", "Selected", "Rejected", "Withdrawn"];

/** Use counts the overview already returned (if the API adds them), else ask the list endpoint for totals. */
const loadCounts = async (fromOverview) => {
  if (fromOverview && typeof fromOverview === "object" && PIPELINE.some((s) => fromOverview[s] != null)) {
    return Object.fromEntries(PIPELINE.map((s) => [s, Number(fromOverview[s]) || 0]));
  }
  const results = await Promise.allSettled(PIPELINE.map((status) => getAdminApplications({ status, limit: 1, page: 1 })));
  if (results.every((r) => r.status === "rejected")) throw new Error("Pipeline unavailable");
  return Object.fromEntries(PIPELINE.map((s, i) => [s, results[i].status === "fulfilled" ? Number(results[i].value?.meta?.total) || 0 : null]));
};

/** Admin overview strip: how many applications sit at each stage. Hidden when the API isn't available. */
export default function PipelineCounts({ overviewCounts }) {
  const q = useApi(() => loadCounts(overviewCounts), [overviewCounts]);
  if (q.error) return null;
  const counts = q.data || {};
  const total = PIPELINE.reduce((sum, s) => sum + (Number(counts[s]) || 0), 0);
  return (
    <section className="card p-5 sm:p-6" aria-labelledby="pipeline-heading">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 id="pipeline-heading" className="section-title">
            Application pipeline
          </h2>
          <p className="text-xs text-ink-subtle">Student applications at each stage (excluding private saved entries)</p>
        </div>
        <Link to="/admin/applications" className="link inline-flex items-center gap-1 text-sm">
          Review <ArrowRight aria-hidden="true" size={14} />
        </Link>
      </div>
      {q.loading && !q.data ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" role="status" aria-label="Loading pipeline">
          {PIPELINE.map((s) => (
            <Skeleton key={s} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="mb-4 flex h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            {total > 0 &&
              PIPELINE.map((s) =>
                counts[s] ? <span key={s} className={APP_STATUS_STYLES[s].bar || APP_STATUS_STYLES[s].dot} style={{ width: `${(counts[s] / total) * 100}%` }} /> : null
              )}
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" aria-label="Applications by status">
            {PIPELINE.map((s) => (
              <li key={s}>
                <Link
                  to={`/admin/applications?status=${s}`}
                  className="block rounded-xl border border-line px-3.5 py-3 transition-colors hover:border-primary-200 hover:bg-primary-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="flex items-center gap-1.5 text-xs font-medium text-ink-subtle">
                    <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${APP_STATUS_STYLES[s].dot}`} />
                    {s}
                  </span>
                  <span className="stat-value mt-1 block text-xl">{counts[s] ?? "—"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
