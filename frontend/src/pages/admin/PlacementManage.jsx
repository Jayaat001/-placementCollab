import { SampleBadge } from "../../components/Badges";
import PageHeader from "../../components/PageHeader";
import CrudManager from "../../components/admin/CrudManager";
import { placementResourcesAdmin } from "../../services/adminService";
import { PLACEMENT_CATEGORIES, placementCategoryLabel } from "../../utils/format";

export default function PlacementManage() {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Content" title="Placement resources" description="Manage the placement preparation resources and sample company data shown to students and general users." />
      <CrudManager
        entityName="Resource"
        service={placementResourcesAdmin}
        searchPlaceholder="Search by company or role…"
        filters={[{ name: "category", label: "Category", options: PLACEMENT_CATEGORIES, allLabel: "All categories" }]}
        columns={[
          { key: "companyName", header: "Company / title", className: "font-semibold" },
          { key: "role", header: "Role" },
          { key: "category", header: "Category", render: (r) => placementCategoryLabel(r.category) },
          { key: "isSample", header: "Data", render: (r) => (r.isSample ? <SampleBadge /> : <span className="text-xs text-ink-subtle">Curated</span>) },
        ]}
        fields={[
          { name: "companyName", label: "Company / title", required: true },
          { name: "role", label: "Role", required: true },
          { name: "category", label: "Category", type: "select", options: PLACEMENT_CATEGORIES, required: true },
          { name: "description", label: "Description", type: "textarea" },
          { name: "isSample", label: "Mark as sample data (shown with a “Sample data” label)", type: "checkbox", default: true },
        ]}
      />
    </div>
  );
}
