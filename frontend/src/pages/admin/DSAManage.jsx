import { useState } from "react";
import { DifficultyBadge } from "../../components/Badges";
import PageHeader from "../../components/PageHeader";
import Tabs from "../../components/Tabs";
import CrudManager from "../../components/admin/CrudManager";
import useApi from "../../hooks/useApi";
import { dsaQuestionsAdmin, dsaTopicsAdmin } from "../../services/adminService";
import { getTopics } from "../../services/dsaService";
import { DIFFICULTIES } from "../../utils/format";

export default function DSAManage() {
  const [tab, setTab] = useState("questions");
  const topicsQ = useApi(getTopics, []);
  const topicOptions = (topicsQ.data || []).map((t) => ({ value: t._id, label: t.topicName }));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Content" title="DSA management" description="Manage the 14 DSA topics and their practice questions." />
      <Tabs variant="underline" label="DSA content" tabs={[{ value: "questions", label: "Questions" }, { value: "topics", label: "Topics" }]} value={tab} onChange={setTab} />
      {tab === "topics" ? (
        <CrudManager
          key="topics"
          entityName="Topic"
          service={dsaTopicsAdmin}
          onChanged={topicsQ.refetch}
          searchPlaceholder="Search topics…"
          columns={[
            { key: "topicName", header: "Topic", className: "font-semibold" },
            { key: "slug", header: "Slug", className: "text-ink-subtle" },
            { key: "order", header: "Order" },
            { key: "totalQuestions", header: "Questions", render: (r) => r.totalQuestions ?? "—" },
          ]}
          fields={[
            { name: "topicName", label: "Topic name", required: true },
            { name: "slug", label: "Slug", hint: "Lowercase URL id, e.g. linked-lists. Leave blank to auto-generate.", omitIfEmpty: true },
            { name: "order", label: "Display order", type: "number" },
            { name: "description", label: "Introduction", type: "textarea" },
          ]}
        />
      ) : (
        <CrudManager
          key="questions"
          entityName="Question"
          service={dsaQuestionsAdmin}
          onChanged={topicsQ.refetch}
          searchPlaceholder="Search questions by title…"
          filters={[
            { name: "topic", label: "Topic", options: topicOptions, allLabel: "All topics" },
            { name: "difficulty", label: "Difficulty", options: DIFFICULTIES, allLabel: "All difficulties" },
          ]}
          columns={[
            { key: "title", header: "Title", className: "font-semibold max-w-xs" },
            { key: "topic", header: "Topic", render: (r) => r.topic?.topicName || topicOptions.find((t) => t.value === r.topic)?.label || "—" },
            { key: "difficulty", header: "Difficulty", render: (r) => <DifficultyBadge difficulty={r.difficulty} /> },
          ]}
          fields={[
            { name: "title", label: "Title", required: true, wide: true },
            { name: "topic", label: "Topic", type: "select", options: topicOptions, required: true },
            { name: "difficulty", label: "Difficulty", type: "select", options: DIFFICULTIES, required: true, default: "Easy" },
            { name: "description", label: "Description", type: "textarea" },
            { name: "solution", label: "Solution / explanation", type: "textarea" },
            { name: "problemLink", label: "Problem link", inputType: "url" },
            { name: "tags", label: "Tags", type: "list" },
          ]}
        />
      )}
    </div>
  );
}
