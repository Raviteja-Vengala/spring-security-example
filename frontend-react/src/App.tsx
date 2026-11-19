import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./useAuth";
import { AccessDenied, AppShell, LoadingState } from "./components";
import { LoginPage, RegisterPage } from "./AuthPages";
import {
  AccessDeniedPage, AdminUsersPage, CourseExplorer, DashboardRedirect,
  InstructorDashboard, MyEnrollments, ProfilePage,
} from "./DashboardPages";
import type { ReactNode } from "react";
import type { Role } from "./types";

function PrivateLayout() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState label="Restoring your session..." />;
  if (!user) return <Navigate to="/login" replace />;
  return <AppShell />;
}
function RoleOnly({ role, children }: { role: Role; children: ReactNode }) {
  const { user } = useAuth();
  return user?.role === role ? <>{children}</> : <AccessDeniedPage />;
}
function PublicOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState />;
  return user ? <Navigate to="/" replace /> : <>{children}</>;
}
export default function App() {
  return <Routes>
    <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
    <Route path="/register" element={<PublicOnly><RegisterPage /></PublicOnly>} />
    <Route element={<PrivateLayout />}>
      <Route index element={<DashboardRedirect />} />
      <Route path="courses" element={<CourseExplorer />} />
      <Route path="enrollments" element={<RoleOnly role="STUDENT"><MyEnrollments /></RoleOnly>} />
      <Route path="instructor/courses" element={<RoleOnly role="INSTRUCTOR"><InstructorDashboard /></RoleOnly>} />
      <Route path="admin/users" element={<RoleOnly role="ADMIN"><AdminUsersPage /></RoleOnly>} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="*" element={<AccessDenied />} />
    </Route>
  </Routes>;
}