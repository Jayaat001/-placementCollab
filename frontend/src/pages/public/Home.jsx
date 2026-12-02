import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  Code2,
  Compass,
  FileText,
  GraduationCap,
  Kanban,
  LayoutDashboard,
  MessagesSquare,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
} from "lucide-react";
import { dashboardPathFor, useAuth } from "../../context/AuthContext";

const STATS = [
  { value: "14", label: "DSA topics", hint: "Arrays to Dynamic Programming" },
  { value: "11", label: "Interview tracks", hint: "Technical and HR" },
  { value: "7", label: "Learning paths", hint: "C to React and SQL" },
  { value: "8+", label: "Practice tests", hint: "Timed, with explanations" },
  { value: "14+", label: "Sample drives", hint: "Jobs and internships" },
];

const FEATURES = [
  { icon: Code2, title: "DSA preparation", text: "14 core topics with curated questions, difficulty filters, reference solutions and per-topic progress.", tone: "bg-primary-50 text-primary ring-primary-100" },
  { icon: MessagesSquare, title: "Interview preparation", text: "Technical and HR question banks across 11 tracks, plus a timed mock-interview mode.", tone: "bg-lavender-50 text-lavender-700 ring-lavender-200" },
  { icon: Timer, title: "Practice tests", text: "Timed aptitude, reasoning, verbal and technical MCQ sets with a question palette and instant review.", tone: "bg-amber-50 text-amber-700 ring-amber-100" },
  { icon: Briefcase, title: "Jobs & drives", text: "Sample campus drives with eligibility, CTC, selection rounds and deadline countdowns.", tone: "bg-sky-50 text-sky-700 ring-sky-100" },
  { icon: Kanban, title: "Application tracker", text: "A Kanban board for every opportunity — Saved, Applied, Interview, Selected — with notes and a timeline.", tone: "bg-emerald-50 text-emerald-700 ring-emerald-100" },
  { icon: FileText, title: "Resume builder", text: "Fill in your details once, pick one of three clean templates, preview live and export to PDF.", tone: "bg-rose-50 text-rose-700 ring-rose-100" },
  { icon: Target, title: "Placement preparation", text: "Company-wise guides, interview experiences, HR tips and a step-by-step placement roadmap.", tone: "bg-teal-50 text-teal-700 ring-teal-100" },
  { icon: BookOpen, title: "Learning hub", text: "Roadmaps, notes and exercises for C, C++, Java, Python, JavaScript, React and SQL.", tone: "bg-indigo-50 text-indigo-700 ring-indigo-100" },
  { icon: TrendingUp, title: "Progress analytics", text: "A placement-readiness score, weekly activity and topic-wise completion at a glance.", tone: "bg-slate-100 text-slate-700 ring-slate-200" },
];

const STEPS = [
  { title: "Create your free account", text: "Pick a student account for full preparation tools, or a general account to explore resources." },
  { title: "Practise a little every day", text: "Solve DSA questions, revise interview answers and take timed aptitude tests." },
  { title: "Build a resume that stands out", text: "Use a clean template, watch your completion score climb and export to PDF." },
  { title: "Track drives to the offer", text: "Shortlist sample drives, watch deadlines and move each one through your pipeline." },
];

const ROLES = [
  {
    icon: GraduationCap,
    name: "Students",
    tagline: "The complete placement workspace",
    points: ["DSA, interview and aptitude practice with progress", "Jobs & drives with a personal application tracker", "Resume builder with live preview and PDF export", "Readiness score and weekly activity analytics"],
    featured: true,
  },
  {
    icon: Compass,
    name: "General users",
    tagline: "Explore careers at your own pace",
    points: ["Browse jobs & drives and career resources", "Follow structured learning paths", "Bookmark anything into your library", "Pick up where you left off with recently viewed"],
  },
  {
    icon: ShieldCheck,
    name: "Admins",
    tagline: "Run the platform with confidence",
    points: ["Manage users, roles and account status", "Curate DSA, interview, practice and learning content", "Publish jobs & drives and view applicants", "Track growth and module engagement"],
  },
];

/** Static HTML/CSS product preview of the student dashboard (decorative). */
function DashboardPreview() {
  const bars = [38, 62, 45, 80, 56, 92, 70];
  return (
    <div aria-hidden="true" className="relative mx-auto max-w-5xl">
      <div className="absolute -inset-x-8 -bottom-8 top-10 rounded-[32px] bg-gradient-to-b from-primary-100/60 to-lavender-100/40 blur-2xl" />
      <div className="relative overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_60px_-20px_rgba(11,27,63,0.35)] ring-1 ring-black/[0.02]">
        <div className="flex items-center gap-2 border-b border-line bg-slate-50 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
          <span className="ml-3 hidden rounded-md bg-white px-3 py-0.5 text-[11px] text-ink-faint ring-1 ring-line sm:block">CareerPath · Student dashboard</span>
        </div>
        <div className="flex">
          <div className="hidden w-44 shrink-0 flex-col gap-1 bg-navy p-3 md:flex">
            <div className="mb-3 flex items-center gap-2 px-1">
              <span className="h-6 w-6 rounded-lg bg-primary" />
              <span className="h-2.5 w-20 rounded bg-white/70" />
            </div>
            {[LayoutDashboard, TrendingUp, Code2, Timer, MessagesSquare, Briefcase, Kanban, FileText].map((Icon, i) => (
              <div key={i} className={`flex items-center gap-2 rounded-md px-2 py-1.5 ${i === 0 ? "bg-white/10" : ""}`}>
                <Icon size={13} className={i === 0 ? "text-primary-300" : "text-slate-500"} />
                <span className={`h-1.5 rounded ${i === 0 ? "w-16 bg-white/80" : "w-14 bg-white/20"}`} />
              </div>
            ))}
          </div>
          <div className="min-w-0 flex-1 bg-canvas p-4 sm:p-5">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">Good morning</p>
                <p className="text-sm font-semibold text-ink sm:text-base">Welcome back, Ananya</p>
              </div>
              <span className="hidden rounded-md bg-primary px-2.5 py-1 text-[10px] font-semibold text-white sm:block">Browse jobs</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
              {[
                ["DSA solved", "38 / 48", "bg-primary", 79],
                ["Interview prep", "64%", "bg-lavender-600", 64],
                ["Resume", "88%", "bg-amber-500", 88],
                ["Practice avg", "72%", "bg-emerald-500", 72],
              ].map(([l, v, c, w]) => (
                <div key={l} className="rounded-lg border border-line bg-white p-2.5">
                  <p className="text-[9.5px] text-ink-subtle">{l}</p>
                  <p className="mt-0.5 text-sm font-semibold tabular-nums text-ink">{v}</p>
                  <div className="mt-1.5 h-1 rounded-full bg-slate-200">
                    <div className={`h-1 rounded-full ${c}`} style={{ width: `${w}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2.5 grid gap-2.5 lg:grid-cols-5">
              <div className="rounded-lg border border-line bg-white p-3 lg:col-span-3">
                <p className="text-[10px] font-semibold text-ink">Weekly activity</p>
                <div className="mt-3 flex h-24 items-end gap-2">
                  {bars.map((h, i) => (
                    <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                      <div className={`w-full rounded-t ${i === 5 ? "bg-primary" : "bg-primary-200"}`} style={{ height: `${h}%` }} />
                      <span className="text-[8px] text-ink-faint">{"MTWTFSS"[i]}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-lg border border-line bg-white p-3 lg:col-span-2">
                <p className="text-[10px] font-semibold text-ink">Upcoming deadlines</p>
                {[
                  ["Northwind Labs", "SDE Intern", "2 days", "bg-red-50 text-red-700", "bg-[#2554E8]"],
                  ["Bluepeak Analytics", "Data Analyst", "6 days", "bg-amber-50 text-amber-800", "bg-[#0F766E]"],
                  ["Orbitron Systems", "Graduate Engineer", "12 days", "bg-emerald-50 text-emerald-700", "bg-[#6D4FD8]"],
                ].map(([c, r, d, cls, logo]) => (
                  <div key={c} className="mt-2 flex items-center gap-2">
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-[7px] font-bold text-white ${logo}`}>{c.slice(0, 2).toUpperCase()}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[9.5px] font-semibold text-ink">{r}</p>
                      <p className="truncate text-[8.5px] text-ink-subtle">{c}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[8px] font-semibold ${cls}`}>{d}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute -right-3 top-24 hidden w-48 rounded-xl border border-line bg-white p-3 shadow-pop lg:block xl:-right-10">
        <p className="text-[10px] font-medium text-ink-subtle">Placement readiness</p>
        <div className="mt-1.5 flex items-center gap-2.5">
          <div className="relative h-11 w-11">
            <svg viewBox="0 0 36 36" className="h-11 w-11 -rotate-90">
              <circle cx="18" cy="18" r="15" fill="none" stroke="#E8ECF3" strokeWidth="4" />
              <circle cx="18" cy="18" r="15" fill="none" stroke="#2554E8" strokeWidth="4" strokeDasharray="94.2" strokeDashoffset="26" strokeLinecap="round" />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold text-ink">72%</span>
          </div>
          <div>
            <p className="text-xs font-semibold text-ink">Getting there</p>
            <p className="text-[9.5px] text-emerald-600">+8% this week</p>
          </div>
        </div>
      </div>
      <div className="absolute -left-3 bottom-10 hidden w-52 rounded-xl border border-line bg-white p-3 shadow-pop lg:block xl:-left-10">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={14} />
          </span>
          <p className="text-[11px] font-semibold text-ink">Moved to Interview</p>
        </div>
        <p className="mt-1 pl-8 text-[9.5px] text-ink-subtle">Northwind Labs · SDE Intern</p>
      </div>
    </div>
  );
}

export default function Home() {
  const { isAuthenticated, user } = useAuth();
  const primaryTo = isAuthenticated ? dashboardPathFor(user?.role) : "/register";
  return (
    <>
      <section className="relative overflow-hidden border-b border-line bg-gradient-to-b from-white via-white to-canvas">
        <div aria-hidden="true" className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <Link
              to={isAuthenticated ? primaryTo : "/register"}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3 text-xs font-medium text-ink-muted shadow-xs transition-colors hover:border-line-strong"
            >
              <span className="rounded-full bg-primary-50 px-2 py-0.5 font-semibold text-primary-700">New</span>
              Jobs & drives and timed practice tests
              <ArrowRight aria-hidden="true" size={13} />
            </Link>
            <h1 className="mt-6 text-[40px] font-semibold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[56px]">
              Placement preparation, organised —{" "}
              <span className="bg-gradient-to-r from-primary to-lavender-600 bg-clip-text text-transparent">from first DSA problem to final offer.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-ink-subtle">
              Practise DSA and aptitude, prepare for interviews, build a professional resume and track every drive you apply to — with clear progress at every step.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {isAuthenticated ? (
                <Link to={primaryTo} className="btn-primary btn-lg w-full sm:w-auto">
                  Go to your dashboard <ArrowRight aria-hidden="true" size={18} />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn-primary btn-lg w-full sm:w-auto">
                    Get started free <ArrowRight aria-hidden="true" size={18} />
                  </Link>
                  <Link to="/login" className="btn-secondary btn-lg w-full sm:w-auto">
                    Log in with a demo account
                  </Link>
                </>
              )}
            </div>
            <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-ink-subtle">
              {["Free to use", "No credit card", "Demo accounts included"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check aria-hidden="true" size={15} className="text-emerald-600" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-14 sm:mt-16">
            <DashboardPreview />
          </div>
        </div>
      </section>

      <section aria-label="Platform at a glance" className="border-b border-line bg-white">
        <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-px bg-line sm:grid-cols-3 lg:grid-cols-5">
          {STATS.map((s) => (
            <li key={s.label} className="bg-white px-4 py-7 text-center sm:px-6">
              <p className="text-3xl font-semibold tabular-nums tracking-tight text-ink">{s.value}</p>
              <p className="mt-1 text-sm font-medium text-ink-muted">{s.label}</p>
              <p className="mt-0.5 text-xs text-ink-faint">{s.hint}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="features" className="scroll-mt-20 bg-canvas py-20 sm:py-24" aria-labelledby="features-heading">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Everything in one place</p>
            <h2 id="features-heading" className="mt-3 text-3xl font-semibold tracking-tight sm:text-[40px] sm:leading-tight">
              Every part of placement prep, connected
            </h2>
            <p className="mt-4 text-[17px] leading-7 text-ink-subtle">Nine focused modules that share one profile and one progress picture — so you always know what to do next.</p>
          </div>
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text, tone }) => (
              <article key={title} className="card-interactive p-6">
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 ring-inset ${tone}`}>
                  <Icon aria-hidden="true" size={21} />
                </span>
                <h3 className="mt-5 text-[17px] font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-subtle">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-20 border-y border-line bg-white py-20 sm:py-24" aria-labelledby="how-heading">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <div>
            <p className="eyebrow">How it works</p>
            <h2 id="how-heading" className="mt-3 text-3xl font-semibold tracking-tight sm:text-[40px] sm:leading-tight">
              From sign-up to offer in four clear steps
            </h2>
            <p className="mt-4 text-[17px] leading-7 text-ink-subtle">
              CareerPath turns a scattered preparation routine into a single plan, with suggested next steps based on what you've already done.
            </p>
            <Link to={primaryTo} className="btn-primary mt-8">
              {isAuthenticated ? "Open your dashboard" : "Create your account"} <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative rounded-2xl border border-line bg-canvas/60 p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-sm font-semibold tabular-nums text-white">{i + 1}</span>
                <h3 className="mt-4 text-base font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-ink-subtle">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="roles" className="scroll-mt-20 bg-canvas py-20 sm:py-24" aria-labelledby="roles-heading">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Built for every role</p>
            <h2 id="roles-heading" className="mt-3 text-3xl font-semibold tracking-tight sm:text-[40px] sm:leading-tight">
              One platform, three tailored workspaces
            </h2>
          </div>
          <div className="mt-14 grid gap-5 lg:grid-cols-3">
            {ROLES.map(({ icon: Icon, name, tagline, points, featured }) => (
              <article
                key={name}
                className={`flex flex-col rounded-2xl p-7 ${featured ? "bg-navy text-white shadow-[0_20px_50px_-20px_rgba(11,27,63,0.55)]" : "card"}`}
              >
                <div className="flex items-center gap-3">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${featured ? "bg-white/10 text-primary-300 ring-1 ring-inset ring-white/15" : "bg-primary-50 text-primary ring-1 ring-inset ring-primary-100"}`}>
                    <Icon aria-hidden="true" size={21} />
                  </span>
                  <div>
                    <h3 className={`text-lg font-semibold ${featured ? "text-white" : ""}`}>{name}</h3>
                    <p className={`text-sm ${featured ? "text-slate-300" : "text-ink-subtle"}`}>{tagline}</p>
                  </div>
                </div>
                <ul className="mt-6 space-y-3">
                  {points.map((p) => (
                    <li key={p} className={`flex items-start gap-2.5 text-sm ${featured ? "text-slate-200" : "text-ink-muted"}`}>
                      <Check aria-hidden="true" size={16} className={`mt-0.5 shrink-0 ${featured ? "text-primary-300" : "text-primary"}`} />
                      {p}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-20 sm:px-6 sm:pb-24" aria-labelledby="cta-heading">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-navy px-6 py-14 text-center sm:px-12 sm:py-16">
          <div aria-hidden="true" className="bg-grid-dark absolute inset-0" />
          <div aria-hidden="true" className="absolute -top-24 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-primary/30 blur-3xl" />
          <div className="relative">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-primary-300 ring-1 ring-inset ring-white/15">
              <Sparkles aria-hidden="true" size={22} />
            </span>
            <h2 id="cta-heading" className="mx-auto mt-6 max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Ready to start preparing?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[17px] text-slate-300">Create an account in under a minute and get personalised next steps from day one.</p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to={primaryTo} className="btn btn-lg w-full bg-white text-navy shadow-sm hover:bg-slate-100 sm:w-auto">
                {isAuthenticated ? "Open dashboard" : "Create your account"} <ArrowRight aria-hidden="true" size={18} />
              </Link>
              <Link to="/about" className="btn btn-lg w-full text-white ring-1 ring-inset ring-white/25 hover:bg-white/10 sm:w-auto">
                <BarChart3 aria-hidden="true" size={17} /> Learn more
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
