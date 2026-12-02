import { BookOpen } from "lucide-react";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import PageHeader from "../../components/PageHeader";
import ProgressCard from "../../components/ProgressCard";
import { PageLoader } from "../../components/Spinner";
import { useAuth } from "../../context/AuthContext";
import useApi from "../../hooks/useApi";
import { getPaths } from "../../services/learningService";

export default function LearningHub() {
  const { user } = useAuth();
  const { data, loading, error, refetch } = useApi(getPaths, []);

  if (loading && !data) return <PageLoader label="Loading learning paths" />;
  if (error) return <ErrorState message={error.message} onRetry={refetch} />;
  const paths = data || [];

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={user?.role === "student" ? "Prepare" : "Explore"} title="Programming learning paths" description="Follow a roadmap, read short notes, try the exercises and mark topics complete as you go." />
      {paths.length === 0 ? (
        <EmptyState icon={BookOpen} title="No learning paths yet" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {paths.map((p) => (
            <ProgressCard
              key={p._id}
              icon={BookOpen}
              title={p.language}
              description={p.overview}
              completed={p.completedTopics || 0}
              total={p.totalTopics || 0}
              unit="topics completed"
              to={`/${user?.role}/learning/${p.slug}`}
              actionLabel="Open path"
            />
          ))}
        </div>
      )}
    </div>
  );
}
