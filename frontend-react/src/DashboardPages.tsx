import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, BookOpen, BookOpenCheck, GraduationCap, Plus, Search, Shield, Users } from "lucide-react";
import { adminApi, courseApi, enrollmentApi, errorMessage } from "./api";
import { useAuth } from "./useAuth";
import { AccessDenied, CourseCard, EmptyState, LoadingState, Modal, Notice, PageHeading, RolePill, StatCard } from "./components";
import type { Course, Enrollment, Role, UserRecord } from "./types";

function AsyncError({ error }: { error: string }) { return error ? <Notice>{error}</Notice> : null; }

export function DashboardRedirect() {
  const { user } = useAuth();
  if (user?.role === "ADMIN") return <AdminDashboard />;
  if (user?.role === "INSTRUCTOR") return <InstructorDashboard />;
  if (user?.role === "STUDENT") return <StudentDashboard />;
  return <AccessDenied />;
}

export function StudentDashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([courseApi.list(), enrollmentApi.mine()])
      .then(([all, mine]) => { setCourses(all); setEnrollments(mine); })
      .catch((failure) => setError(errorMessage(failure)))
      .finally(() => setLoading(false));
  }, []);
  const enrolledIds = useMemo(() => new Set(enrollments.map((entry) => entry.courseId)), [enrollments]);
  const recommended = courses.filter((course) => !enrolledIds.has(course.id)).slice(0, 3);
  return <>
    <PageHeading eyebrow="STUDENT DASHBOARD" title={"Welcome back, " + (user?.username || "learner")} description="A clear view of your courses and what you can learn next." action={<Link className="button button-primary" to="/courses">Explore courses <ArrowRight size={16} /></Link>} />
    <AsyncError error={error} />
    {loading ? <LoadingState /> : <>
      <section className="stats-grid">
        <StatCard icon={BookOpen} label="Available courses" value={courses.length} note="In the course catalog" />
        <StatCard icon={BookOpenCheck} label="My enrollments" value={enrollments.length} note="Courses you have joined" tone="green" />
        <StatCard icon={GraduationCap} label="Ready to explore" value={Math.max(0, courses.length - enrolledIds.size)} note="Not enrolled yet" tone="blue" />
      </section>
      <div className="section-heading"><div><span className="eyebrow">PICK UP SOMETHING NEW</span><h2>Courses to explore</h2></div><Link className="text-link" to="/courses">View all <ArrowRight size={15} /></Link></div>
      {recommended.length ? <div className="course-grid">{recommended.map((course) => <CourseCard key={course.id} course={course} />)}</div> : <EmptyState title="You’re enrolled in every course" description="Check back later for new courses added to the catalog." />}
      {enrollments.length > 0 && <div className="inline-link-wrap"><Link className="button button-outline" to="/enrollments">View my enrollments <ArrowRight size={16} /></Link></div>}
    </>}
  </>;
}

export function CourseExplorer() {
  const { user } = useAuth();
  const role = user?.role;
  const [params, setParams] = useSearchParams();
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const query = params.get("q") || "";

  const refresh = useCallback(async () => {
    try {
      const [all, mine] = await Promise.all([
        courseApi.list(),
        role === "STUDENT" ? enrollmentApi.mine() : Promise.resolve([] as Enrollment[]),
      ]);
      setError(""); setCourses(all); setEnrollments(mine);
    } catch (failure) { setError(errorMessage(failure)); }
  }, [role]);

  useEffect(() => {
    let active = true;
    Promise.all([
      courseApi.list(),
      role === "STUDENT" ? enrollmentApi.mine() : Promise.resolve([] as Enrollment[]),
    ])
      .then(([all, mine]) => { if (active) { setCourses(all); setEnrollments(mine); } })
      .catch((failure) => { if (active) setError(errorMessage(failure)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [role]);

  const enrolledIds = useMemo(() => new Set(enrollments.map((entry) => entry.courseId)), [enrollments]);
  const filtered = courses.filter((course) => (course.title + " " + course.instructor).toLowerCase().includes(query.toLowerCase()));
  async function enroll(id: number) {
    setBusyId(id); setError(""); setNotice("");
    try { await enrollmentApi.enroll(id); setNotice("You’re enrolled. Your place is saved."); await refresh(); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { setBusyId(null); }
  }
  return <>
    <PageHeading eyebrow="COURSE CATALOG" title="Find your next course" description="Explore the courses currently available in your learning space." />
    <div className="catalog-toolbar"><div className="catalog-search"><Search size={17} /><input aria-label="Filter courses" placeholder="Search by title or instructor" value={query} onChange={(event) => setParams(event.target.value ? { q: event.target.value } : {}, { replace: true })} /></div><span className="result-count">{filtered.length} {filtered.length === 1 ? "course" : "courses"}</span></div>
    {notice && <Notice tone="success">{notice}</Notice>}<AsyncError error={error} />
    {loading ? <LoadingState label="Loading the course catalog..." /> : filtered.length ? <div className="course-grid">{filtered.map((course) => <CourseCard key={course.id} course={course} enrolled={enrolledIds.has(course.id)} action={role === "STUDENT" ? () => void enroll(course.id) : undefined} actionLabel={enrolledIds.has(course.id) ? "Already enrolled" : busyId === course.id ? "Enrolling..." : "Enroll now"} disabled={enrolledIds.has(course.id) || busyId === course.id} />)}</div> : <EmptyState icon={Search} title="No courses found" description={query ? "Try a different title or instructor name." : "There are no courses in the catalog yet."} />}
  </>;
}
export function MyEnrollments() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try { const [all, mine] = await Promise.all([courseApi.list(), enrollmentApi.mine()]); setError(""); setCourses(all); setEnrollments(mine); }
    catch (failure) { setError(errorMessage(failure)); }
  }, []);
  useEffect(() => {
    let active = true;
    Promise.all([courseApi.list(), enrollmentApi.mine()])
      .then(([all, mine]) => { if (active) { setCourses(all); setEnrollments(mine); } })
      .catch((failure) => { if (active) setError(errorMessage(failure)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function drop(courseId: number) {
    if (!window.confirm("Drop this course?")) return;
    setBusyId(courseId); setError("");
    try { await enrollmentApi.drop(courseId); await refresh(); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { setBusyId(null); }
  }
  const byId = new Map(courses.map((course) => [course.id, course]));
  return <>
    <PageHeading eyebrow="YOUR LEARNING" title="My enrollments" description="The courses you’ve joined are listed here." action={<Link className="button button-outline" to="/courses">Explore courses</Link>} />
    <AsyncError error={error} />
    {loading ? <LoadingState /> : enrollments.length ? <div className="course-grid">{enrollments.map((entry) => {
      const course = byId.get(entry.courseId);
      return course ? <CourseCard key={entry.id} course={course} enrolled action={() => void drop(course.id)} actionLabel={busyId === course.id ? "Dropping..." : "Drop course"} disabled={busyId === course.id} /> : <div className="panel missing-course" key={entry.id}><b>Course {entry.courseId}</b><p>This course is no longer in the catalog.</p></div>;
    })}</div> : <EmptyState icon={BookOpenCheck} title="No enrollments yet" description="Explore the catalog and enroll in a course to see it here." action={<Link className="button button-primary" to="/courses">Explore courses</Link>} />}
  </>;
}
export function InstructorDashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [title, setTitle] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [rosterCourse, setRosterCourse] = useState<Course | null>(null);
  const [roster, setRoster] = useState<Enrollment[]>([]);
  const [rosterBusy, setRosterBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const refresh = useCallback(async () => {
    try { const all = await courseApi.list(); setError(""); setCourses(all.filter((course) => course.instructor === user?.username)); }
    catch (failure) { setError(errorMessage(failure)); }
  }, [user?.username]);
  useEffect(() => {
    let active = true;
    courseApi.list()
      .then((all) => { if (active) setCourses(all.filter((course) => course.instructor === user?.username)); })
      .catch((failure) => { if (active) setError(errorMessage(failure)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.username]);
  async function saveCourse(event: FormEvent) {
    event.preventDefault(); setError(""); setNotice(""); setBusy(true);
    try {
      if (editId !== null) await courseApi.update(editId, title.trim());
      else await courseApi.create(title.trim());
      setTitle(""); setEditId(null); setNotice(editId !== null ? "Course title updated." : "Course created."); await refresh();
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusy(false); }
  }
  async function showRoster(course: Course) {
    setRosterCourse(course); setRosterBusy(true); setError("");
    try { setRoster(await enrollmentApi.roster(course.id)); }
    catch (failure) { setError(errorMessage(failure)); setRosterCourse(null); }
    finally { setRosterBusy(false); }
  }
  return <>
    <PageHeading eyebrow="INSTRUCTOR SPACE" title={"Your courses, " + (user?.username || "instructor")} description="Create and update courses you own, then review their enrollment rosters." />
    <AsyncError error={error} />{notice && <Notice tone="success">{notice}</Notice>}
    <section className="panel create-panel"><div className="panel-intro"><span className="panel-icon"><Plus size={20} /></span><div><h2>{editId !== null ? "Update a course" : "Create a course"}</h2><p>Course titles can be up to 100 characters.</p></div></div>
      <form className="inline-form" onSubmit={saveCourse}><input className="text-input" aria-label="Course title" maxLength={100} minLength={1} required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Introduction to Java" /><button className="button button-primary" disabled={busy}>{busy ? "Saving..." : editId !== null ? "Save changes" : "Create course"}</button>{editId !== null && <button className="button button-ghost" type="button" onClick={() => { setEditId(null); setTitle(""); }}>Cancel</button>}</form>
    </section>
    <div className="section-heading"><div><span className="eyebrow">COURSE MANAGEMENT</span><h2>Courses you own <span className="count-chip">{courses.length}</span></h2></div></div>
    {loading ? <LoadingState /> : courses.length ? <div className="course-grid">{courses.map((course) => <article className="course-card instructor-card" key={course.id}><div className="course-art"><div className="course-art-orbit orbit-one" /><div className="course-art-orbit orbit-two" /><span>{course.title.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase()}</span><BookOpenCheck size={22} className="course-art-icon" /></div><div className="course-card-body"><span className="course-tag">COURSE · #{course.id}</span><h3>{course.title}</h3><div className="instructor-actions"><button className="button button-soft" onClick={() => void showRoster(course)}><Users size={15} /> View roster</button><button className="button button-ghost" onClick={() => { setEditId(course.id); setTitle(course.title); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit title</button></div></div></article>)}</div> : <EmptyState icon={GraduationCap} title="No courses yet" description="Create your first course above. Only courses owned by your account appear here." />}
    {rosterCourse && <Modal title={"Roster · " + rosterCourse.title} onClose={() => setRosterCourse(null)}>{rosterBusy ? <LoadingState label="Loading roster..." /> : roster.length ? <div className="roster-list">{roster.map((entry) => <div className="roster-row" key={entry.id}><span className="mini-avatar">{entry.student.slice(0, 1).toUpperCase()}</span><span>{entry.student}</span><span className="muted-small">Enrollment #{entry.id}</span></div>)}</div> : <EmptyState icon={Users} title="No students yet" description="The roster will show students after they enroll." />}</Modal>}
  </>;
}
export function AdminDashboard() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const counts = useMemo(() => ({
    students: users.filter((entry) => entry.role === "STUDENT").length,
    instructors: users.filter((entry) => entry.role === "INSTRUCTOR").length,
    admins: users.filter((entry) => entry.role === "ADMIN").length,
  }), [users]);
  useEffect(() => { adminApi.users().then(setUsers).catch((failure) => setError(errorMessage(failure))).finally(() => setLoading(false)); }, []);
  return <>
    <PageHeading eyebrow="ADMINISTRATION" title="User overview" description="Account counts come from the user list returned by the API." action={<Link className="button button-primary" to="/admin/users">Manage users <ArrowRight size={16} /></Link>} />
    <AsyncError error={error} />
    {loading ? <LoadingState /> : <section className="stats-grid"><StatCard icon={Users} label="Total users" value={users.length} note="Accounts in this API" /><StatCard icon={BookOpen} label="Students" value={counts.students} note="Role: STUDENT" tone="green" /><StatCard icon={GraduationCap} label="Instructors" value={counts.instructors} note="Role: INSTRUCTOR" tone="blue" /><StatCard icon={Shield} label="Administrators" value={counts.admins} note="Role: ADMIN" tone="amber" /></section>}
    <div className="admin-note"><Shield size={17} /><p>User role changes are enforced by the API. A user’s existing JWT keeps its current role claims until the next login.</p></div>
  </>;
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    adminApi.users()
      .then((list) => { if (active) setUsers(list); })
      .catch((failure) => { if (active) setError(errorMessage(failure)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function changeRole(id: number, role: Role) {
    setBusyId(id); setError(""); setNotice("");
    try {
      const updated = await adminApi.setRole(id, role);
      setUsers((current) => current.map((entry) => entry.id === updated.id ? updated : entry));
      setNotice("Role updated. The user must sign in again for the new role to appear in a JWT.");
    } catch (failure) { setError(errorMessage(failure)); }
    finally { setBusyId(null); }
  }
  const filtered = users.filter((entry) => entry.username.toLowerCase().includes(query.toLowerCase()));
  return <>
    <PageHeading eyebrow="ADMINISTRATION" title="User management" description="Search accounts and change a user’s role." />
    {notice && <Notice tone="success">{notice}</Notice>}<AsyncError error={error} />
    <div className="panel table-panel"><div className="table-toolbar"><div><h2>All accounts</h2><p>{users.length} users returned by the API</p></div><div className="table-search"><Search size={16} /><input aria-label="Search users" placeholder="Search username" value={query} onChange={(event) => setQuery(event.target.value)} /></div></div>
      {loading ? <LoadingState label="Loading users..." /> : filtered.length ? <div className="table-scroll"><table><thead><tr><th>USER</th><th>ACCOUNT ID</th><th>ROLE</th><th>CHANGE ROLE</th></tr></thead><tbody>{filtered.map((entry) => <tr key={entry.id}><td><div className="table-user"><span className="avatar avatar-small">{entry.username.slice(0, 1).toUpperCase()}</span><b>{entry.username}</b></div></td><td className="muted-small">#{entry.id}</td><td><RolePill role={entry.role} /></td><td><select className="role-select" aria-label={"Change role for " + entry.username} value={entry.role} disabled={busyId === entry.id} onChange={(event) => void changeRole(entry.id, event.target.value as Role)}><option value="STUDENT">Student</option><option value="INSTRUCTOR">Instructor</option><option value="ADMIN">Administrator</option></select></td></tr>)}</tbody></table></div> : <EmptyState icon={Search} title="No users found" description="Try a different username." />}
    </div>
    <div className="admin-note"><Shield size={17} /><p>The API requires an admin token for this page. The backend decides whether each role change is allowed.</p></div>
  </>;
}
export function ProfilePage() {
  const { user } = useAuth();
  if (!user) return <AccessDenied />;
  return <>
    <PageHeading eyebrow="ACCOUNT" title="Your profile" description="Identity and role information returned by the authenticated API." />
    <section className="panel profile-card"><div className="profile-avatar">{user.username.slice(0, 1).toUpperCase()}</div><div className="profile-info"><span className="eyebrow">SIGNED IN AS</span><h2>{user.username}</h2><RolePill role={user.role} /><div className="profile-authorities"><span className="eyebrow">AUTHORITIES</span><div>{user.authorities.map((authority) => <span className="authority-chip" key={authority}>{authority}</span>)}</div></div></div></section>
    <div className="admin-note"><Shield size={17} /><p>This profile is loaded from <code>GET /api/me</code>; the UI does not grant permissions itself.</p></div>
  </>;
}
export function AccessDeniedPage() { return <AccessDenied />; }