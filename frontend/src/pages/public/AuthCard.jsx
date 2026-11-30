export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-start justify-center bg-gradient-to-b from-primary-50/70 to-canvas px-4 py-10 sm:items-center">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mb-6 mt-1 text-sm text-ink-subtle">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}
