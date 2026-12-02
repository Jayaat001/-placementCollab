import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute, { GuestOnly } from "./components/ProtectedRoute";
import { PageLoader } from "./components/Spinner";
import AppShell from "./layouts/AppShell";
import PublicLayout from "./layouts/PublicLayout";

import Home from "./pages/public/Home";
import About from "./pages/public/About";
import Login from "./pages/public/Login";
import Register from "./pages/public/Register";
import ForgotPassword from "./pages/public/ForgotPassword";
import NotFound from "./pages/public/NotFound";

// Student
const StudentDashboard = lazy(() => import("./pages/student/StudentDashboard"));
const DSA = lazy(() => import("./pages/student/DSA"));
const DSATopic = lazy(() => import("./pages/student/DSATopic"));
const DSAWorkspace = lazy(() => import("./pages/student/DSAWorkspace"));
const Interview = lazy(() => import("./pages/student/Interview"));
const MockInterview = lazy(() => import("./pages/student/MockInterview"));
const ResumeBuilder = lazy(() => import("./pages/student/ResumeBuilder"));
const Placement = lazy(() => import("./pages/student/Placement"));
const Progress = lazy(() => import("./pages/student/Progress"));
const Applications = lazy(() => import("./pages/student/Applications"));
const Practice = lazy(() => import("./pages/student/Practice"));
const PracticeRunner = lazy(() => import("./pages/student/PracticeRunner"));
const PracticeResult = lazy(() => import("./pages/student/PracticeResult"));
// Shared
const Profile = lazy(() => import("./pages/shared/Profile"));
const Settings = lazy(() => import("./pages/shared/Settings"));
const LearningHub = lazy(() => import("./pages/shared/LearningHub"));
const LearningPath = lazy(() => import("./pages/shared/LearningPath"));
const JobBoard = lazy(() => import("./pages/shared/JobBoard"));
const JobDetail = lazy(() => import("./pages/shared/JobDetail"));
// General user
const UserDashboard = lazy(() => import("./pages/user/UserDashboard"));
const CareerResources = lazy(() => import("./pages/user/CareerResources"));
const SavedResources = lazy(() => import("./pages/user/SavedResources"));
// Admin
const AdminOverview = lazy(() => import("./pages/admin/Overview"));
const AdminUsers = lazy(() => import("./pages/admin/Users"));
const AdminStudents = lazy(() => import("./pages/admin/Students"));
const DSAManage = lazy(() => import("./pages/admin/DSAManage"));
const InterviewManage = lazy(() => import("./pages/admin/InterviewManage"));
const PlacementManage = lazy(() => import("./pages/admin/PlacementManage"));
const LearningManage = lazy(() => import("./pages/admin/LearningManage"));
const Analytics = lazy(() => import("./pages/admin/Analytics"));
const JobsManage = lazy(() => import("./pages/admin/JobsManage"));
const PracticeManage = lazy(() => import("./pages/admin/PracticeManage"));
const AdminApplications = lazy(() => import("./pages/admin/Applications"));

const page = (el) => <Suspense fallback={<PageLoader />}>{el}</Suspense>;

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Auth screens use their own split-screen layout (see AuthCard) */}
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      <Route path="/student" element={<ProtectedRoute allowedRoles={["student"]} />}>
        <Route element={<AppShell role="student" />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={page(<StudentDashboard />)} />
          <Route path="profile" element={page(<Profile />)} />
          <Route path="dsa" element={page(<DSA />)} />
          <Route path="dsa/:slug" element={page(<DSATopic />)} />
          <Route path="dsa/:slug/:questionId" element={page(<DSAWorkspace />)} />
          <Route path="interview" element={page(<Interview />)} />
          <Route path="interview/mock" element={page(<MockInterview />)} />
          <Route path="resume" element={page(<ResumeBuilder />)} />
          <Route path="practice" element={page(<Practice />)} />
          <Route path="practice/attempts/:id" element={page(<PracticeResult />)} />
          <Route path="practice/:slug" element={page(<PracticeRunner />)} />
          <Route path="jobs" element={page(<JobBoard />)} />
          <Route path="jobs/:id" element={page(<JobDetail />)} />
          <Route path="applications" element={page(<Applications />)} />
          <Route path="placement" element={page(<Placement />)} />
          <Route path="learning" element={page(<LearningHub />)} />
          <Route path="learning/:slug" element={page(<LearningPath />)} />
          <Route path="progress" element={page(<Progress />)} />
          <Route path="settings" element={page(<Settings />)} />
          <Route path="*" element={<NotFound inApp />} />
        </Route>
      </Route>

      <Route path="/user" element={<ProtectedRoute allowedRoles={["user"]} />}>
        <Route element={<AppShell role="user" />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={page(<UserDashboard />)} />
          <Route path="jobs" element={page(<JobBoard />)} />
          <Route path="jobs/:id" element={page(<JobDetail />)} />
          <Route path="resources" element={page(<CareerResources />)} />
          <Route path="learning" element={page(<LearningHub />)} />
          <Route path="learning/:slug" element={page(<LearningPath />)} />
          <Route path="saved" element={page(<SavedResources />)} />
          <Route path="profile" element={page(<Profile />)} />
          <Route path="settings" element={page(<Settings />)} />
          <Route path="*" element={<NotFound inApp />} />
        </Route>
      </Route>

      <Route path="/admin" element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route element={<AppShell role="admin" />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={page(<AdminOverview />)} />
          <Route path="overview" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="users" element={page(<AdminUsers />)} />
          <Route path="students" element={page(<AdminStudents />)} />
          <Route path="dsa" element={page(<DSAManage />)} />
          <Route path="interview" element={page(<InterviewManage />)} />
          <Route path="placement" element={page(<PlacementManage />)} />
          <Route path="learning" element={page(<LearningManage />)} />
          <Route path="practice" element={page(<PracticeManage />)} />
          <Route path="jobs" element={page(<JobsManage />)} />
          <Route path="applications" element={page(<AdminApplications />)} />
          <Route path="analytics" element={page(<Analytics />)} />
          <Route path="settings" element={page(<Settings />)} />
          <Route path="*" element={<NotFound inApp />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default AppRoutes;
