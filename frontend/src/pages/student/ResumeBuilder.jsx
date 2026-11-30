import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, FilePlus2, FileText, Pencil, Printer, Save, Trash2 } from "lucide-react";
import ConfirmDialog from "../../components/ConfirmDialog";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import FormField from "../../components/FormField";
import PageHeader from "../../components/PageHeader";
import ProgressBar from "../../components/ProgressBar";
import Spinner, { Skeleton } from "../../components/Spinner";
import { toast } from "../../components/Toast";
import RepeatableSection from "../../components/resume/RepeatableSection";
import ResumePreview from "../../components/resume/ResumePreview";
import StringListEditor from "../../components/resume/StringListEditor";
import { EMPTY_ENTRIES, TEMPLATES, computeCompletion, emptyResume, toEditable, toPayload, validateResume } from "../../components/resume/resumeModel";
import useApi from "../../hooks/useApi";
import { createResume, deleteResume, getResumes, updateResume } from "../../services/resumeService";
import { formatDate } from "../../utils/format";
import { STORAGE_KEYS, readJSON, removeKey, writeJSON } from "../../utils/storage";

export const DRAFT_DELAY = 600;

const PERSONAL_FIELDS = [
  { name: "fullName", label: "Full name", required: true, autoComplete: "name" },
  { name: "email", label: "Email", required: true, type: "email", autoComplete: "email" },
  { name: "phone", label: "Phone", autoComplete: "tel" },
  { name: "address", label: "Location / address" },
  { name: "linkedIn", label: "LinkedIn URL" },
  { name: "github", label: "GitHub URL" },
  { name: "portfolio", label: "Portfolio URL" },
];

const SECTIONS = {
  education: {
    title: "Education",
    singular: "Education",
    fields: [
      { name: "degree", label: "Degree" },
      { name: "institution", label: "Institution" },
      { name: "fieldOfStudy", label: "Field of study" },
      { name: "grade", label: "Grade / CGPA" },
      { name: "startYear", label: "Start year" },
      { name: "endYear", label: "End year" },
    ],
  },
  projects: {
    title: "Projects",
    singular: "Project",
    fields: [
      { name: "title", label: "Project title" },
      { name: "projectLink", label: "Project link" },
      { name: "technologies", label: "Technologies", type: "list", wide: true, placeholder: "React, Node.js, MongoDB" },
      { name: "description", label: "Description", type: "textarea" },
    ],
  },
  experience: {
    title: "Experience",
    singular: "Experience",
    fields: [
      { name: "company", label: "Company" },
      { name: "position", label: "Position" },
      { name: "startDate", label: "Start date", placeholder: "Jun 2025" },
      { name: "endDate", label: "End date", placeholder: "Present" },
      { name: "description", label: "Description", type: "textarea" },
    ],
  },
  internships: {
    title: "Internships",
    singular: "Internship",
    fields: [
      { name: "company", label: "Company" },
      { name: "position", label: "Role" },
      { name: "startDate", label: "Start date", placeholder: "May 2025" },
      { name: "endDate", label: "End date", placeholder: "Jul 2025" },
      { name: "description", label: "Description", type: "textarea" },
    ],
  },
  certifications: {
    title: "Certifications",
    singular: "Certification",
    fields: [
      { name: "name", label: "Certification name" },
      { name: "organization", label: "Issuing organisation" },
      { name: "issueDate", label: "Issue date" },
      { name: "credentialLink", label: "Credential link" },
    ],
  },
};

function Section({ title, description, children }) {
  return (
    <section className="card-pad space-y-4" aria-label={title}>
      <div>
        <h2 className="section-title">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-ink-subtle">{description}</p>}
      </div>
      {children}
    </section>
  );
}

const loadDraft = () => {
  const d = readJSON(STORAGE_KEYS.resumeDraft, null);
  if (!d || typeof d !== "object" || !d.resume) return null;
  return { id: typeof d.id === "string" ? d.id : null, resume: toEditable(d.resume) };
};

export default function ResumeBuilder() {
  const [initialDraft] = useState(loadDraft);
  const [resume, setResume] = useState(() => initialDraft?.resume || emptyResume());
  const [currentId, setCurrentId] = useState(() => initialDraft?.id || null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const listQ = useApi(getResumes, []);
  const skipFirstSave = useRef(true);

  useEffect(() => {
    if (initialDraft) toast("Restored your unsaved resume draft", { id: "draft-restored" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Autosave the working copy to localStorage (debounced)
  useEffect(() => {
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return undefined;
    }
    const t = setTimeout(() => {
      writeJSON(STORAGE_KEYS.resumeDraft, { id: currentId, resume, savedAt: new Date().toISOString() });
      setDraftSavedAt(new Date());
    }, DRAFT_DELAY);
    return () => clearTimeout(t);
  }, [resume, currentId]);

  const update = (key, value) => setResume((r) => ({ ...r, [key]: value }));
  const updatePersonal = (name, value) => {
    setResume((r) => ({ ...r, personalInfo: { ...r.personalInfo, [name]: value } }));
    const k = `personalInfo.${name}`;
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const startNew = () => {
    setResume(emptyResume());
    setCurrentId(null);
    setErrors({});
    removeKey(STORAGE_KEYS.resumeDraft);
    toast("Started a new resume");
  };

  const loadSaved = (r) => {
    setResume(toEditable(r));
    setCurrentId(r._id);
    setErrors({});
    toast.success(`Loaded “${r.title || "resume"}”`);
    window.scrollTo?.({ top: 0, behavior: "smooth" });
  };

  const save = async () => {
    const v = validateResume(resume);
    setErrors(v);
    if (Object.keys(v).length) {
      toast.error("Please fix the highlighted fields");
      return;
    }
    setSaving(true);
    try {
      const payload = toPayload(resume);
      const saved = currentId ? await updateResume(currentId, payload) : await createResume(payload);
      if (saved?._id) setCurrentId(saved._id);
      toast.success(currentId ? "Resume updated" : "Resume saved");
      listQ.refetch();
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteResume(toDelete._id);
      if (toDelete._id === currentId) {
        setCurrentId(null);
      }
      toast.success("Resume deleted");
      setToDelete(null);
      listQ.refetch();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const completion = computeCompletion(resume);
  const saved = listQ.data || [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Resume builder"
        title="Build your resume"
        description="Your work is auto-saved as a draft in this browser. Save to your account to keep it, and export a PDF with your browser's print dialog."
        actions={
          <>
            <button type="button" className="btn-secondary" onClick={startNew}>
              <FilePlus2 aria-hidden="true" size={16} /> New
            </button>
            <button type="button" className="btn-secondary" onClick={() => window.print()}>
              <Printer aria-hidden="true" size={16} /> Export PDF
            </button>
            <button type="button" className="btn-primary" onClick={save} disabled={saving}>
              {saving ? <Spinner size={16} className="[&_svg]:text-white" label="Saving" /> : <Save aria-hidden="true" size={16} />}
              {currentId ? "Update resume" : "Save resume"}
            </button>
          </>
        }
      />

      <div className="no-print card-pad flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <ProgressBar value={completion} label="Resume completion" />
        </div>
        <p className="flex items-center gap-1.5 text-xs text-ink-subtle" aria-live="polite">
          {draftSavedAt ? (
            <>
              <CheckCircle2 aria-hidden="true" size={14} className="text-emerald-600" /> Draft saved locally at {draftSavedAt.toLocaleTimeString()}
            </>
          ) : (
            "Draft auto-saves as you type"
          )}
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="no-print min-w-0 space-y-5">
          <Section title="Resume details">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Resume title" name="title" value={resume.title} onChange={(e) => update("title", e.target.value)} hint="Only you see this" />
              <div>
                <span className="label" id="template-label">
                  Template
                </span>
                <div role="radiogroup" aria-labelledby="template-label" className="grid grid-cols-3 gap-2">
                  {TEMPLATES.map((t) => (
                    <label
                      key={t.value}
                      title={t.description}
                      className={`cursor-pointer rounded-lg border px-2 py-2 text-center text-xs font-semibold transition-colors focus-within:ring-2 focus-within:ring-primary ${
                        resume.template === t.value ? "border-primary bg-primary-50 text-primary-700" : "border-slate-200 text-ink-muted hover:border-slate-300"
                      }`}
                    >
                      <input type="radio" name="template" value={t.value} checked={resume.template === t.value} onChange={() => update("template", t.value)} className="sr-only" />
                      {t.label}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </Section>

          <Section title="Personal information & contact">
            <div className="grid gap-4 sm:grid-cols-2">
              {PERSONAL_FIELDS.map((f) => (
                <FormField
                  key={f.name}
                  label={f.label}
                  name={f.name}
                  type={f.type || "text"}
                  required={f.required}
                  autoComplete={f.autoComplete}
                  value={resume.personalInfo[f.name]}
                  onChange={(e) => updatePersonal(f.name, e.target.value)}
                  error={errors[`personalInfo.${f.name}`] || errors[f.name]}
                />
              ))}
            </div>
          </Section>

          <Section title="Career objective / summary">
            <FormField as="textarea" label="Summary" name="summary" value={resume.summary} onChange={(e) => update("summary", e.target.value)} placeholder="2–3 sentences about your goals and strengths" error={errors.summary} />
          </Section>

          <Section title="Education">
            <RepeatableSection {...SECTIONS.education} items={resume.education} emptyEntry={EMPTY_ENTRIES.education} onChange={(v) => update("education", v)} />
          </Section>

          <Section title="Technical skills" description="Add at least 3 skills. Press Enter or separate with commas.">
            <StringListEditor label="Skills" singular="skill" items={resume.skills} onChange={(v) => update("skills", v)} placeholder="e.g. JavaScript, React" />
          </Section>

          <Section title="Projects">
            <RepeatableSection {...SECTIONS.projects} items={resume.projects} emptyEntry={EMPTY_ENTRIES.projects} onChange={(v) => update("projects", v)} />
          </Section>

          <Section title="Internships">
            <RepeatableSection {...SECTIONS.internships} items={resume.internships} emptyEntry={EMPTY_ENTRIES.internships} onChange={(v) => update("internships", v)} />
          </Section>

          <Section title="Experience">
            <RepeatableSection {...SECTIONS.experience} items={resume.experience} emptyEntry={EMPTY_ENTRIES.experience} onChange={(v) => update("experience", v)} />
          </Section>

          <Section title="Certifications">
            <RepeatableSection {...SECTIONS.certifications} items={resume.certifications} emptyEntry={EMPTY_ENTRIES.certifications} onChange={(v) => update("certifications", v)} />
          </Section>

          <Section title="Achievements & languages">
            <StringListEditor label="Achievements" singular="achievement" items={resume.achievements} onChange={(v) => update("achievements", v)} placeholder="e.g. Winner, college hackathon 2025" />
            <StringListEditor label="Languages" singular="language" items={resume.languages} onChange={(v) => update("languages", v)} placeholder="e.g. English, Hindi" />
          </Section>

          {Object.values(errors).some(Boolean) && (
            <p role="alert" className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              <AlertCircle aria-hidden="true" size={16} /> Some fields need attention before saving.
            </p>
          )}
        </div>

        <div className="min-w-0">
          <div className="xl:sticky xl:top-24">
            <h2 className="no-print mb-3 text-sm font-semibold uppercase tracking-wide text-ink-subtle">Live preview</h2>
            <ResumePreview resume={resume} />
          </div>
        </div>
      </div>

      <section className="no-print space-y-3" aria-labelledby="saved-resumes-heading">
        <h2 id="saved-resumes-heading" className="text-lg font-semibold">
          Saved resumes
        </h2>
        {listQ.error ? (
          <ErrorState message={listQ.error.message} onRetry={listQ.refetch} />
        ) : listQ.loading && !listQ.data ? (
          <div className="card-pad space-y-2" role="status" aria-label="Loading saved resumes">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ) : saved.length === 0 ? (
          <EmptyState icon={FileText} title="No saved resumes yet" description="Save your resume to keep it in your account and reopen it later." />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {saved.map((r) => (
              <li key={r._id} className={`card-pad flex flex-col gap-3 ${r._id === currentId ? "ring-2 ring-primary" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{r.title || "Untitled resume"}</p>
                    <p className="text-xs capitalize text-ink-subtle">
                      {r.template} template · updated {formatDate(r.updatedAt)}
                    </p>
                  </div>
                  {r._id === currentId && <span className="badge bg-primary-50 text-primary-700">Editing</span>}
                </div>
                <ProgressBar value={r.completion || 0} label="Completion" size="sm" />
                <div className="flex gap-2">
                  <button type="button" className="btn-secondary btn-sm" onClick={() => loadSaved(r)} aria-label={`Open ${r.title || "resume"}`}>
                    <Pencil aria-hidden="true" size={14} /> Open
                  </button>
                  <button type="button" className="btn-ghost btn-sm text-red-600 hover:bg-red-50" onClick={() => setToDelete(r)} aria-label={`Delete ${r.title || "resume"}`}>
                    <Trash2 aria-hidden="true" size={14} /> Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete resume?"
        message={`“${toDelete?.title || "This resume"}” will be permanently removed from your account.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
