import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Briefcase, CheckCircle2, Code2, FileText, MessagesSquare, TrendingUp } from "lucide-react";
import { dashboardPathFor, useAuth } from "../../context/AuthContext";

const FEATURES = [
  { icon: Code2, title: "DSA preparation", text: "14 core topics with curated practice questions, difficulty filters, solutions and progress per topic." },
  { icon: MessagesSquare, title: "Interview preparation", text: "Technical and HR question banks across 11 categories, plus a mock-interview practice mode." },
  { icon: FileText, title: "Resume builder", text: "Fill in your details once, choose from three clean templates, preview live and export to PDF." },
  { icon: Briefcase, title: "Placement preparation", text: "Aptitude, reasoning, company-wise prep and a personal application tracker." },
  { icon: BookOpen, title: "Learning hub", text: "Roadmaps, notes and exercises for C, C++, Java, Python, JavaScript, React and SQL." },
  { icon: TrendingUp, title: "Progress analytics", text: "See your placement readiness, weekly activity and topic-wise completion at a glance." },
];

const STEPS = ["Create a free student account", "Practise DSA and interview questions daily", "Build your resume and track applications"];

export default function Home() {
  const { isAuthenticated, user } = useAuth();
  return (
    <>
      <section className="relative overflow-hidden bg-navy text-white">
        <div aria-hidden="true" className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-primary/30 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-40 left-1/4 h-80 w-80 rounded-full bg-lavender-600/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200">
              Career Guidance Portal
            </p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
              Your placement preparation, organised in one place.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-300">
              Practise DSA, prepare for interviews, build a professional resume and track your placement readiness — with clear progress every step of the way.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {isAuthenticated ? (
                <Link to={dashboardPathFor(user?.role)} className="btn-primary px-5 py-3 text-base">
                  Go to your dashboard <ArrowRight aria-hidden="true" size={18} />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn-primary px-5 py-3 text-base">
                    Get started free <ArrowRight aria-hidden="true" size={18} />
                  </Link>
                  <Link to="/login" className="btn px-5 py-3 text-base text-white ring-1 ring-inset ring-white/30 hover:bg-white/10">
                    Log in
                  </Link>
                </>
              )}
            </div>
          </div>
          <div className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10 backdrop-blur">
            <p className="text-sm font-semibold text-slate-200">How it works</p>
            <ol className="mt-4 space-y-4">
              {STEPS.map((s, i) => (
                <li key={s} className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold">{i + 1}</span>
                  <span className="pt-0.5 text-slate-100">{s}</span>
                </li>
              ))}
            </ol>
            <div className="mt-6 flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm text-slate-200">
              <CheckCircle2 aria-hidden="true" size={18} className="text-emerald-300" /> Demo accounts available on the login page
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="features-heading">
        <div className="mx-auto max-w-2xl text-center">
          <h2 id="features-heading" className="text-3xl font-bold tracking-tight">
            Everything you need to get placement-ready
          </h2>
          <p className="mt-3 text-ink-subtle">Six focused modules that work together, with progress you can actually see.</p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article key={title} className="card-pad transition-shadow hover:shadow-card-hover">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary">
                <Icon aria-hidden="true" size={22} />
              </span>
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm text-ink-subtle">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto mb-16 max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-lavender p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Ready to start preparing?</h2>
            <p className="mt-1 text-ink-muted">Create an account and see your personalised next steps.</p>
          </div>
          <Link to={isAuthenticated ? dashboardPathFor(user?.role) : "/register"} className="btn-primary px-5 py-3">
            {isAuthenticated ? "Open dashboard" : "Create your account"} <ArrowRight aria-hidden="true" size={18} />
          </Link>
        </div>
      </section>
    </>
  );
}
