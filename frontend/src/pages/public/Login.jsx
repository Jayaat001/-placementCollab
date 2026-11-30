import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, LogIn } from "lucide-react";
import FormField from "../../components/FormField";
import Spinner from "../../components/Spinner";
import { toast } from "../../components/Toast";
import { useAuth } from "../../context/AuthContext";
import { resolveRedirect } from "../../utils/routes";
import { login as loginRequest } from "../../services/authService";
import { isEmail } from "../../utils/validation";
import AuthCard from "./AuthCard";

const DEMO_ACCOUNTS = [
  { role: "Student", email: "student@demo.dev" },
  { role: "General user", email: "user@demo.dev" },
  { role: "Admin", email: "admin@demo.dev" },
];
const DEMO_PASSWORD = "Demo@123";

export const validateLogin = ({ email, password }) => {
  const errors = {};
  if (!email.trim()) errors.email = "Email is required";
  else if (!isEmail(email)) errors.email = "Enter a valid email address";
  if (!password) errors.password = "Password is required";
  return errors;
};


export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const set = (name) => (e) => {
    setForm((f) => ({ ...f, [name]: e.target.value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    const v = validateLogin(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setSubmitting(true);
    try {
      const { token, user } = await loginRequest({ email: form.email.trim(), password: form.password });
      login(user, token);
      toast.success(`Welcome back, ${user.name?.split(" ")[0] || "there"}!`);
      navigate(resolveRedirect(location.state?.from, user.role), { replace: true });
    } catch (err) {
      setFormError(err.message || "Login failed. Please try again.");
      if (err.errors) setErrors(err.errors);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard title="Welcome back" subtitle="Log in to continue your preparation.">
      {location.state?.sessionExpired && !formError && (
        <p role="status" className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Your session has ended. Please log in again.
        </p>
      )}
      {formError && (
        <p role="alert" className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          <AlertCircle aria-hidden="true" size={16} /> {formError}
        </p>
      )}
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FormField label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} error={errors.email} required />
        <div>
          <div className="relative">
            <FormField
              label="Password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={form.password}
              onChange={set("password")}
              error={errors.password}
              required
              className="[&_input]:pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-1.5 top-[30px] rounded p-1.5 text-slate-400 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {showPassword ? <EyeOff aria-hidden="true" size={16} /> : <Eye aria-hidden="true" size={16} />}
            </button>
          </div>
          <div className="mt-1.5 text-right">
            <Link to="/forgot-password" className="link text-xs">
              Forgot password?
            </Link>
          </div>
        </div>
        <button type="submit" className="btn-primary w-full py-2.5" disabled={submitting}>
          {submitting ? <Spinner size={16} label="Logging in" className="[&_svg]:text-white" /> : <LogIn aria-hidden="true" size={16} />}
          {submitting ? "Logging in…" : "Log in"}
        </button>
      </form>

      <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">Demo accounts</p>
        <p className="mt-1 text-xs text-ink-subtle">
          Password for all: <code className="rounded bg-white px-1 py-0.5 font-semibold text-ink">{DEMO_PASSWORD}</code>
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((d) => (
            <button
              key={d.email}
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => {
                setForm({ email: d.email, password: DEMO_PASSWORD });
                setErrors({});
              }}
            >
              Use {d.role}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-ink-subtle">
        New here?{" "}
        <Link to="/register" className="link">
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}
