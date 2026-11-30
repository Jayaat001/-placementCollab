import { Code2 } from "lucide-react";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import PageHeader from "../../components/PageHeader";
import ProgressBar from "../../components/ProgressBar";
import ProgressCard from "../../components/ProgressCard";
import { PageLoader } from "../../components/Spinner";
import useApi from "../../hooks/useApi";
import { getTopics } from "../../services/dsaService";

export default function DSA() {
  const { data: topics, loading, error, refetch } = useApi(getTopics, []);

  if (loading && !topics) return <PageLoader label="Loading DSA topics" />;
  if (error) return <ErrorState message={error.message} onRetry={refetch} />;

  const list = topics || [];
  const total = list.reduce((s, t) => s + (t.totalQuestions || 0), 0);
  const solved = list.reduce((s, t) => s + (t.solvedCount || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="DSA preparation" title="Data Structures & Algorithms" description="Pick a topic to read its introduction, practise questions and track your progress. Solutions are reference explanations; code is not executed." />
      <section className="card-pad" aria-label="Overall DSA progress">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="sm:w-64">
            <p className="text-sm text-ink-subtle">Overall progress</p>
            <p className="text-2xl font-bold">
              {solved} <span className="text-base font-medium text-ink-subtle">of {total} solved</span>
            </p>
          </div>
          <div className="flex-1">
            <ProgressBar value={solved} max={total || 1} label="All topics" />
          </div>
        </div>
      </section>
      {list.length === 0 ? (
        <EmptyState icon={Code2} title="No topics yet" description="DSA topics will appear here once they're added by an admin." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((t) => (
            <ProgressCard
              key={t._id}
              icon={Code2}
              title={t.topicName}
              description={t.description}
              completed={t.solvedCount || 0}
              total={t.totalQuestions || 0}
              unit="solved"
              to={`/student/dsa/${t.slug}`}
              actionLabel="Practise"
            />
          ))}
        </div>
      )}
    </div>
  );
}
