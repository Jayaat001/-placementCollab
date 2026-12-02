import { Link } from "react-router-dom";
import { ArrowRight, Briefcase, Kanban, Timer } from "lucide-react";
import PageHeader from "../../components/PageHeader";
import ResourceBrowser from "../../components/placement/ResourceBrowser";

/** Placement prep resources (aptitude, HR, company guides…). Job tracking now lives in Jobs & Drives. */
export default function Placement() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Placements"
        title="Placement preparation"
        description="Aptitude, reasoning, verbal, technical and HR preparation, company-wise guides, interview experiences and placement roadmaps."
        actions={
          <Link to="/student/practice" className="btn-secondary">
            <Timer aria-hidden="true" size={16} /> Take a practice test
          </Link>
        }
      />

      <section
        aria-label="Jobs and applications"
        className="relative overflow-hidden rounded-card border border-navy-700 bg-navy p-5 text-white shadow-card sm:p-6"
      >
        <div aria-hidden="true" className="bg-grid-dark absolute inset-0 opacity-60" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-inset ring-white/15">
              <Briefcase aria-hidden="true" size={20} />
            </span>
            <div>
              <h2 className="text-base font-semibold text-white">Ready to apply? Track real drives in Jobs & Drives</h2>
              <p className="mt-1 max-w-xl text-sm text-slate-300">
                Browse sample campus drives with eligibility, rounds and deadlines, then follow each one from Saved to Selected in your application tracker.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link to="/student/jobs" className="btn bg-white text-navy hover:bg-slate-100">
              Browse jobs <ArrowRight aria-hidden="true" size={15} />
            </Link>
            <Link to="/student/applications" className="btn text-white ring-1 ring-inset ring-white/25 hover:bg-white/10">
              <Kanban aria-hidden="true" size={15} /> My applications
            </Link>
          </div>
        </div>
      </section>

      <ResourceBrowser />
    </div>
  );
}
