import { useRef, useState } from "react";
import { AlertCircle, Save, Upload } from "lucide-react";
import Avatar from "../../components/Avatar";
import ErrorState from "../../components/ErrorState";
import FormField from "../../components/FormField";
import PageHeader from "../../components/PageHeader";
import Spinner, { PageLoader } from "../../components/Spinner";
import { toast } from "../../components/Toast";
import StringListEditor from "../../components/resume/StringListEditor";
import { useAuth } from "../../context/AuthContext";
import useApi from "../../hooks/useApi";
import { getProfile, updateProfile, uploadAvatar } from "../../services/profileService";
import { ROLE_LABELS } from "../../utils/format";
import { validateProfile } from "../../utils/validation";

const MAX_AVATAR = 5 * 1024 * 1024;
const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

const toForm = (p, user) => ({
  name: p?.user?.name ?? user?.name ?? "",
  phone: p?.phone ?? "",
  college: p?.college ?? "",
  degree: p?.degree ?? "",
  graduationYear: p?.graduationYear ? String(p.graduationYear) : "",
  skills: Array.isArray(p?.skills) ? p.skills : [],
  careerInterests: Array.isArray(p?.careerInterests) ? p.careerInterests : [],
  linkedIn: p?.linkedIn ?? "",
  github: p?.github ?? "",
  about: p?.about ?? "",
});

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { data, loading, error, refetch } = useApi(getProfile, []);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  // Initialise the editable form once the profile arrives (state derived during render).
  if (data && form === null) setForm(toForm(data, user));

  if (loading && !form) return <PageLoader label="Loading your profile" cards={2} />;
  if (error && !form) return <ErrorState message={error.message} onRetry={refetch} />;
  if (!form) return null;

  const set = (name) => (e) => {
    const value = e?.target ? e.target.value : e;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const v = validateProfile(form);
    setErrors(v);
    if (Object.keys(v).length) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        graduationYear: form.graduationYear ? Number(form.graduationYear) : null,
      };
      const saved = await updateProfile(payload);
      if (saved) setForm(toForm(saved, user));
      updateUser({ name: saved?.user?.name || payload.name });
      toast.success("Profile updated");
    } catch (err) {
      if (err.errors) setErrors(err.errors);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const onAvatar = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!AVATAR_TYPES.includes(file.type)) return toast.error("Please choose a JPG, PNG or WebP image");
    if (file.size > MAX_AVATAR) return toast.error("Image must be 5 MB or smaller");
    setUploading(true);
    try {
      const res = await uploadAvatar(file);
      if (res?.avatar) updateUser({ avatar: res.avatar });
      toast.success("Profile photo updated");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const hasErrors = Object.values(errors).some(Boolean);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account" title="Profile" description="Keep your details up to date — they help personalise your recommendations." />

      <form onSubmit={onSubmit} noValidate className="grid gap-6 xl:grid-cols-[300px_1fr]">
        <section className="card-pad flex h-fit flex-col items-center text-center" aria-label="Profile photo">
          <Avatar user={user} size={96} />
          <p className="mt-3 font-semibold">{user?.name}</p>
          <p className="text-sm text-ink-subtle">{user?.email}</p>
          <span className="badge mt-2 bg-lavender-50 text-lavender-700 ring-1 ring-inset ring-lavender-200">{ROLE_LABELS[user?.role]}</span>
          <input ref={fileRef} id="avatar-input" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onAvatar} />
          <button type="button" className="btn-secondary mt-4" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? <Spinner size={15} label="Uploading" /> : <Upload aria-hidden="true" size={15} />}
            {uploading ? "Uploading…" : "Change photo"}
          </button>
          <p className="mt-2 text-xs text-ink-subtle">JPG, PNG or WebP, up to 5 MB</p>
        </section>

        <div className="space-y-6">
          <section className="card-pad space-y-4" aria-label="Personal details">
            <h2 className="section-title">Personal details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Full name" name="name" value={form.name} onChange={set("name")} error={errors.name} required autoComplete="name" />
              <FormField label="Email" name="email" type="email" value={user?.email || ""} readOnly disabled hint="Email can't be changed" />
              <FormField label="Phone" name="phone" type="tel" value={form.phone} onChange={set("phone")} error={errors.phone} autoComplete="tel" />
              <FormField label="Graduation year" name="graduationYear" inputMode="numeric" value={form.graduationYear} onChange={set("graduationYear")} error={errors.graduationYear} placeholder="e.g. 2027" />
              <FormField label="College" name="college" value={form.college} onChange={set("college")} error={errors.college} />
              <FormField label="Degree" name="degree" value={form.degree} onChange={set("degree")} error={errors.degree} placeholder="e.g. B.Tech CSE" />
              <FormField label="LinkedIn URL" name="linkedIn" value={form.linkedIn} onChange={set("linkedIn")} error={errors.linkedIn} />
              <FormField label="GitHub URL" name="github" value={form.github} onChange={set("github")} error={errors.github} />
              <FormField as="textarea" className="sm:col-span-2" label="About" name="about" value={form.about} onChange={set("about")} error={errors.about} placeholder="A short bio" />
            </div>
          </section>

          <section className="card-pad space-y-4" aria-label="Skills and interests">
            <h2 className="section-title">Skills & career interests</h2>
            <StringListEditor label="Skills" singular="skill" items={form.skills} onChange={set("skills")} placeholder="e.g. Java, SQL" />
            <StringListEditor label="Career interests" singular="interest" items={form.careerInterests} onChange={set("careerInterests")} placeholder="e.g. Backend development" />
          </section>

          {hasErrors && (
            <p role="alert" className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              <AlertCircle aria-hidden="true" size={16} /> Please fix the highlighted fields.
            </p>
          )}
          <div className="flex justify-end">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? <Spinner size={16} className="[&_svg]:text-white" label="Saving" /> : <Save aria-hidden="true" size={16} />}
              Save changes
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
