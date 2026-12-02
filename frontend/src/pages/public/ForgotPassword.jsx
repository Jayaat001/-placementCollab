import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Info } from "lucide-react";
import FormField from "../../components/FormField";
import Spinner from "../../components/Spinner";
import { forgotPassword } from "../../services/authService";
import { isEmail } from "../../utils/validation";
import AuthCard from "./AuthCard";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!email.trim()) return setError("Email is required");
    if (!isEmail(email)) return setError("Enter a valid email address");
    setError("");
    setSubmitting(true);
    try {
      setMessage(await forgotPassword(email.trim()));
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard title="Reset your password" subtitle="Enter the email address you registered with.">
      {message ? (
        <div role="status" className="flex gap-3 rounded-xl bg-primary-50 p-4 text-sm text-primary-700">
          <Info aria-hidden="true" size={18} className="shrink-0" />
          <p>{message}</p>
        </div>
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {formError && (
            <p role="alert" className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
              <AlertCircle aria-hidden="true" size={16} /> {formError}
            </p>
          )}
          <FormField label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} required />
          <p className="text-xs text-ink-subtle">This is a demo: no email is actually sent.</p>
          <button type="submit" className="btn-primary w-full py-2.5" disabled={submitting}>
            {submitting && <Spinner size={16} className="[&_svg]:text-white" />}
            Request reset
          </button>
        </form>
      )}
      <p className="mt-6 text-center text-sm">
        <Link to="/login" className="link">
          Back to login
        </Link>
      </p>
    </AuthCard>
  );
}
