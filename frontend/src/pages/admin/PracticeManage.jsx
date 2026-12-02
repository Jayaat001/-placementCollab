import { useState } from "react";
import { AlertCircle, ArrowDown, ArrowUp, Info, ListChecks, Pencil, Plus, Timer, Trash2, X } from "lucide-react";
import { DifficultyBadge } from "../../components/Badges";
import ConfirmDialog from "../../components/ConfirmDialog";
import DataTable from "../../components/DataTable";
import ErrorState from "../../components/ErrorState";
import FilterDropdown from "../../components/FilterDropdown";
import FormField from "../../components/FormField";
import Modal from "../../components/Modal";
import PageHeader from "../../components/PageHeader";
import SearchBar from "../../components/SearchBar";
import Spinner from "../../components/Spinner";
import { toast } from "../../components/Toast";
import useApi from "../../hooks/useApi";
import { practiceSetsAdmin } from "../../services/adminService";
import { DIFFICULTIES, PRACTICE_CATEGORIES, practiceCategoryLabel } from "../../utils/format";

const LIMIT = 10;
const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

const blankQuestion = () => ({ key: `q-${Math.random().toString(36).slice(2, 9)}`, question: "", options: ["", "", "", ""], answerIndex: 0, explanation: "" });

const toForm = (set) => ({
  title: set?.title || "",
  slug: set?.slug || "",
  category: set?.category || "aptitude",
  difficulty: set?.difficulty || "Easy",
  durationMinutes: set?.durationMinutes != null ? String(set.durationMinutes) : "15",
  order: set?.order != null ? String(set.order) : "",
  description: set?.description || "",
  questions: Array.isArray(set?.questions)
    ? set.questions.map((q, i) => ({
        key: q._id || `q-${i}`,
        question: q.question || "",
        options: Array.isArray(q.options) && q.options.length ? [...q.options] : ["", ""],
        answerIndex: Number.isInteger(q.answerIndex) ? q.answerIndex : 0,
        explanation: q.explanation || "",
      }))
    : [blankQuestion()],
});

/** Mirrors the API rules for practice sets. Returns { errors, questionErrors[] }. */
const validatePracticeSet = (form) => {
  const errors = {};
  if (!form.title.trim()) errors.title = "Title is required";
  if (!form.category) errors.category = "Category is required";
  if (!form.difficulty) errors.difficulty = "Difficulty is required";
  const dur = Number(form.durationMinutes);
  if (!String(form.durationMinutes).trim() || Number.isNaN(dur) || dur <= 0) errors.durationMinutes = "Duration must be more than 0 minutes";
  if (form.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())) errors.slug = "Use lowercase letters, numbers and hyphens";
  if (form.questions.length === 0) errors.questions = "Add at least one question";
  const questionErrors = form.questions.map((q) => {
    const e = {};
    if (!q.question.trim()) e.question = "Question text is required";
    if (q.options.length < MIN_OPTIONS || q.options.length > MAX_OPTIONS) e.options = `Provide ${MIN_OPTIONS}–${MAX_OPTIONS} options`;
    else if (q.options.some((o) => !String(o).trim())) e.options = "Options cannot be empty";
    if (!(Number.isInteger(q.answerIndex) && q.answerIndex >= 0 && q.answerIndex < q.options.length)) e.answerIndex = "Mark the correct option";
    return e;
  });
  return { errors, questionErrors };
};

const countErrors = ({ errors, questionErrors }) =>
  Object.keys(errors).length + questionErrors.reduce((n, e) => n + Object.keys(e).length, 0);

function QuestionEditor({ q, index, total, error = {}, onChange, onRemove, onMove }) {
  const set = (patch) => onChange({ ...q, ...patch });
  const setOption = (i, value) => set({ options: q.options.map((o, j) => (j === i ? value : o)) });
  const removeOption = (i) => {
    const options = q.options.filter((_, j) => j !== i);
    let answerIndex = q.answerIndex;
    if (i === q.answerIndex) answerIndex = 0;
    else if (i < q.answerIndex) answerIndex -= 1;
    set({ options, answerIndex });
  };
  const n = index + 1;
  return (
    <fieldset className={`rounded-xl border bg-white p-4 ${Object.keys(error).length ? "border-red-300" : "border-line"}`}>
      <legend className="sr-only">Question {n}</legend>
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary-50 text-xs tabular-nums text-primary-700">{n}</span>
          Question {n}
        </span>
        <div className="flex items-center gap-0.5">
          <button type="button" className="btn-icon h-8 w-8" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Move question ${n} up`}>
            <ArrowUp aria-hidden="true" size={15} />
          </button>
          <button type="button" className="btn-icon h-8 w-8" onClick={() => onMove(1)} disabled={index === total - 1} aria-label={`Move question ${n} down`}>
            <ArrowDown aria-hidden="true" size={15} />
          </button>
          <button type="button" className="btn-icon h-8 w-8 hover:bg-red-50 hover:text-red-600" onClick={onRemove} aria-label={`Remove question ${n}`}>
            <Trash2 aria-hidden="true" size={15} />
          </button>
        </div>
      </div>
      <FormField
        as="textarea"
        label={`Question ${n} text`}
        name={`q${n}-text`}
        rows={2}
        required
        className="[&_textarea]:min-h-[64px]"
        value={q.question}
        error={error.question}
        onChange={(e) => set({ question: e.target.value })}
      />
      <div className="mt-4" role="radiogroup" aria-label={`Correct option for question ${n}`}>
        <p className="label">Options — select the correct answer</p>
        <ul className="space-y-2">
          {q.options.map((opt, i) => {
            const letter = String.fromCharCode(65 + i);
            const correct = q.answerIndex === i;
            return (
              <li key={i} className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${correct ? "border-emerald-300 bg-emerald-50/60" : "border-line"}`}>
                <input
                  type="radio"
                  name={`q-${q.key}-answer`}
                  className="h-4 w-4 shrink-0 border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  checked={correct}
                  onChange={() => set({ answerIndex: i })}
                  aria-label={`Mark option ${letter} as correct for question ${n}`}
                />
                <span aria-hidden="true" className="w-4 text-xs font-semibold text-ink-subtle">
                  {letter}
                </span>
                <label htmlFor={`q-${q.key}-opt-${i}`} className="sr-only">
                  Question {n} option {letter}
                </label>
                <input
                  id={`q-${q.key}-opt-${i}`}
                  className="input border-transparent py-1.5 shadow-none"
                  value={opt}
                  placeholder={`Option ${letter}`}
                  onChange={(e) => setOption(i, e.target.value)}
                />
                <button
                  type="button"
                  className="btn-icon h-8 w-8"
                  onClick={() => removeOption(i)}
                  disabled={q.options.length <= MIN_OPTIONS}
                  aria-label={`Remove option ${letter} from question ${n}`}
                >
                  <X aria-hidden="true" size={14} />
                </button>
              </li>
            );
          })}
        </ul>
        {(error.options || error.answerIndex) && (
          <p className="field-error">
            <AlertCircle aria-hidden="true" size={13} /> {error.options || error.answerIndex}
          </p>
        )}
        <button
          type="button"
          className="btn-ghost btn-sm mt-2"
          onClick={() => set({ options: [...q.options, ""] })}
          disabled={q.options.length >= MAX_OPTIONS}
        >
          <Plus aria-hidden="true" size={14} /> Add option
        </button>
      </div>
      <FormField
        as="textarea"
        label="Explanation"
        name={`q${n}-explanation`}
        rows={2}
        className="mt-3 [&_textarea]:min-h-[56px]"
        hint="Shown to students after they submit"
        value={q.explanation}
        onChange={(e) => set({ explanation: e.target.value })}
      />
    </fieldset>
  );
}

function SetEditor({ set, onClose, onSaved }) {
  const isEdit = !!set;
  const missingQuestions = isEdit && !Array.isArray(set.questions);
  const [form, setForm] = useState(() => toForm(set));
  const [result, setResult] = useState({ errors: {}, questionErrors: [] });
  const [saving, setSaving] = useState(false);
  const field = (name) => (e) => {
    setForm((f) => ({ ...f, [name]: e.target.value }));
    if (result.errors[name]) setResult((r) => ({ ...r, errors: { ...r.errors, [name]: undefined } }));
  };
  const setQuestions = (fn) => setForm((f) => ({ ...f, questions: fn(f.questions) }));
  const move = (i, dir) =>
    setQuestions((qs) => {
      const j = i + dir;
      if (j < 0 || j >= qs.length) return qs;
      const next = [...qs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const submit = async (e) => {
    e.preventDefault();
    const v = validatePracticeSet(form);
    setResult(v);
    if (countErrors(v) > 0) return;
    const body = {
      title: form.title.trim(),
      category: form.category,
      difficulty: form.difficulty,
      durationMinutes: Number(form.durationMinutes),
      description: form.description.trim(),
      questions: form.questions.map((q) => ({ question: q.question.trim(), options: q.options.map((o) => o.trim()), answerIndex: q.answerIndex, explanation: q.explanation.trim() })),
    };
    if (form.slug.trim()) body.slug = form.slug.trim();
    if (String(form.order).trim() !== "") body.order = Number(form.order);
    setSaving(true);
    try {
      if (isEdit) await practiceSetsAdmin.update(set._id, body);
      else await practiceSetsAdmin.create(body);
      toast.success(isEdit ? "Practice set updated" : "Practice set created");
      onSaved();
    } catch (err) {
      if (err.errors) setResult((r) => ({ ...r, errors: { ...r.errors, ...err.errors } }));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const total = countErrors(result);

  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      title={isEdit ? "Edit practice set" : "Add practice set"}
      description="Timed multiple-choice set. Answers and explanations are only revealed after a student submits."
      icon={ListChecks}
      size="xl"
      footer={
        <>
          <span className="mr-auto self-center text-xs tabular-nums text-ink-subtle">
            {form.questions.length} question{form.questions.length === 1 ? "" : "s"}
          </span>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="practice-form" className="btn-primary" disabled={saving}>
            {saving && <Spinner size={14} className="[&_svg]:text-white" label="Saving" />}
            {isEdit ? "Save changes" : "Create set"}
          </button>
        </>
      }
    >
      <form id="practice-form" onSubmit={submit} noValidate className="space-y-5 pb-2">
        {total > 0 && (
          <p role="alert" className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
            <AlertCircle aria-hidden="true" size={16} /> Please fix {total} issue{total === 1 ? "" : "s"} before saving.
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Title" name="title" required className="sm:col-span-2" value={form.title} error={result.errors.title} onChange={field("title")} />
          <FormField label="Slug" name="slug" hint="Optional — generated from the title when left blank" value={form.slug} error={result.errors.slug} onChange={field("slug")} />
          <FormField label="Category" name="category" as="select" required options={PRACTICE_CATEGORIES} value={form.category} error={result.errors.category} onChange={field("category")} />
          <FormField label="Difficulty" name="difficulty" as="select" required options={DIFFICULTIES} value={form.difficulty} error={result.errors.difficulty} onChange={field("difficulty")} />
          <FormField label="Duration (minutes)" name="durationMinutes" type="number" min={1} required value={form.durationMinutes} error={result.errors.durationMinutes} onChange={field("durationMinutes")} />
          <FormField label="Display order" name="order" type="number" value={form.order} onChange={field("order")} />
          <FormField label="Description" name="description" as="textarea" className="sm:col-span-2" value={form.description} onChange={field("description")} />
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between gap-3 border-t border-line pt-4">
            <h3 className="section-title">Questions</h3>
            <button type="button" className="btn-secondary btn-sm" onClick={() => setQuestions((qs) => [...qs, blankQuestion()])}>
              <Plus aria-hidden="true" size={14} /> Add question
            </button>
          </div>
          {missingQuestions && (
            <p className="mb-3 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <Info aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
              This set's questions weren't included in the list response. Saving will replace them with the questions below.
            </p>
          )}
          {result.errors.questions && (
            <p className="field-error mb-3">
              <AlertCircle aria-hidden="true" size={13} /> {result.errors.questions}
            </p>
          )}
          <div className="space-y-3">
            {form.questions.map((q, i) => (
              <QuestionEditor
                key={q.key}
                q={q}
                index={i}
                total={form.questions.length}
                error={result.questionErrors[i]}
                onChange={(next) => setQuestions((qs) => qs.map((x, j) => (j === i ? next : x)))}
                onRemove={() => setQuestions((qs) => qs.filter((_, j) => j !== i))}
                onMove={(dir) => move(i, dir)}
              />
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
}

export default function PracticeManage() {
  const [params, setParams] = useState({ q: "", category: "", page: 1 });
  const query = useApi(() => practiceSetsAdmin.list({ ...params, limit: LIMIT }), [JSON.stringify(params)]);
  const [editing, setEditing] = useState(null); // null | { set?: object }
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const items = query.data?.items || [];
  const meta = query.data?.meta || { total: 0, page: 1, limit: LIMIT };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await practiceSetsAdmin.remove(toDelete._id);
      toast.success("Practice set deleted");
      setToDelete(null);
      query.refetch();
    } catch (err) {
      toast.error(err.message);
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: "title",
      header: "Set",
      render: (r) => (
        <div className="min-w-[200px]">
          <p className="font-semibold text-ink">{r.title}</p>
          <p className="text-xs text-ink-subtle">{r.slug}</p>
        </div>
      ),
    },
    { key: "category", header: "Category", render: (r) => <span className="chip">{practiceCategoryLabel(r.category, true)}</span> },
    { key: "difficulty", header: "Difficulty", render: (r) => <DifficultyBadge difficulty={r.difficulty} /> },
    {
      key: "durationMinutes",
      header: "Duration",
      render: (r) => (
        <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums text-ink-muted">
          <Timer aria-hidden="true" size={14} /> {r.durationMinutes ?? "—"} min
        </span>
      ),
    },
    { key: "questions", header: "Questions", className: "tabular-nums", render: (r) => r.questionCount ?? r.questions?.length ?? "—" },
    {
      key: "__actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-px whitespace-nowrap text-right",
      render: (r) => (
        <div className="flex justify-end gap-1">
          <button type="button" className="btn-icon" onClick={() => setEditing({ set: r })} aria-label={`Edit ${r.title}`} title="Edit">
            <Pencil aria-hidden="true" size={16} />
          </button>
          <button type="button" className="btn-icon hover:bg-red-50 hover:text-red-600" onClick={() => setToDelete(r)} aria-label={`Delete ${r.title}`} title="Delete">
            <Trash2 aria-hidden="true" size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Content" title="Practice tests" description="Timed multiple-choice sets for aptitude, reasoning, verbal and technical preparation." />
      <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-end">
        <div className="min-w-0 flex-1">
          <span className="label">Search</span>
          <SearchBar label="Search practice sets" placeholder="Search sets by title…" value={params.q} onSearch={(v) => setParams((p) => ({ ...p, q: v, page: 1 }))} />
        </div>
        <FilterDropdown
          label="Category"
          value={params.category}
          onChange={(v) => setParams((p) => ({ ...p, category: v, page: 1 }))}
          options={PRACTICE_CATEGORIES}
          allLabel="All categories"
          className="lg:w-52"
        />
        <button type="button" className="btn-primary" onClick={() => setEditing({})}>
          <Plus aria-hidden="true" size={16} /> Add practice set
        </button>
      </div>
      {query.error ? (
        <ErrorState message={query.error.message} onRetry={query.refetch} />
      ) : (
        <DataTable
          caption="Practice sets"
          columns={columns}
          rows={items}
          loading={query.loading && !query.data}
          emptyIcon={ListChecks}
          emptyTitle="No practice sets found"
          emptyDescription="Try another category or create the first set."
          pagination={{ page: meta.page || params.page, limit: meta.limit || LIMIT, total: meta.total || 0, onPageChange: (p) => setParams((s) => ({ ...s, page: p })) }}
        />
      )}
      {editing && (
        <SetEditor
          key={editing.set?._id || "new"}
          set={editing.set}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            query.refetch();
          }}
        />
      )}
      <ConfirmDialog
        open={!!toDelete}
        title="Delete practice set?"
        message={`“${toDelete?.title || ""}” and all of its attempts will be permanently deleted.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
