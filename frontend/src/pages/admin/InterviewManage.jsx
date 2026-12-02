import { useState } from "react";
import { DifficultyBadge } from "../../components/Badges";
import PageHeader from "../../components/PageHeader";
import Tabs from "../../components/Tabs";
import CrudManager from "../../components/admin/CrudManager";
import useApi from "../../hooks/useApi";
import { interviewCategoriesAdmin, interviewQuestionsAdmin } from "../../services/adminService";
import { getCategories } from "../../services/interviewService";
import { DIFFICULTIES } from "../../utils/format";

export default function InterviewManage() {
  const [tab, setTab] = useState("questions");
  const catsQ = useApi(getCategories, []);
  const catOptions = (catsQ.data || []).map((c) => ({ value: c._id, label: c.categoryName }));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Content" title="Interview management" description="Manage interview categories and their question-and-answer cards." />
      <Tabs variant="underline" label="Interview content" tabs={[{ value: "questions", label: "Questions" }, { value: "categories", label: "Categories" }]} value={tab} onChange={setTab} />
      {tab === "categories" ? (
        <CrudManager
          key="categories"
          entityName="Category"
          service={interviewCategoriesAdmin}
          onChanged={catsQ.refetch}
          searchPlaceholder="Search categories…"
          columns={[
            { key: "categoryName", header: "Category", className: "font-semibold" },
            { key: "slug", header: "Slug", className: "text-ink-subtle" },
            { key: "totalQuestions", header: "Questions", render: (r) => r.totalQuestions ?? "—" },
          ]}
          fields={[
            { name: "categoryName", label: "Category name", required: true },
            { name: "slug", label: "Slug", hint: "Leave blank to auto-generate.", omitIfEmpty: true },
          ]}
        />
      ) : (
        <CrudManager
          key="questions"
          entityName="Question"
          service={interviewQuestionsAdmin}
          onChanged={catsQ.refetch}
          searchPlaceholder="Search questions…"
          filters={[
            { name: "category", label: "Category", options: catOptions, allLabel: "All categories" },
            { name: "difficulty", label: "Difficulty", options: DIFFICULTIES, allLabel: "All difficulties" },
          ]}
          columns={[
            { key: "question", header: "Question", className: "font-semibold max-w-md" },
            { key: "category", header: "Category", render: (r) => r.category?.categoryName || catOptions.find((c) => c.value === r.category)?.label || "—" },
            { key: "difficulty", header: "Difficulty", render: (r) => <DifficultyBadge difficulty={r.difficulty} /> },
          ]}
          fields={[
            { name: "question", label: "Question", required: true, wide: true },
            { name: "category", label: "Category", type: "select", options: catOptions, required: true },
            { name: "difficulty", label: "Difficulty", type: "select", options: DIFFICULTIES, required: true, default: "Easy" },
            { name: "answer", label: "Answer", type: "textarea", required: true },
          ]}
        />
      )}
    </div>
  );
}
