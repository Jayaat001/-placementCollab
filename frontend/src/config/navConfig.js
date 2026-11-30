import {
  BarChart3,
  BookOpen,
  Bookmark,
  Briefcase,
  Code2,
  Compass,
  FileText,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Library,
  MessagesSquare,
  Settings,
  TrendingUp,
  UserRound,
  Users,
} from "lucide-react";

/** Single source of truth for the sidebar items per role (PRD §5.3–5.5). */
export const navConfig = {
  student: [
    { label: "Dashboard", to: "/student/dashboard", icon: LayoutDashboard },
    { label: "My Profile", to: "/student/profile", icon: UserRound },
    { label: "DSA Preparation", to: "/student/dsa", icon: Code2 },
    { label: "Interview Preparation", to: "/student/interview", icon: MessagesSquare },
    { label: "Resume Builder", to: "/student/resume", icon: FileText },
    { label: "Placement Preparation", to: "/student/placement", icon: Briefcase },
    { label: "Learning Hub", to: "/student/learning", icon: BookOpen },
    { label: "My Progress", to: "/student/progress", icon: TrendingUp },
    { label: "Settings", to: "/student/settings", icon: Settings },
  ],
  user: [
    { label: "Dashboard", to: "/user/dashboard", icon: LayoutDashboard },
    { label: "Career Resources", to: "/user/resources", icon: Compass },
    { label: "Learning Hub", to: "/user/learning", icon: BookOpen },
    { label: "Saved Resources", to: "/user/saved", icon: Bookmark },
    { label: "My Profile", to: "/user/profile", icon: UserRound },
    { label: "Settings", to: "/user/settings", icon: Settings },
  ],
  admin: [
    { label: "Overview", to: "/admin/dashboard", icon: LayoutDashboard },
    { label: "User Management", to: "/admin/users", icon: Users },
    { label: "Student Management", to: "/admin/students", icon: GraduationCap },
    { label: "DSA Management", to: "/admin/dsa", icon: Code2 },
    { label: "Interview Management", to: "/admin/interview", icon: MessagesSquare },
    { label: "Placement Resources", to: "/admin/placement", icon: Briefcase },
    { label: "Learning Resources", to: "/admin/learning", icon: Library },
    { label: "Analytics", to: "/admin/analytics", icon: BarChart3 },
    { label: "Settings", to: "/admin/settings", icon: Settings },
  ],
};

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
