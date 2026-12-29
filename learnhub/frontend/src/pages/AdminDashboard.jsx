import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import LoadingSpinner from '../components/LoadingSpinner';
import { userAPI, courseAPI, enrollmentAPI, certificateAPI } from '../api/axiosClient';

export default function AdminDashboard() {
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [certs, setCerts] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [uRes, cRes, eRes, certRes, us, cs, es] = await Promise.allSettled([
        userAPI.list(),
        courseAPI.list(),
        enrollmentAPI.list(),
        certificateAPI.list(),
        userAPI.stats(),
        courseAPI.stats(),
        enrollmentAPI.stats(),
      ]);
      if (uRes.status === 'fulfilled') setUsers(uRes.value.data || []);
      if (cRes.status === 'fulfilled') setCourses(cRes.value.data || []);
      if (eRes.status === 'fulfilled') setEnrollments(eRes.value.data || []);
      if (certRes.status === 'fulfilled') setCerts(certRes.value.data || []);
      setStats({
        ...(us.status === 'fulfilled' ? us.value.data : {}),
        ...(cs.status === 'fulfilled' ? cs.value.data : {}),
        ...(es.status === 'fulfilled' ? es.value.data : {}),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const toggleUser = async (id) => {
    await userAPI.toggleActive(id);
    setMsg('User status updated.');
    loadAll();
  };

  const deleteCourse = async (id) => {
    if (!window.confirm('Delete this course permanently?')) return;
    await courseAPI.remove(id);
    setMsg('Course deleted.');
    loadAll();
  };

  return (
    <Layout breadcrumbs={[{ label: 'Admin Dashboard' }]}>
      <SectionBox title="Administration & System Reports">
        {msg && <div className="lh-alert lh-alert-success">{msg}</div>}
        <div className="lh-kpi-grid">
          <div className="lh-kpi-card"><div className="lh-kpi-value">{stats.students ?? 0}</div><div className="lh-kpi-label">Students</div></div>
          <div className="lh-kpi-card amber"><div className="lh-kpi-value">{stats.instructors ?? 0}</div><div className="lh-kpi-label">Instructors</div></div>
          <div className="lh-kpi-card green"><div className="lh-kpi-value">{stats.totalCourses ?? courses.length}</div><div className="lh-kpi-label">Total Courses</div></div>
          <div className="lh-kpi-card pink"><div className="lh-kpi-value">{stats.totalEnrollments ?? enrollments.length}</div><div className="lh-kpi-label">Enrollments</div></div>
        </div>

        <div className="lh-tabs">
          <button className={`lh-tab${tab === 'users' ? ' active' : ''}`} onClick={() => setTab('users')}>Users ({users.length})</button>
          <button className={`lh-tab${tab === 'courses' ? ' active' : ''}`} onClick={() => setTab('courses')}>Courses ({courses.length})</button>
          <button className={`lh-tab${tab === 'enrollments' ? ' active' : ''}`} onClick={() => setTab('enrollments')}>Enrollments ({enrollments.length})</button>
          <button className={`lh-tab${tab === 'certificates' ? ' active' : ''}`} onClick={() => setTab('certificates')}>Certificates ({certs.length})</button>
        </div>

        {loading ? <LoadingSpinner /> : (
          <>
            {tab === 'users' && (
              <div className="lh-table-wrap">
                <table className="lh-table">
                  <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Dept</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td>{u.studentId}</td>
                        <td><strong>{u.fullName}</strong></td>
                        <td>{u.email}</td>
                        <td><span className={`lh-badge ${u.role === 'ADMIN' ? 'lh-badge-red' : u.role === 'INSTRUCTOR' ? 'lh-badge-amber' : 'lh-badge-dark'}`}>{u.role}</span></td>
                        <td>{u.department}</td>
                        <td><span className={`lh-badge ${u.active ? 'lh-badge-green' : 'lh-badge-red'}`}>{u.active ? 'ACTIVE' : 'INACTIVE'}</span></td>
                        <td>
                          <button className="lh-btn-outline" onClick={() => toggleUser(u.id)}>
                            {u.active ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'courses' && (
              <div className="lh-table-wrap">
                <table className="lh-table">
                  <thead><tr><th>Code</th><th>Title</th><th>Instructor</th><th>Category</th><th>Pass %</th><th>Action</th></tr></thead>
                  <tbody>
                    {courses.map((c) => (
                      <tr key={c.id}>
                        <td>{c.courseCode}</td>
                        <td><strong>{c.title}</strong></td>
                        <td>{c.instructorName}</td>
                        <td>{c.category}</td>
                        <td>{c.passingScore}%</td>
                        <td><button className="lh-btn-red" onClick={() => deleteCourse(c.id)}>Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'enrollments' && (
              <div className="lh-table-wrap">
                <table className="lh-table">
                  <thead><tr><th>ID</th><th>Student ID</th><th>Course ID</th><th>Status</th><th>Progress</th></tr></thead>
                  <tbody>
                    {enrollments.map((e) => (
                      <tr key={e.id}>
                        <td>{e.id}</td>
                        <td>{e.studentId}</td>
                        <td>{e.courseId}</td>
                        <td><span className={`lh-badge ${e.status === 'COMPLETED' ? 'lh-badge-green' : 'lh-badge-amber'}`}>{e.status}</span></td>
                        <td>{e.progressPercent}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'certificates' && (
              <div className="lh-table-wrap">
                <table className="lh-table">
                  <thead><tr><th>Code</th><th>Student</th><th>Course</th><th>Score</th><th>Download</th></tr></thead>
                  <tbody>
                    {certs.map((c) => (
                      <tr key={c.id}>
                        <td><code>{c.certificateCode}</code></td>
                        <td>{c.studentName}</td>
                        <td>{c.courseTitle}</td>
                        <td>{c.finalScore}%</td>
                        <td><a className="lh-btn-green" href={certificateAPI.downloadUrl(c.id)} target="_blank" rel="noreferrer">PDF</a></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </SectionBox>
    </Layout>
  );
}
