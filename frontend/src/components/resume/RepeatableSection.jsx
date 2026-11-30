import { Plus, Trash2 } from "lucide-react";
import FormField from "../FormField";

/**
 * Editable list of structured entries.
 * fields: [{ name, label, type?: "text"|"textarea"|"list", placeholder?, wide? }]
 * "list" fields are string arrays edited as comma-separated text.
 */
export default function RepeatableSection({ title, singular, items, fields, emptyEntry, onChange }) {
  const update = (idx, name, value) => onChange(items.map((it, i) => (i === idx ? { ...it, [name]: value } : it)));
  const remove = (idx) => onChange(items.filter((_, i) => i !== idx));
  const add = () => onChange([...items, structuredClone(emptyEntry)]);

  return (
    <div className="space-y-3">
      {items.length === 0 && <p className="text-sm text-ink-subtle">No {title.toLowerCase()} added yet.</p>}
      {items.map((item, idx) => (
        <fieldset key={idx} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <legend className="text-sm font-semibold text-ink">
              {singular} {idx + 1}
            </legend>
            <button type="button" className="btn-ghost btn-sm text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => remove(idx)} aria-label={`Remove ${singular.toLowerCase()} ${idx + 1}`}>
              <Trash2 aria-hidden="true" size={14} /> Remove
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <FormField
                key={f.name}
                className={f.wide || f.type === "textarea" ? "sm:col-span-2" : ""}
                as={f.type === "textarea" ? "textarea" : "input"}
                label={f.label}
                name={`${singular}-${idx}-${f.name}`}
                placeholder={f.placeholder}
                value={f.type === "list" ? (item[f.name] || []).join(",") : item[f.name] ?? ""}
                hint={f.type === "list" ? "Separate with commas" : undefined}
                onChange={(e) => update(idx, f.name, f.type === "list" ? e.target.value.split(",") : e.target.value)}
              />
            ))}
          </div>
        </fieldset>
      ))}
      <button type="button" className="btn-secondary btn-sm" onClick={add}>
        <Plus aria-hidden="true" size={15} /> Add {singular.toLowerCase()}
      </button>
    </div>
  );
}
