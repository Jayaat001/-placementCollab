import { useState } from "react";
import { CheckCircle2, Pencil, Plus, Trash2, XCircle } from "lucide-react";
import Avatar from "../../components/Avatar";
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
import { useAuth } from "../../context/AuthContext";
import useApi from "../../hooks/useApi";
import { createUser, deleteUser, getUsers, updateUser } from "../../services/adminService";
import { ROLES, ROLE_LABELS, formatDate } from "../../utils/format";
import { isEmail } from "../../utils/validation";

const LIMIT = 10;
const ROLE_OPTIONS = ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }));

export const validateUserForm = (form, isEdit) => {
  const e = {};
  if (!form.name.trim()) e.name = "Name is required";
  if (!isEdit) {
    if (!form.email.trim()) e.email = "Email is required";
    else if (!isEmail(form.email)) e.email = "Enter a valid email address";
    if (!form.password) e.password = "Password is required";
    else if (form.password.length < 6) e.password = "Password must be at least 6 characters";
  }
  if (!ROLES.includes(form.role)) e.role = "Choose a role";
  return e;
};

function UserFormModal({ open, user, onClose, onSaved }) {
  const isEdit = !!user;
  const [form, setForm] = useState(() => ({ name: user?.name || "", email: user?.email || "", password: "", role: user?.role || "student", isActive: user?.isActive ?? true }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (name) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const v = validateUserForm(form, isEdit);
    setErrors(v);
    if (Object.keys(v).length) return;
    setSaving(true);
    try {
      const saved = isEdit
        ? await updateUser(user._id, { name: form.name.trim(), role: form.role, isActive: form.isActive })
        : await createUser({ name: form.name.trim(), email: form.email.trim(), password: form.password, role: form.role });
      toast.success(isEdit ? "User updated" : "User created");
      onSaved(saved);
    } catch (err) {
      if (err.status === 409) setErrors((er) => ({ ...er, email: err.message || "Email already in use" }));
      if (err.errors) setErrors((er) => ({ ...er, ...err.errors }));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title={isEdit ? "Edit user" : "Add user"}
      description={isEdit ? user.email : "Create an account for any role."}
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="user-form" className="btn-primary" disabled={saving}>
            {saving && <Spinner size={14} className="[&_svg]:text-white" label="Saving" />}
            {isEdit ? "Save changes" : "Create user"}
          </button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} noValidate className="space-y-4">
        <FormField label="Name" name="name" value={form.name} onChange={set("name")} error={errors.name} required />
        {!isEdit && (
          <>
            <FormField label="Email" name="email" type="email" value={form.email} onChange={set("email")} error={errors.email} required />
            <FormField label="Password" name="password" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} error={errors.password} hint="At least 6 characters" required />
          </>
        )}
        <FormField as="select" label="Role" name="role" value={form.role} onChange={set("role")} error={errors.role} options={ROLE_OPTIONS} required />
        {isEdit && (
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" checked={form.isActive} onChange={set("isActive")} />
            Account is active
          </label>
        )}
      </form>
    </Modal>
  );
}

export default function Users() {
  const { user: me } = useAuth();
  const [params, setParams] = useState({ q: "", role: "", page: 1 });
  const query = useApi(() => getUsers({ ...params, limit: LIMIT }), [params.q, params.role, params.page]);
  const [modal, setModal] = useState(null); // { user?: User }
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const replaceRow = (u) => query.setData((d) => (d ? { ...d, items: d.items.map((x) => (x._id === u._id ? { ...x, ...u } : x)) } : d));

  const patch = async (u, changes, successMsg) => {
    try {
      const updated = await updateUser(u._id, changes);
      replaceRow(updated || { _id: u._id, ...changes });
      toast.success(successMsg);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteUser(toDelete._id);
      toast.success("User deleted");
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
      key: "name",
      header: "User",
      render: (u) => (
        <div className="flex items-center gap-3">
          <Avatar user={u} size={32} />
          <div className="min-w-0">
            <p className="font-semibold">
              {u.name}
              {u._id === me?._id && <span className="ml-1 text-xs font-medium text-ink-subtle">(you)</span>}
            </p>
            <p className="text-xs text-ink-subtle">{u.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (u) => (
        <FilterDropdown hideLabel label={`Role for ${u.name}`} value={u.role} options={ROLE_OPTIONS} onChange={(role) => patch(u, { role }, `Role changed to ${ROLE_LABELS[role]}`)} className="w-36" />
      ),
    },
    {
      key: "isActive",
      header: "Status",
      render: (u) => (
        <button
          type="button"
          role="switch"
          aria-checked={!!u.isActive}
          aria-label={`${u.isActive ? "Deactivate" : "Activate"} ${u.name}`}
          onClick={() => patch(u, { isActive: !u.isActive }, u.isActive ? "User deactivated" : "User activated")}
          className={`badge cursor-pointer ring-1 ring-inset transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            u.isActive ? "bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100" : "bg-slate-100 text-slate-600 ring-slate-200 hover:bg-slate-200"
          }`}
        >
          {u.isActive ? <CheckCircle2 aria-hidden="true" size={12} /> : <XCircle aria-hidden="true" size={12} />}
          {u.isActive ? "Active" : "Inactive"}
        </button>
      ),
    },
    { key: "createdAt", header: "Joined", render: (u) => formatDate(u.createdAt) },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "w-px whitespace-nowrap text-right",
      render: (u) => (
        <div className="flex justify-end gap-1">
          <button type="button" className="btn-icon" onClick={() => setModal({ user: u })} aria-label={`Edit ${u.name}`}>
            <Pencil aria-hidden="true" size={16} />
          </button>
          <button type="button" className="btn-icon hover:bg-red-50 hover:text-red-600" onClick={() => setToDelete(u)} aria-label={`Delete ${u.name}`}>
            <Trash2 aria-hidden="true" size={16} />
          </button>
        </div>
      ),
    },
  ];

  const items = query.data?.items || [];
  const meta = query.data?.meta || { total: 0, page: 1, limit: LIMIT };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People"
        title="User management"
        description="Search, add, edit and remove users; change roles and activation status."
        actions={
          <button type="button" className="btn-primary" onClick={() => setModal({})}>
            <Plus aria-hidden="true" size={16} /> Add user
          </button>
        }
      />
      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <span className="label">Search</span>
          <SearchBar label="Search users by name or email" placeholder="Search by name or email…" value={params.q} onSearch={(q) => setParams((p) => ({ ...p, q, page: 1 }))} />
        </div>
        <FilterDropdown label="Role" value={params.role} onChange={(role) => setParams((p) => ({ ...p, role, page: 1 }))} options={ROLE_OPTIONS} allLabel="All roles" className="sm:w-48" />
      </div>
      {query.error ? (
        <ErrorState message={query.error.message} onRetry={query.refetch} />
      ) : (
        <DataTable
          caption="Users"
          columns={columns}
          rows={items}
          loading={query.loading && !query.data}
          emptyTitle="No users found"
          emptyDescription="Try a different name, email or role filter."
          pagination={{ page: meta.page || params.page, limit: meta.limit || LIMIT, total: meta.total || 0, onPageChange: (page) => setParams((p) => ({ ...p, page })) }}
        />
      )}

      {modal && (
        <UserFormModal
          open
          user={modal.user}
          onClose={() => setModal(null)}
          onSaved={(saved) => {
            setModal(null);
            if (modal.user && saved) replaceRow(saved);
            else query.refetch();
          }}
        />
      )}
      <ConfirmDialog
        open={!!toDelete}
        title="Delete user?"
        message={`${toDelete?.name || "This user"} and all of their profile, progress, bookmarks, resumes and activity will be permanently deleted.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
