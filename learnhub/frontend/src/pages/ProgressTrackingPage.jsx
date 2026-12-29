import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { enrollmentAPI, courseAPI } from '../api/axiosClient';

export default function ProgressTrackingPage() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);
      try {
        const [eRes, cRes] = await Promise.allSettled([
          enrollmentAPI.list({ studentId: user.id }),
          courseAPI.list(),
        ]);
        if (eRes.status === 'fulfilled') setEnrollments(eRes.value.data || []);
        if (cRes.status === 'fulfilled') setCourses(cRes.value.data || []);
      } finally { setLoading(false); }
    };
    load();
  }, [user]);

  const map = Object.fromEntries(courses.map((c) => [c.id, c]));

  return (
    <Layout breadcrumbs={[{ label: 'Progress Tracking' }]}>
      <SectionBox title="Student Progress Tracking">
        {loading ? <LoadingSpinner /> : enrollments.length === 0 ? (
          <div className="lh-empty">Enroll in courses to track your learning progress.</div>
        ) : (
          <table className="lh-table">
            <thead><tr><th>Course</th><th>Progress</th><th>Percent</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {enrollments.map((e) => (
                <tr key={e.id}>
                  <td><strong>{map[e.courseId]?.title || `Course #${e.courseId}`}</strong></td>
                  <td style={{ width: 220 }}><div className="lh-progress-bar"><div className="lh-progress-fill" style={{ width: `${e.progressPercent}%` }} /></div></td>
                  <td><strong>{e.progressPercent}%</strong></td>
                  <td><span className={`lh-badge ${e.status === 'COMPLETED' ? 'lh-badge-green' : 'lh-badge-amber'}`}>{e.status}</span></td>
                  <td><Link className="lh-btn-dark" to={`/courses/${e.courseId}`}>Continue</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionBox>
    </Layout>
  );
}
