import { Link } from "react-router-dom";
import { BookOpen, Briefcase, Code2, FileText, MessagesSquare, ShieldCheck } from "lucide-react";

const MODULES = [
  { icon: Code2, title: "DSA Preparation", text: "Arrays to Dynamic Programming — 14 topics, each with an introduction, practice questions, solutions, bookmarks and progress tracking. Code is not executed or evaluated; you mark your own progress." },
  { icon: MessagesSquare, title: "Interview Preparation", text: "Question-and-answer cards for HTML, CSS, JavaScript, React, Node.js, Express, MongoDB, SQL, MERN, HR and technical rounds, plus a self-paced mock interview. There is no AI evaluation or live interviewer." },
  { icon: FileText, title: "Resume Builder", text: "Structured sections, three templates, a live preview, automatic draft saving and PDF export via your browser's print dialog." },
  { icon: Briefcase, title: "Placement Preparation", text: "Aptitude, reasoning, verbal, technical and HR resources, company-wise preparation and a personal tracker. Companies shown are clearly labelled sample data — nothing is submitted to real employers." },
  { icon: BookOpen, title: "Learning Hub", text: "Roadmaps, notes and exercises for C, C++, Java, Python, JavaScript, React.js and SQL with topic completion tracking." },
];

export default function About() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">About</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight">A single workspace for career preparation</h1>
      <p className="mt-4 max-w-3xl text-lg text-ink-muted">
        The Career Guidance Portal helps students organise their learning, practise data structures and algorithms, prepare for technical and HR interviews, create professional resumes and monitor placement readiness. General users can explore career resources and learning paths, and administrators manage the platform's content.
      </p>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {MODULES.map(({ icon: Icon, title, text }) => (
          <article key={title} className="card-pad">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary">
                <Icon aria-hidden="true" size={20} />
              </span>
              <h2 className="text-lg font-semibold">{title}</h2>
            </div>
            <p className="mt-3 text-sm text-ink-subtle">{text}</p>
          </article>
        ))}
        <article className="card-pad bg-lavender/60">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-lavender-700">
              <ShieldCheck aria-hidden="true" size={20} />
            </span>
            <h2 className="text-lg font-semibold">Three roles</h2>
          </div>
          <p className="mt-3 text-sm text-ink-muted">Students get the full preparation toolkit, general users browse and save resources, and admins manage users and content with platform analytics.</p>
        </article>
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link to="/register" className="btn-primary">Create an account</Link>
        <Link to="/login" className="btn-secondary">Log in</Link>
      </div>
    </div>
  );
}
