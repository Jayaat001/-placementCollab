import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, RotateCcw, UserRound } from "lucide-react";
import Avatar from "../../components/Avatar";
import ConfirmDialog from "../../components/ConfirmDialog";
import PageHeader from "../../components/PageHeader";
import { toast } from "../../components/Toast";
import { useAuth } from "../../context/AuthContext";
import { ROLE_LABELS, formatDate } from "../../utils/format";
import { clearLocalPreferences } from "../../utils/storage";

export default function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [confirmClear, setConfirmClear] = useState(false);

  const rows = [
    ["Name", user?.name],
    ["Email", user?.email],
    ["Role", ROLE_LABELS[user?.role] || user?.role],
    ["Status", user?.isActive === false ? "Inactive" : "Active"],
    ["Member since", formatDate(user?.createdAt)],
  ];

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader eyebrow="Settings" title="Account settings" description="Review your account and manage data stored in this browser." />

      <section className="card-pad" aria-labelledby="account-heading">
        <div className="mb-4 flex items-center gap-4">
          <Avatar user={user} size={56} />
          <div>
            <h2 id="account-heading" className="section-title">
              Account information
            </h2>
            <p className="text-sm text-ink-subtle">Managed by the portal; contact an admin to change your role.</p>
          </div>
        </div>
        <dl className="divide-y divide-slate-100">
          {rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-3 gap-4 py-3 text-sm">
              <dt className="text-ink-subtle">{k}</dt>
              <dd className="col-span-2 font-medium text-ink">{v || "—"}</dd>
            </div>
          ))}
        </dl>
        {user?.role !== "admin" && (
          <Link to={`/${user?.role}/profile`} className="btn-secondary mt-4">
            <UserRound aria-hidden="true" size={16} /> Edit profile
          </Link>
        )}
      </section>

      <section className="card-pad space-y-3" aria-labelledby="local-heading">
        <h2 id="local-heading" className="section-title">
          Local preferences
        </h2>
        <p className="text-sm text-ink-subtle">
          This browser stores your sidebar preference{user?.role === "student" ? ", an unsaved resume draft" : ""}
          {user?.role === "user" ? " and your recently viewed resources" : ""}. Clearing these does not affect anything saved to your account.
        </p>
        <button type="button" className="btn-secondary" onClick={() => setConfirmClear(true)}>
          <RotateCcw aria-hidden="true" size={16} /> Clear local preferences
        </button>
      </section>

      <section className="card-pad space-y-3" aria-labelledby="session-heading">
        <h2 id="session-heading" className="section-title">
          Session
        </h2>
        <p className="text-sm text-ink-subtle">Log out of this device.</p>
        <button
          type="button"
          className="btn-danger"
          onClick={() => {
            logout();
            toast.success("You have been logged out");
            navigate("/login", { replace: true });
          }}
        >
          <LogOut aria-hidden="true" size={16} /> Log out
        </button>
      </section>

      <ConfirmDialog
        open={confirmClear}
        title="Clear local preferences?"
        message="Your sidebar preference, resume draft and recently viewed list stored in this browser will be removed."
        confirmLabel="Clear"
        onConfirm={() => {
          clearLocalPreferences();
          setConfirmClear(false);
          toast.success("Local preferences cleared");
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
