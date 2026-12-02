import { Link } from "react-router-dom";
import { ArrowLeft, Briefcase, CheckCircle2, Code2, FileText, Timer } from "lucide-react";
import { BrandIcon } from "../../config/navConfig";

const VALUE_PROPS = [
  { icon: Code2, title: "Structured DSA & interview prep", text: "14 DSA topics and 11 interview tracks with progress you can see." },
  { icon: Timer, title: "Timed aptitude practice", text: "Realistic MCQ tests with instant scoring and explanations." },
  { icon: Briefcase, title: "Jobs, drives & a personal tracker", text: "Follow each opportunity from Saved to Selected." },
  { icon: FileText, title: "Resume builder with PDF export", text: "Three clean templates, previewed live as you type." },
];

function Brand({ dark = false }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-b from-primary-400 to-primary text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
        <BrandIcon aria-hidden="true" size={18} />
      </span>
      <span className={`text-[17px] font-semibold tracking-tight ${dark ? "text-white" : "text-ink"}`}>CareerPath</span>
    </Link>
  );
}

/** Split-screen auth layout: navy brand panel with value props (desktop) + the form card. */
export default function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen bg-white">
      <aside className="relative hidden w-[44%] max-w-[620px] flex-col justify-between overflow-hidden bg-navy p-10 text-white lg:flex xl:p-14" aria-label="About CareerPath">
        <div aria-hidden="true" className="bg-grid-dark absolute inset-0" />
        <div aria-hidden="true" className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-primary/25 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-lavender-600/20 blur-3xl" />
        <div className="relative">
          <Brand dark />
        </div>
        <div className="relative">
          <p className="eyebrow text-primary-300">Career Guidance Portal</p>
          <h2 className="mt-3 max-w-md text-[32px] font-semibold leading-tight tracking-tight text-white">Everything you need to get placement-ready, in one workspace.</h2>
          <ul className="mt-9 space-y-5">
            {VALUE_PROPS.map(({ icon: Icon, title: t, text }) => (
              <li key={t} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.07] text-primary-300 ring-1 ring-inset ring-white/10">
                  <Icon aria-hidden="true" size={18} />
                </span>
                <span>
                  <span className="block text-[15px] font-semibold text-white">{t}</span>
                  <span className="mt-0.5 block text-sm text-slate-400">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative flex items-center gap-2 text-xs text-slate-400">
          <CheckCircle2 aria-hidden="true" size={14} className="text-emerald-400" />
          Company and opportunity data shown in the portal is clearly labelled sample data.
        </p>
      </aside>

      <main id="main-content" className="flex min-w-0 flex-1 flex-col bg-canvas lg:bg-white">
        <div className="flex items-center justify-between px-5 py-5 sm:px-8">
          <div className="lg:invisible">
            <Brand />
          </div>
          <Link to="/" className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-ink-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <ArrowLeft aria-hidden="true" size={15} /> Back to home
          </Link>
        </div>
        <div className="flex flex-1 items-start justify-center px-4 pb-12 pt-4 sm:items-center sm:px-8">
          <div className="w-full max-w-[420px] animate-fade-up">
            <div className="card p-6 sm:p-8 lg:border-0 lg:p-0 lg:shadow-none">
              <h1 className="text-[26px] font-semibold tracking-heading text-ink">{title}</h1>
              {subtitle && <p className="mb-7 mt-1.5 text-sm text-ink-subtle">{subtitle}</p>}
              {children}
            </div>
            {footer}
          </div>
        </div>
      </main>
    </div>
  );
}
