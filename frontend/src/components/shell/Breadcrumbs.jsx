import { Link, useLocation } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { findNavGroup, findNavItem, subpageLabel } from "../../config/navConfig";

/** Group › Page › Subpage, derived from the role's navigation config and the current URL. */
export default function Breadcrumbs({ role }) {
  const { pathname } = useLocation();
  const item = findNavItem(role, pathname);
  if (!item) {
    return <p className="truncate text-sm font-semibold text-ink">Career Guidance Portal</p>;
  }
  const group = findNavGroup(role, item);
  const sub = pathname.length > item.to.length ? subpageLabel(item, pathname.slice(item.to.length)) : null;
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-sm">
        {group && (
          <li className="hidden items-center gap-1.5 text-ink-subtle sm:flex">
            <span>{group}</span>
            <ChevronRight aria-hidden="true" size={14} className="text-ink-faint" />
          </li>
        )}
        <li className="flex min-w-0 items-center gap-1.5">
          {sub ? (
            <>
              <Link to={item.to} className="truncate font-medium text-ink-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
                {item.label}
              </Link>
              <ChevronRight aria-hidden="true" size={14} className="shrink-0 text-ink-faint" />
            </>
          ) : (
            <span aria-current="page" className="truncate font-semibold text-ink">
              {item.label}
            </span>
          )}
        </li>
        {sub && (
          <li className="min-w-0">
            <span aria-current="page" className="block truncate font-semibold text-ink">
              {sub}
            </span>
          </li>
        )}
      </ol>
    </nav>
  );
}
