import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, Compass, GraduationCap, UserPlus } from "lucide-react";
import FormField from "../../components/FormField";
import Spinner from "../../components/Spinner";
import { toast } from "../../components/Toast";
import { dashboardPathFor, useAuth } from "../../context/AuthContext";
import { register as registerRequest } from "../../services/authService";
import { isEmail } from "../../utils/validation";
import AuthCard from "./AuthCard";

export const validateRegister = ({ name, email, password, confirmPassword, role }) => {
  const errors = {};
  if (!name.trim()) errors.name = "Name is required";
  if (!email.trim()) errors.email = "Email is required";
  else if (!isEmail(email)) errors.email = "Enter a valid email address";
  if (!password) errors.password = "Password is required";
  else if (password.length < 6) errors.password = "Password must be at least 6 characters";
  if (confirmPassword !== password) errors.confirmPassword = "Passwords do not match";
  if (!["student", "user"].includes(role)) errors.role = "Choose an account type";
  return errors;
};

const ROLE_OPTIONS = [
  { value: "student", label: "Student", description: "DSA, interviews, resume and placement tracking", icon: GraduationCap },
  { value: "user", label: "General user", description: "Browse career resources and learning paths", icon: Compass },
];

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "", role: "student" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const set = (name) => (e) => {
    setForm((f) => ({ ...f, [name]: e.target.value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    const v = validateRegister(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setSubmitting(true);
    try {
      const { token, user } = await registerRequest({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
      login(user, token);
      toast.success("Account created — welcome aboard!");
      navigate(dashboardPathFor(user.role), { replace: true });
    } catch (err) {
      if (err.status === 409) setErrors((er) => ({ ...er, email: err.message || "An account with this email already exists" }));
      if (err.errors) setErrors((er) => ({ ...er, ...err.errors }));
      setFormError(err.message || "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard title="Create your account" subtitle="Start organising your career preparation in minutes.">
      {formError && (
        <p role="alert" className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700 ring-1 ring-inset ring-red-200">
          <AlertCircle aria-hidden="true" size={16} /> {formError}
        </p>
      )}
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FormField label="Full name" name="name" autoComplete="name" value={form.name} onChange={set("name")} error={errors.name} required />
        <FormField label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} error={errors.email} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Password" name="password" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} error={errors.password} hint="At least 6 characters" required />
          <FormField label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={set("confirmPassword")} error={errors.confirmPassword} required />
        </div>
        <fieldset>
          <legend className="label">Account type</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {ROLE_OPTIONS.map(({ value, label, description, icon: Icon }) => {
              const checked = form.role === value;
              return (
                <label
                  key={value}
                  className={`flex cursor-pointer gap-3 rounded-xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-primary ${
                    checked ? "border-primary bg-primary-50 ring-1 ring-primary" : "border-line-strong hover:border-slate-400"
                  }`}
                >
                  <input type="radio" name="role" value={value} checked={checked} onChange={set("role")} className="sr-only" />
                  <Icon aria-hidden="true" size={20} className={checked ? "text-primary" : "text-ink-subtle"} />
                  <span>
                    <span className="block text-sm font-semibold text-ink">{label}</span>
                    <span className="block text-xs text-ink-subtle">{description}</span>
                  </span>
                </label>
              );
            })}
          </div>
          {errors.role && <p className="field-error">{errors.role}</p>}
        </fieldset>
        <button type="submit" className="btn-primary w-full py-2.5 text-[15px]" disabled={submitting}>
          {submitting ? <Spinner size={16} label="Creating account" className="[&_svg]:text-white" /> : <UserPlus aria-hidden="true" size={16} />}
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-subtle">
        Already have an account?{" "}
        <Link to="/login" className="link">
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}
