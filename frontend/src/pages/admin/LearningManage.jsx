import { useState } from "react";
import PageHeader from "../../components/PageHeader";
import Tabs from "../../components/Tabs";
import CrudManager from "../../components/admin/CrudManager";
import useApi from "../../hooks/useApi";
import { learningPathsAdmin, learningTopicsAdmin } from "../../services/adminService";
import { getPaths } from "../../services/learningService";

export default function LearningManage() {
  const [tab, setTab] = useState("topics");
  const pathsQ = useApi(getPaths, []);
  const pathOptions = (pathsQ.data || []).map((p) => ({ value: p._id, label: p.language }));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Content" title="Learning resources" description="Manage learning paths, their roadmaps and the topics within each path." />
      <Tabs variant="underline" label="Learning content" tabs={[{ value: "topics", label: "Topics" }, { value: "paths", label: "Paths" }]} value={tab} onChange={setTab} />
      {tab === "paths" ? (
        <CrudManager
          key="paths"
          entityName="Path"
          service={learningPathsAdmin}
          onChanged={pathsQ.refetch}
          searchPlaceholder="Search paths…"
          columns={[
            { key: "language", header: "Language", className: "font-semibold" },
            { key: "slug", header: "Slug", className: "text-ink-subtle" },
            { key: "roadmap", header: "Roadmap steps", render: (r) => (r.roadmap || []).length },
            { key: "totalTopics", header: "Topics", render: (r) => r.totalTopics ?? "—" },
          ]}
          fields={[
            { name: "language", label: "Language", required: true },
            { name: "slug", label: "Slug", hint: "Leave blank to auto-generate.", omitIfEmpty: true },
            { name: "overview", label: "Overview", type: "textarea" },
            { name: "roadmap", label: "Roadmap steps", type: "lines" },
          ]}
        />
      ) : (
        <CrudManager
          key="topics"
          entityName="Topic"
          service={learningTopicsAdmin}
          onChanged={pathsQ.refetch}
          searchPlaceholder="Search topics…"
          filters={[{ name: "path", label: "Path", options: pathOptions, allLabel: "All paths" }]}
          columns={[
            { key: "title", header: "Title", className: "font-semibold" },
            { key: "path", header: "Path", render: (r) => r.path?.language || pathOptions.find((p) => p.value === r.path)?.label || "—" },
            { key: "order", header: "Order" },
            { key: "exercises", header: "Exercises", render: (r) => (r.exercises || []).length },
          ]}
          fields={[
            { name: "title", label: "Title", required: true },
            { name: "path", label: "Path", type: "select", options: pathOptions, required: true },
            { name: "order", label: "Order", type: "number" },
            { name: "notes", label: "Notes", type: "textarea" },
            { name: "exercises", label: "Exercises", type: "lines" },
          ]}
        />
      )}
    </div>
  );
}
