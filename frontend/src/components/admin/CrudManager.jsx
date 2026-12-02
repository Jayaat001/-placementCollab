import { useState } from "react";
import { AlertCircle, Pencil, Plus, Trash2 } from "lucide-react";
import ConfirmDialog from "../ConfirmDialog";
import DataTable from "../DataTable";
import ErrorState from "../ErrorState";
import FilterDropdown from "../FilterDropdown";
import FormField from "../FormField";
import Modal from "../Modal";
import SearchBar from "../SearchBar";
import Spinner from "../Spinner";
import { toast } from "../Toast";
import useApi from "../../hooks/useApi";
import { fromDateInput, toDateInput } from "../../utils/dates";
import { getPath, setPath } from "./objectPath";

const LIMIT = 10;

/** Field → form value (strings), handling arrays, populated refs, dates and booleans. */
const toFormValue = (field, value) => {
  if (field.type === "checkbox") return Boolean(value ?? field.default ?? false);
  if (field.type === "list") return Array.isArray(value) ? value.join(", ") : value ?? "";
  if (field.type === "lines") return Array.isArray(value) ? value.join("\n") : value ?? "";
  if (field.type === "date") return toDateInput(value);
  if (value && typeof value === "object" && value._id) return value._id;
  return value == null ? field.default ?? "" : String(value);
};

const toBodyValue = (field, value) => {
  if (field.type === "checkbox") return Boolean(value);
  if (field.type === "list") {
    const parts = String(value ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    return field.numeric ? parts.map(Number).filter((n) => !Number.isNaN(n)) : parts;
  }
  if (field.type === "lines") return String(value ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  if (field.type === "number") return value === "" || value == null ? undefined : Number(value);
  if (field.type === "date") return value ? fromDateInput(value) : field.required ? undefined : null;
  return typeof value === "string" ? value.trim() : value;
};

/**
 * Generic admin CRUD screen: search, filters, paginated DataTable, add/edit modal, delete confirm.
 * fields: [{ name (dotted paths allowed), label, type?: text|textarea|select|number|list|lines|checkbox|date,
 *            options?, required?, hint?, omitIfEmpty?, numeric? (list), wide?, inputType?, min?, max?, step? }]
 * filters: [{ name, label, options, allLabel, default? }]
 * validate(form) → { [field]: message } extra checks merged with required checks
 * rowActions(row) → extra buttons rendered before edit/delete
 * transformBody(body, form) → final request body
 */
export default function CrudManager({
  entityName,
  service,
  columns,
  fields,
  filters = [],
  searchPlaceholder = "Search…",
  onChanged,
  validate: validateExtra,
  rowActions,
  transformBody,
  modalSize = "lg",
  formIntro,
  emptyIcon,
}) {
  const [params, setParams] = useState(() => ({ q: "", page: 1, ...Object.fromEntries(filters.map((f) => [f.name, f.default ?? ""])) }));
  const query = useApi(() => service.list({ ...params, limit: LIMIT }), [JSON.stringify(params)]);
  const [editing, setEditing] = useState(null); // null | { item?: object }
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const dataFields = fields.filter((f) => f.type !== "section");
  const setParam = (name, value) => setParams((p) => ({ ...p, [name]: value, page: 1 }));

  const openForm = (item) => {
    setForm(Object.fromEntries(dataFields.map((f) => [f.name, toFormValue(f, item ? getPath(item, f.name) : undefined)])));
    setErrors({});
    setEditing({ item });
  };

  const validate = () => {
    const e = {};
    dataFields.forEach((f) => {
      if (f.required && f.type !== "checkbox" && !String(form[f.name] ?? "").trim()) e[f.name] = `${f.label} is required`;
    });
    const extra = validateExtra ? validateExtra(form) || {} : {};
    Object.entries(extra).forEach(([k, v]) => {
      if (v && !e[k]) e[k] = v;
    });
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length) return;
    let body = {};
    dataFields.forEach((f) => {
      const val = toBodyValue(f, form[f.name]);
      if (f.omitIfEmpty && (val === "" || val === undefined || val === null)) return;
      if (val !== undefined) setPath(body, f.name, val);
    });
    if (transformBody) body = transformBody(body, form) ?? body;
    setSaving(true);
    try {
      if (editing.item) await service.update(editing.item._id, body);
      else await service.create(body);
      toast.success(`${entityName} ${editing.item ? "updated" : "created"}`);
      setEditing(null);
      query.refetch();
      onChanged?.();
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
      await service.remove(toDelete._id);
      toast.success(`${entityName} deleted`);
      setToDelete(null);
      query.refetch();
      onChanged?.();
    } catch (err) {
      toast.error(err.message);
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const rowLabel = (row) => {
    const v = row[columns[0].key];
    return typeof v === "string" || typeof v === "number" ? v : entityName;
  };
  const allColumns = [
    ...columns,
    {
      key: "__actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-px whitespace-nowrap text-right",
      render: (row) => (
        <div className="flex justify-end gap-1">
          {rowActions?.(row)}
          <button type="button" className="btn-icon" onClick={() => openForm(row)} aria-label={`Edit ${rowLabel(row)}`} title="Edit">
            <Pencil aria-hidden="true" size={16} />
          </button>
          <button type="button" className="btn-icon hover:bg-red-50 hover:text-red-600" onClick={() => setToDelete(row)} aria-label={`Delete ${rowLabel(row)}`} title="Delete">
            <Trash2 aria-hidden="true" size={16} />
          </button>
        </div>
      ),
    },
  ];

  const items = query.data?.items || [];
  const meta = query.data?.meta || { total: 0, page: 1, limit: LIMIT };
  const errorCount = Object.values(errors).filter(Boolean).length;

  return (
    <div className="space-y-4">
      <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-end">
        <div className="min-w-0 flex-1">
          <span className="label">Search</span>
          <SearchBar label={`Search ${entityName.toLowerCase()}s`} placeholder={searchPlaceholder} value={params.q} onSearch={(v) => setParam("q", v)} />
        </div>
        {filters.map((f) => (
          <FilterDropdown
            key={f.name}
            label={f.label}
            value={params[f.name]}
            onChange={(v) => setParam(f.name, v)}
            options={f.options}
            allLabel={f.allLabel === null ? undefined : f.allLabel || "All"}
            className="lg:w-48"
          />
        ))}
        <button type="button" className="btn-primary lg:ml-1" onClick={() => openForm(null)}>
          <Plus aria-hidden="true" size={16} /> Add {entityName.toLowerCase()}
        </button>
      </div>

      {query.error ? (
        <ErrorState message={query.error.message} onRetry={query.refetch} />
      ) : (
        <DataTable
          caption={`${entityName} list`}
          columns={allColumns}
          rows={items}
          loading={query.loading && !query.data}
          emptyIcon={emptyIcon}
          emptyTitle={`No ${entityName.toLowerCase()}s found`}
          emptyDescription="Try changing the search or filters, or add a new one."
          pagination={{ page: meta.page || params.page, limit: meta.limit || LIMIT, total: meta.total || 0, onPageChange: (p) => setParams((s) => ({ ...s, page: p })) }}
        />
      )}

      <Modal
        open={!!editing}
        onClose={() => !saving && setEditing(null)}
        title={editing?.item ? `Edit ${entityName.toLowerCase()}` : `Add ${entityName.toLowerCase()}`}
        size={modalSize}
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setEditing(null)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="crud-form" className="btn-primary" disabled={saving}>
              {saving && <Spinner size={14} className="[&_svg]:text-white" label="Saving" />}
              {editing?.item ? "Save changes" : `Create ${entityName.toLowerCase()}`}
            </button>
          </>
        }
      >
        {formIntro}
        {errorCount > 0 && (
          <p role="alert" className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
            <AlertCircle aria-hidden="true" size={16} /> Please fix {errorCount} field{errorCount === 1 ? "" : "s"} below.
          </p>
        )}
        <form id="crud-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) =>
            f.type === "section" ? (
              <p key={f.name} className="border-t border-line pt-4 text-xs font-semibold uppercase tracking-[0.08em] text-ink-subtle sm:col-span-2">
                {f.label}
              </p>
            ) : f.type === "checkbox" ? (
              <label key={f.name} className="flex items-center gap-2 text-sm font-medium text-ink sm:col-span-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                  checked={!!form[f.name]}
                  onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.checked }))}
                />
                {f.label}
              </label>
            ) : (
              <FormField
                key={f.name}
                className={["textarea", "lines"].includes(f.type) || f.wide ? "sm:col-span-2" : ""}
                as={f.type === "select" ? "select" : ["textarea", "lines"].includes(f.type) ? "textarea" : "input"}
                type={
                  ["select", "textarea", "lines"].includes(f.type) ? undefined : f.type === "number" ? "number" : f.type === "date" ? "date" : f.inputType || "text"
                }
                label={f.label}
                name={f.name}
                required={f.required}
                min={f.min}
                max={f.max}
                step={f.step}
                placeholder={f.placeholder}
                hint={f.hint || (f.type === "list" ? "Separate with commas" : f.type === "lines" ? "One per line" : undefined)}
                options={f.type === "select" ? f.options : undefined}
                value={form[f.name] ?? ""}
                error={errors[f.name]}
                onChange={(e) => {
                  setForm((s) => ({ ...s, [f.name]: e.target.value }));
                  if (errors[f.name]) setErrors((er) => ({ ...er, [f.name]: undefined }));
                }}
              >
                {f.type === "select" ? <option value="">Select…</option> : null}
              </FormField>
            )
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title={`Delete ${entityName.toLowerCase()}?`}
        message={`“${toDelete ? rowLabel(toDelete) : ""}” will be permanently deleted, along with related progress and bookmarks.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
