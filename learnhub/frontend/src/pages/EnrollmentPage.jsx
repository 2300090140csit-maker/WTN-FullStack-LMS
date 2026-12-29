import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { courseAPI, enrollmentAPI } from '../api/axiosClient';

export default function EnrollmentPage() {
  const { user, refreshSidebar } = useAuth();
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [cRes, eRes] = await Promise.allSettled([
        courseAPI.list(),
        user?.role === 'STUDENT' ? enrollmentAPI.list({ studentId: user.id }) : enrollmentAPI.list(),
      ]);
      if (cRes.status === 'fulfilled') setCourses(cRes.value.data || []);
      if (eRes.status === 'fulfilled') setEnrollments(eRes.value.data || []);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [user]);

  const enroll = async (courseId) => {
    await enrollmentAPI.enroll(user.id, courseId);
    setMsg('Enrolled successfully.');
    refreshSidebar(user);
    load();
  };

  const unenroll = async (id) => {
    await enrollmentAPI.remove(id);
    setMsg('Enrollment removed.');
    refreshSidebar(user);
    load();
  };

  const courseMap = Object.fromEntries(courses.map((c) => [c.id, c]));

  return (
    <Layout breadcrumbs={[{ label: 'Enrollments' }]}>
      <SectionBox title="Course Enrollments">
        {msg && <div className="lh-alert lh-alert-success">{msg}</div>}
        {loading ? <LoadingSpinner /> : (
          <>
            <h3 style={{ fontSize: 14, marginBottom: 8 }}>Current Enrollments ({enrollments.length})</h3>
            <div className="lh-table-wrap" style={{ marginBottom: 20 }}>
              <table className="lh-table">
                <thead><tr><th>Course</th><th>Student ID</th><th>Status</th><th>Progress</th><th>Action</th></tr></thead>
                <tbody>
                  {enrollments.map((e) => (
                    <tr key={e.id}>
                      <td><Link to={`/courses/${e.courseId}`}><strong>{courseMap[e.courseId]?.title || `Course #${e.courseId}`}</strong></Link></td>
                      <td>{e.studentId}</td>
                      <td><span className={`lh-badge ${e.status === 'COMPLETED' ? 'lh-badge-green' : 'lh-badge-amber'}`}>{e.status}</span></td>
                      <td style={{ minWidth: 140 }}>
                        <div className="lh-progress-bar"><div className="lh-progress-fill" style={{ width: `${e.progressPercent}%` }} /></div>
                        <small>{e.progressPercent}%</small>
                      </td>
                      <td><button className="lh-btn-red" onClick={() => unenroll(e.id)}>Remove</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {user?.role === 'STUDENT' && (
              <>
                <h3 style={{ fontSize: 14, marginBottom: 8 }}>Quick Enroll</h3>
                <div className="lh-table-wrap">
                  <table className="lh-table">
                    <thead><tr><th>Code</th><th>Title</th><th>Instructor</th><th>Action</th></tr></thead>
                    <tbody>
                      {courses.map((c) => {
                        const already = enrollments.some((e) => e.courseId === c.id);
                        return (
                          <tr key={c.id}>
                            <td>{c.courseCode}</td>
                            <td>{c.title}</td>
                            <td>{c.instructorName}</td>
                            <td>
                              {already ? <span className="lh-badge lh-badge-green">ENROLLED</span> : (
                                <button className="lh-btn-green" onClick={() => enroll(c.id)}>Enroll</button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </>
        )}
      </SectionBox>
    </Layout>
  );
}
