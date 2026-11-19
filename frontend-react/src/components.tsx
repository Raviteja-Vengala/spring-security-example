import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen, BookOpenCheck, ChevronDown, Compass, GraduationCap, LayoutDashboard,
  LogOut, Menu, Search, Shield, UserRound, Users, X, type LucideIcon,
} from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { useAuth } from "./useAuth";
import type { Course, Role } from "./types";

const roleLabel: Record<Role, string> = { STUDENT: "Student", INSTRUCTOR: "Instructor", ADMIN: "Administrator" };
interface NavItem { label: string; to: string; icon: LucideIcon; roles?: Role[]; }
const navItems: NavItem[] = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard },
  { label: "Explore courses", to: "/courses", icon: Compass },
  { label: "My enrollments", to: "/enrollments", icon: BookOpenCheck, roles: ["STUDENT"] },
  { label: "My courses", to: "/instructor/courses", icon: GraduationCap, roles: ["INSTRUCTOR"] },
  { label: "User management", to: "/admin/users", icon: Users, roles: ["ADMIN"] },
  { label: "My profile", to: "/profile", icon: UserRound },
];

export function Brand({ compact = false }: { compact?: boolean }) {
  return <div className={"brand" + (compact ? " brand-compact" : "")}><span className="brand-mark"><BookOpen size={20} strokeWidth={2.4} /></span>{!compact && <span className="brand-name">courseway<span>.</span></span>}</div>;
}
export function RolePill({ role }: { role: Role | null }) {
  return <span className={"role-pill " + (role ? "role-" + role.toLowerCase() : "")}>{role ? roleLabel[role] : "No role"}</span>;
}
export function AppShell() {
  const { user, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  if (!user) return null;
  const items = navItems.filter((item) => !item.roles || (user.role && item.roles.includes(user.role)));
  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate("/courses?q=" + encodeURIComponent(search.trim()));
    setMobileOpen(false);
  }
  const crumb = location.pathname === "/" ? "Dashboard" : location.pathname.split("/").filter(Boolean).at(-1)?.replaceAll("-", " ") || "Dashboard";
  return <div className="app-shell">
    {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <aside className={"sidebar" + (mobileOpen ? " sidebar-open" : "")}>
      <div className="sidebar-brand"><Brand /><button className="icon-button sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={19} /></button></div>
      <div className="workspace-label">LEARNING SPACE</div>
      <nav className="side-nav" aria-label="Main navigation">
        {items.map((item) => { const Icon = item.icon; return <NavLink key={item.to} end={item.to === "/"} to={item.to} onClick={() => setMobileOpen(false)} className={({ isActive }) => "nav-link" + (isActive ? " nav-link-active" : "")}><Icon size={18} /><span>{item.label}</span></NavLink>; })}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-help"><div className="help-icon"><Shield size={18} /></div><div><b>Learning securely</b><span>Protected with Spring Security</span></div></div>
        <button className="nav-link logout-link" onClick={() => { signOut(); navigate("/login"); }}><LogOut size={18} /><span>Sign out</span></button>
        <div className="sidebar-foot">COURSEWAY · LOCAL DEMO</div>
      </div>
    </aside>
    <div className="main-column">
      <header className="topbar">
        <button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={21} /></button>
        <div className="topbar-title">{location.pathname === "/courses" ? "Discover something new" : "Your learning space"}</div>
        <form className="top-search" onSubmit={onSearch}><Search size={17} /><input aria-label="Search courses" placeholder="Search courses..." value={search} onChange={(event) => setSearch(event.target.value)} /><kbd>↵</kbd></form>
        <div className="top-user"><div className="avatar">{user.username.slice(0, 1).toUpperCase()}</div><div className="top-user-copy"><b>{user.username}</b><span>{user.role ? roleLabel[user.role] : "Account"}</span></div><ChevronDown size={15} className="muted-icon" /></div>
      </header>
      <main className="content-area"><div className="content-wrap"><div className="breadcrumb"><span>Courseway</span><span className="crumb-sep">/</span><span>{crumb}</span></div><Outlet /></div></main>
    </div>
  </div>;
}

export function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow || "OVERVIEW"}</div><h1>{title}</h1>{description && <p className="page-description">{description}</p>}</div>{action && <div className="heading-action">{action}</div>}</div>;
}
export function StatCard({ icon: Icon, label, value, note, tone = "indigo" }: { icon: LucideIcon; label: string; value: number | string; note: string; tone?: string }) {
  return <div className="stat-card"><div className={"stat-icon tone-" + tone}><Icon size={19} /></div><div className="stat-value">{value}</div><div className="stat-label">{label}</div><div className="stat-note">{note}</div></div>;
}
export function Notice({ children, tone = "error" }: { children: ReactNode; tone?: "error" | "success" | "info" }) {
  return <div className={"notice notice-" + tone} role={tone === "error" ? "alert" : "status"}>{children}</div>;
}
export function LoadingState({ label = "Loading your workspace..." }: { label?: string }) {
  return <div className="loading-state"><span className="spinner" />{label}</div>;
}
export function EmptyState({ icon: Icon = BookOpen, title, description, action }: { icon?: LucideIcon; title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={24} /></span><h3>{title}</h3><p>{description}</p>{action}</div>;
}
export function CourseCard({ course, enrolled = false, action, actionLabel, disabled = false }: { course: Course; enrolled?: boolean; action?: () => void; actionLabel?: string; disabled?: boolean }) {
  const initials = course.title.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  return <article className="course-card">
    <div className="course-art"><div className="course-art-orbit orbit-one" /><div className="course-art-orbit orbit-two" /><span>{initials}</span><BookOpenCheck size={22} className="course-art-icon" /></div>
    <div className="course-card-body"><div className="course-card-meta"><span className="course-tag">COURSE</span>{enrolled && <span className="enrolled-tag">Enrolled</span>}</div><h3>{course.title}</h3><div className="instructor-line"><span className="mini-avatar">{course.instructor.slice(0, 1).toUpperCase()}</span><span>Instructor <b>{course.instructor}</b></span></div>{action && <button className={"button " + (enrolled ? "button-soft" : "button-primary") + " course-action"} disabled={disabled} onClick={action}>{actionLabel || (enrolled ? "Open course" : "Enroll now")}</button>}</div>
  </article>;
}
export function Modal({ title, onClose, children }: { title: string; onClose(): void; children: ReactNode }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-head"><h2 id="modal-title">{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={19} /></button></div>{children}</section></div>;
}
export function AccessDenied() {
  return <div className="center-state"><span className="empty-icon"><Shield size={24} /></span><h1>Access restricted</h1><p>Your current role does not have access to this page.</p></div>;
}