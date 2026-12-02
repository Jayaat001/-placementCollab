import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import DataTable from "../../components/DataTable";
import ErrorState from "../../components/ErrorState";
import PageHeader from "../../components/PageHeader";
import SearchBar from "../../components/SearchBar";
import { toast } from "../../components/Toast";
import useApi from "../../hooks/useApi";
import { getStudents, updateUser } from "../../services/adminService";
import { formatDate } from "../../utils/format";

const LIMIT = 10;

export default function Students() {
  const [params, setParams] = useState({ q: "", page: 1 });
  const query = useApi(() => getStudents({ ...params, limit: LIMIT }), [params.q, params.page]);

  const toggleActive = async (s) => {
    try {
      await updateUser(s._id, { isActive: !s.isActive });
      query.setData((d) => ({ ...d, items: d.items.map((x) => (x._id === s._id ? { ...x, isActive: !s.isActive } : x)) }));
      toast.success(s.isActive ? "Student deactivated" : "Student activated");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    {
      key: "name",
      header: "Student",
      render: (s) => (
        <div>
          <p className="font-semibold">{s.name}</p>
          <p className="text-xs text-ink-subtle">{s.email}</p>
        </div>
      ),
    },
    { key: "dsaSolved", header: "DSA solved", render: (s) => s.dsaSolved ?? 0 },
    { key: "interviewCompleted", header: "Interview done", render: (s) => s.interviewCompleted ?? 0 },
    { key: "learningCompleted", header: "Learning topics", render: (s) => s.learningCompleted ?? 0 },
    { key: "resumeCount", header: "Resumes", render: (s) => s.resumeCount ?? 0 },
    { key: "createdAt", header: "Joined", render: (s) => formatDate(s.createdAt) },
    {
      key: "isActive",
      header: "Status",
      render: (s) => (
        <button
          type="button"
          role="switch"
          aria-checked={!!s.isActive}
          aria-label={`${s.isActive ? "Deactivate" : "Activate"} ${s.name}`}
          onClick={() => toggleActive(s)}
          className={`badge cursor-pointer ring-1 ring-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            s.isActive ? "bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100" : "bg-slate-100 text-slate-600 ring-slate-200 hover:bg-slate-200"
          }`}
        >
          {s.isActive ? <CheckCircle2 aria-hidden="true" size={12} /> : <XCircle aria-hidden="true" size={12} />}
          {s.isActive ? "Active" : "Inactive"}
        </button>
      ),
    },
  ];

  const meta = query.data?.meta || { total: 0, page: 1, limit: LIMIT };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="People" title="Student management" description="Review student progress across modules and manage account status." />
      <div className="card p-4">
        <SearchBar className="max-w-md" label="Search students by name or email" placeholder="Search students…" value={params.q} onSearch={(q) => setParams({ q, page: 1 })} />
      </div>
      {query.error ? (
        <ErrorState message={query.error.message} onRetry={query.refetch} />
      ) : (
        <DataTable
          caption="Students"
          columns={columns}
          rows={query.data?.items || []}
          loading={query.loading && !query.data}
          emptyTitle="No students found"
          emptyDescription="Students appear here once they register."
          pagination={{ page: meta.page || params.page, limit: meta.limit || LIMIT, total: meta.total || 0, onPageChange: (page) => setParams((p) => ({ ...p, page })) }}
        />
      )}
    </div>
  );
}
