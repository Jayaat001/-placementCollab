/** Page title block: eyebrow, title, description, optional meta row and right-aligned actions. */
export default function PageHeader({ title, description, actions, eyebrow, meta, icon: Icon }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-7 md:flex-row md:items-end md:justify-between">
      <div className="flex min-w-0 items-start gap-4">
        {Icon && (
          <span className="mt-1 hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-card ring-1 ring-line sm:flex">
            <Icon aria-hidden="true" size={22} />
          </span>
        )}
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
          <h1 className="text-2xl font-semibold tracking-heading text-ink sm:text-[28px] sm:leading-9">{title}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-subtle sm:text-[15px]">{description}</p>}
          {meta && <div className="mt-3 flex flex-wrap items-center gap-2">{meta}</div>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
