const clean = (list) => (list || []).map((s) => String(s).trim()).filter(Boolean);
const range = (a, b) => [a, b].filter(Boolean).join(" – ");

const THEMES = {
  classic: {
    root: "font-serif text-[13px] text-slate-900",
    header: "text-center border-b-2 border-slate-800 pb-3 mb-4",
    name: "text-2xl font-bold tracking-wide uppercase",
    contact: "mt-1 text-xs text-slate-600",
    h: "mt-4 mb-1.5 text-[13px] font-bold uppercase tracking-widest border-b border-slate-300 pb-0.5",
  },
  modern: {
    root: "font-sans text-[13px] text-slate-800",
    header: "-mx-6 -mt-6 mb-4 bg-primary px-6 py-5 text-white sm:-mx-8 sm:-mt-8 sm:px-8",
    name: "text-2xl font-extrabold tracking-tight",
    contact: "mt-1 text-xs text-white/85",
    h: "mt-4 mb-1.5 text-sm font-bold text-primary",
  },
  professional: {
    root: "font-sans text-[13px] text-slate-800",
    header: "mb-4 border-l-4 border-navy pl-4",
    name: "text-2xl font-bold text-navy",
    contact: "mt-1 text-xs text-slate-600",
    h: "mt-4 mb-1.5 border-b-2 border-navy pb-0.5 text-xs font-bold uppercase tracking-wider text-navy",
  },
};

function Entry({ title, sub, dates, children }) {
  return (
    <div className="mb-2 break-inside-avoid">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="font-semibold">{title}</p>
        {dates && <p className="text-xs text-slate-500">{dates}</p>}
      </div>
      {sub && <p className="text-xs italic text-slate-600">{sub}</p>}
      {children && <p className="mt-0.5 whitespace-pre-line text-slate-700">{children}</p>}
    </div>
  );
}

/** Live, print-friendly resume preview. `id="resume-print"` is what gets printed. */
export default function ResumePreview({ resume, printable = true }) {
  const t = THEMES[resume.template] || THEMES.classic;
  const p = resume.personalInfo;
  const contact = [p.email, p.phone, p.address].filter((s) => s && s.trim());
  const links = [p.linkedIn, p.github, p.portfolio].filter((s) => s && s.trim());
  const skills = clean(resume.skills);
  const achievements = clean(resume.achievements);
  const languages = clean(resume.languages);
  const exp = [...resume.experience.map((e) => ({ ...e, kind: "Experience" })), ...resume.internships.map((e) => ({ ...e, kind: "Internship" }))];
  const isEmpty = !p.fullName.trim() && !resume.summary.trim() && skills.length === 0 && resume.education.length === 0;

  return (
    <article id={printable ? "resume-print" : undefined} aria-label="Resume preview" className={`min-h-[600px] rounded-lg bg-white p-6 shadow-card ring-1 ring-slate-200 sm:p-8 ${t.root}`}>
      <header className={t.header}>
        <h2 className={t.name} style={{ color: resume.template === "modern" ? "#fff" : undefined }}>
          {p.fullName.trim() || "Your Name"}
        </h2>
        {contact.length > 0 && <p className={t.contact}>{contact.join("  •  ")}</p>}
        {links.length > 0 && <p className={`${t.contact} break-all`}>{links.join("  •  ")}</p>}
      </header>

      {isEmpty && <p className="text-center text-sm text-slate-400">Start filling in the form — your resume preview updates as you type.</p>}

      {resume.summary.trim() && (
        <section>
          <h3 className={t.h}>Summary</h3>
          <p className="whitespace-pre-line text-slate-700">{resume.summary}</p>
        </section>
      )}

      {resume.education.length > 0 && (
        <section>
          <h3 className={t.h}>Education</h3>
          {resume.education.map((e, i) => (
            <Entry key={i} title={[e.degree, e.fieldOfStudy].filter(Boolean).join(", ") || "Degree"} sub={[e.institution, e.grade && `Grade: ${e.grade}`].filter(Boolean).join(" · ")} dates={range(e.startYear, e.endYear)} />
          ))}
        </section>
      )}

      {skills.length > 0 && (
        <section>
          <h3 className={t.h}>Technical Skills</h3>
          {resume.template === "modern" ? (
            <ul className="flex flex-wrap gap-1.5">
              {skills.map((s) => (
                <li key={s} className="rounded bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-700">
                  {s}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-700">{skills.join(", ")}</p>
          )}
        </section>
      )}

      {resume.projects.length > 0 && (
        <section>
          <h3 className={t.h}>Projects</h3>
          {resume.projects.map((pr, i) => (
            <Entry key={i} title={pr.title || "Project"} sub={[clean(pr.technologies).join(", "), pr.projectLink].filter(Boolean).join(" · ")}>
              {pr.description}
            </Entry>
          ))}
        </section>
      )}

      {exp.length > 0 && (
        <section>
          <h3 className={t.h}>Experience & Internships</h3>
          {exp.map((e, i) => (
            <Entry key={i} title={[e.position, e.company].filter(Boolean).join(" — ") || e.kind} sub={e.kind} dates={range(e.startDate, e.endDate)}>
              {e.description}
            </Entry>
          ))}
        </section>
      )}

      {resume.certifications.length > 0 && (
        <section>
          <h3 className={t.h}>Certifications</h3>
          {resume.certifications.map((c, i) => (
            <Entry key={i} title={c.name || "Certification"} sub={[c.organization, c.credentialLink].filter(Boolean).join(" · ")} dates={c.issueDate} />
          ))}
        </section>
      )}

      {achievements.length > 0 && (
        <section>
          <h3 className={t.h}>Achievements</h3>
          <ul className="list-disc space-y-0.5 pl-5 text-slate-700">
            {achievements.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </section>
      )}

      {languages.length > 0 && (
        <section>
          <h3 className={t.h}>Languages</h3>
          <p className="text-slate-700">{languages.join(", ")}</p>
        </section>
      )}
    </article>
  );
}
