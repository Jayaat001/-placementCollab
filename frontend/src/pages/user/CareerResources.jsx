import PageHeader from "../../components/PageHeader";
import ResourceBrowser from "../../components/placement/ResourceBrowser";
import { addRecentlyViewed } from "../../utils/storage";
import { placementCategoryLabel } from "../../utils/format";

export default function CareerResources() {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Career resources" title="Career resources" description="Aptitude, reasoning, verbal and technical preparation, HR tips, company guides, interview experiences and placement roadmaps. Bookmark anything you want to keep." />
      <ResourceBrowser
        onView={(r) =>
          addRecentlyViewed({
            key: `placement:${r._id}`,
            type: "placement",
            title: `${r.companyName} — ${r.role}`,
            subtitle: placementCategoryLabel(r.category),
            link: "/user/resources",
          })
        }
      />
    </div>
  );
}
