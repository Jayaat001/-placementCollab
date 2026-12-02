import {
  BarChart3,
  BookOpen,
  Bookmark,
  Briefcase,
  ClipboardCheck,
  ClipboardList,
  Code2,
  Compass,
  FileText,
  GraduationCap,
  Kanban,
  Layers,
  LayoutDashboard,
  Library,
  ListChecks,
  MessagesSquare,
  Settings,
  Target,
  Timer,
  TrendingUp,
  UserRound,
  Users,
} from "lucide-react";

/**
 * Sidebar structure per role, grouped into sections (PRD §5.3–5.5 + v2 placements).
 * `badge` names a live count supplied by the app shell (e.g. "applications").
 * `keywords` feed the command palette search.
 */
export const navGroups = {
  student: [
    {
      label: "Overview",
      items: [
        { label: "Dashboard", to: "/student/dashboard", icon: LayoutDashboard, keywords: "home summary readiness" },
        { label: "My Progress", to: "/student/progress", icon: TrendingUp, keywords: "analytics charts stats" },
      ],
    },
    {
      label: "Prepare",
      items: [
        { label: "DSA Practice", to: "/student/dsa", icon: Code2, keywords: "data structures algorithms coding questions" },
        { label: "Aptitude Practice", to: "/student/practice", icon: Timer, keywords: "practice tests mcq quantitative reasoning verbal technical mock test" },
        { label: "Interview Prep", to: "/student/interview", icon: MessagesSquare, keywords: "interview questions hr technical mock" },
        { label: "Learning Hub", to: "/student/learning", icon: BookOpen, keywords: "learning paths languages java python c++ react sql" },
      ],
    },
    {
      label: "Placements",
      items: [
        { label: "Jobs & Drives", to: "/student/jobs", icon: Briefcase, keywords: "jobs drives openings internships opportunities apply" },
        { label: "My Applications", to: "/student/applications", icon: Kanban, badge: "applications", keywords: "tracker applications status kanban" },
        { label: "Placement Prep", to: "/student/placement", icon: Target, keywords: "placement resources company hr roadmap experiences" },
        { label: "Resume Builder", to: "/student/resume", icon: FileText, keywords: "resume cv pdf templates" },
      ],
    },
    {
      label: "Account",
      items: [
        { label: "My Profile", to: "/student/profile", icon: UserRound, keywords: "profile skills college avatar" },
        { label: "Settings", to: "/student/settings", icon: Settings, keywords: "settings preferences password" },
      ],
    },
  ],
  user: [
    {
      label: "Overview",
      items: [{ label: "Dashboard", to: "/user/dashboard", icon: LayoutDashboard, keywords: "home summary" }],
    },
    {
      label: "Explore",
      items: [
        { label: "Jobs & Drives", to: "/user/jobs", icon: Briefcase, keywords: "jobs drives openings internships opportunities" },
        { label: "Career Resources", to: "/user/resources", icon: Compass, keywords: "career resources aptitude hr company guides" },
        { label: "Learning Hub", to: "/user/learning", icon: BookOpen, keywords: "learning paths languages" },
      ],
    },
    {
      label: "Library",
      items: [{ label: "Saved Resources", to: "/user/saved", icon: Bookmark, keywords: "bookmarks saved" }],
    },
    {
      label: "Account",
      items: [
        { label: "My Profile", to: "/user/profile", icon: UserRound, keywords: "profile avatar" },
        { label: "Settings", to: "/user/settings", icon: Settings, keywords: "settings preferences" },
      ],
    },
  ],
  admin: [
    {
      label: "Overview",
      items: [
        { label: "Dashboard", to: "/admin/dashboard", icon: LayoutDashboard, keywords: "overview platform stats home" },
        { label: "Analytics", to: "/admin/analytics", icon: BarChart3, keywords: "charts growth engagement" },
      ],
    },
    {
      label: "People",
      items: [
        { label: "Users", to: "/admin/users", icon: Users, keywords: "user management accounts roles" },
        { label: "Students", to: "/admin/students", icon: GraduationCap, keywords: "student management progress" },
      ],
    },
    {
      label: "Content",
      items: [
        { label: "DSA Questions", to: "/admin/dsa", icon: Code2, keywords: "dsa topics questions management" },
        { label: "Interview Questions", to: "/admin/interview", icon: MessagesSquare, keywords: "interview categories questions management" },
        { label: "Practice Tests", to: "/admin/practice", icon: ListChecks, keywords: "practice sets mcq aptitude questions" },
        { label: "Learning Paths", to: "/admin/learning", icon: Library, keywords: "learning resources paths topics" },
        { label: "Placement Resources", to: "/admin/placement", icon: ClipboardList, keywords: "placement resources companies" },
      ],
    },
    {
      label: "Placements",
      items: [
        { label: "Jobs & Drives", to: "/admin/jobs", icon: Briefcase, keywords: "jobs drives openings applicants" },
        { label: "Applications", to: "/admin/applications", icon: ClipboardCheck, keywords: "applications applicants pipeline shortlist interview status recruiter" },
      ],
    },
    {
      label: "Account",
      items: [{ label: "Settings", to: "/admin/settings", icon: Settings, keywords: "settings preferences" }],
    },
  ],
};

/** Flat list of sidebar items per role, in display order. */
export const navConfig = Object.fromEntries(Object.entries(navGroups).map(([role, groups]) => [role, groups.flatMap((g) => g.items)]));

export const ROLE_WORKSPACE = {
  student: "Student workspace",
  user: "Career explorer",
  admin: "Admin console",
};

export const BrandIcon = Layers;

/** Find the nav item matching a pathname (longest prefix wins). */
export const findNavItem = (role, pathname) => {
  const items = navConfig[role] || [];
  return items
    .filter((i) => pathname === i.to || pathname.startsWith(`${i.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0];
};

/** Group label for a nav item (used by breadcrumbs). */
export const findNavGroup = (role, item) => (navGroups[role] || []).find((g) => g.items.includes(item))?.label;

const SUBPAGE_LABELS = {
  mock: "Mock interview",
  attempts: "Result",
};

/** Label for a nested route below a nav item, e.g. /student/jobs/<id> → "Job details". */
export const subpageLabel = (item, rest) => {
  const segs = rest.split("/").filter(Boolean);
  if (segs.length === 0) return null;
  if (SUBPAGE_LABELS[segs[0]]) return SUBPAGE_LABELS[segs[0]];
  if (item?.to?.endsWith("/jobs")) return "Job details";
  if (item?.to?.endsWith("/practice")) return "Test";
  if (item?.to?.endsWith("/dsa") && segs.length >= 2) return "Code workspace";
  const s = decodeURIComponent(segs[segs.length - 1]);
  if (/^[a-f0-9]{24}$/i.test(s)) return "Details";
  if (s.length <= 4) return s.toUpperCase();
  return s.replace(/[-_]+/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
};
