import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import ConfirmDialog from "../ConfirmDialog";
import DataTable from "../DataTable";
import ErrorState from "../ErrorState";
import FilterDropdown from "../FilterDropdown";
import FormField from "../FormField";
import Modal from "../Modal";
import Pagination from "../Pagination";
import SearchBar from "../SearchBar";
import Spinner from "../Spinner";
import { toast } from "../Toast";
import useApi from "../../hooks/useApi";

const LIMIT = 10;

/** Field → form value (strings), handling arrays, populated refs and booleans. */
const toFormValue = (field, value) => {
  if (field.type === "checkbox") return Boolean(value ?? field.default ?? false);
  if (field.type === "list") return Array.isArray(value) ? value.join(", ") : value ?? "";
  if (field.type === "lines") return Array.isArray(value) ? value.join("\n") : value ?? "";
  if (value && typeof value === "object" && value._id) return value._id;
  return value == null ? field.default ?? "" : String(value);
};

const toBodyValue = (field, value) => {
  if (field.type === "checkbox") return Boolean(value);
  if (field.type === "list") return String(value).split(",").map((s) => s.trim()).filter(Boolean);
  if (field.type === "lines") return String(value).split("\n").map((s) => s.trim()).filter(Boolean);
  if (field.type === "number") return value === "" ? undefined : Number(value);
  return typeof value === "string" ? value.trim() : value;
};

/**
 * Generic admin CRUD screen: search, filters, paginated DataTable, add/edit modal, delete confirm.
 * fields: [{ name, label, type?: text|textarea|select|number|list|lines|checkbox, options?, required?, hint?, omitIfEmpty? }]
 * filters: [{ name, label, options, allLabel }]
 */
export default function CrudManager({ entityName, service, columns, fields, filters = [], searchPlaceholder = "Search…", onChanged }) {
  const [params, setParams] = useState(() => ({ q: "", page: 1, ...Object.fromEntries(filters.map((f) => [f.name, ""])) }));
  const query = useApi(() => service.list({ ...params, limit: LIMIT }), [JSON.stringify(params)]);
  const [editing, setEditing] = useState(null); // null | { item?: object }
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const setParam = (name, value) => setParams((p) => ({ ...p, [name]: value, page: 1 }));

  const openForm = (item) => {
    setForm(Object.fromEntries(fields.map((f) => [f.name, toFormValue(f, item?.[f.name])])));
    setErrors({});
    setEditing({ item });
  };

  const validate = () => {
    const e = {};
    fields.forEach((f) => {
      if (f.required && f.type !== "checkbox" && !String(form[f.name] ?? "").trim()) e[f.name] = `${f.label} is required`;
    });
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length) return;
    const body = {};
    fields.forEach((f) => {
      const val = toBodyValue(f, form[f.name]);
      if (f.omitIfEmpty && (val === "" || val === undefined)) return;
      if (val !== undefined) body[f.name] = val;
    });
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

  const rowLabel = (row) => row[columns[0].key] || entityName;
  const allColumns = [
    ...columns,
    {
      key: "__actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-px whitespace-nowrap text-right",
      render: (row) => (
        <div className="flex justify-end gap-1">
          <button type="button" className="btn-icon" onClick={() => openForm(row)} aria-label={`Edit ${rowLabel(row)}`}>
            <Pencil aria-hidden="true" size={16} />
          </button>
          <button type="button" className="btn-icon hover:bg-red-50 hover:text-red-600" onClick={() => setToDelete(row)} aria-label={`Delete ${rowLabel(row)}`}>
            <Trash2 aria-hidden="true" size={16} />
          </button>
        </div>
      ),
    },
  ];

  const items = query.data?.items || [];
  const meta = query.data?.meta || { total: 0, page: 1, limit: LIMIT };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="flex-1">
          <span className="label">Search</span>
          <SearchBar label={`Search ${entityName.toLowerCase()}s`} placeholder={searchPlaceholder} value={params.q} onSearch={(v) => setParam("q", v)} />
        </div>
        {filters.map((f) => (
          <FilterDropdown key={f.name} label={f.label} value={params[f.name]} onChange={(v) => setParam(f.name, v)} options={f.options} allLabel={f.allLabel || "All"} className="lg:w-52" />
        ))}
        <button type="button" className="btn-primary" onClick={() => openForm(null)}>
          <Plus aria-hidden="true" size={16} /> Add {entityName.toLowerCase()}
        </button>
      </div>

      {query.error ? (
        <ErrorState message={query.error.message} onRetry={query.refetch} />
      ) : (
        <>
          <DataTable caption={`${entityName} list`} columns={allColumns} rows={items} loading={query.loading && !query.data} emptyTitle={`No ${entityName.toLowerCase()}s found`} emptyDescription="Try changing the search or add a new one." />
          <Pagination page={meta.page || params.page} limit={meta.limit || LIMIT} total={meta.total || 0} onPageChange={(p) => setParams((s) => ({ ...s, page: p }))} />
        </>
      )}

      <Modal
        open={!!editing}
        onClose={() => !saving && setEditing(null)}
        title={editing?.item ? `Edit ${entityName.toLowerCase()}` : `Add ${entityName.toLowerCase()}`}
        size="lg"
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
        <form id="crud-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) =>
            f.type === "checkbox" ? (
              <label key={f.name} className="flex items-center gap-2 text-sm font-medium text-ink sm:col-span-2">
                <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" checked={!!form[f.name]} onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.checked }))} />
                {f.label}
              </label>
            ) : (
              <FormField
                key={f.name}
                className={["textarea", "lines"].includes(f.type) || f.wide ? "sm:col-span-2" : ""}
                as={f.type === "select" ? "select" : ["textarea", "lines"].includes(f.type) ? "textarea" : "input"}
                type={["select", "textarea", "lines"].includes(f.type) ? undefined : f.type === "number" ? "number" : f.inputType || "text"}
                label={f.label}
                name={f.name}
                required={f.required}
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
