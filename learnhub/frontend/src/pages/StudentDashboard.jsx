import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import CourseCard from '../components/CourseCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { courseAPI, enrollmentAPI, assessmentAPI, certificateAPI } from '../api/axiosClient';

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);
      try {
        const [cRes, eRes, aRes, certRes] = await Promise.allSettled([
          courseAPI.list(),
          enrollmentAPI.list({ studentId: user.id }),
          assessmentAPI.listAttempts({ studentId: user.id }),
          certificateAPI.list(user.id),
        ]);
        if (cRes.status === 'fulfilled') setCourses(cRes.value.data || []);
        if (eRes.status === 'fulfilled') setEnrollments(eRes.value.data || []);
        if (aRes.status === 'fulfilled') setAttempts(aRes.value.data || []);
        if (certRes.status === 'fulfilled') setCerts(certRes.value.data || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  const enrolledIds = new Set(enrollments.map((e) => e.courseId));
  const myCourses = courses.filter((c) => enrolledIds.has(c.id));
  const avgProgress = enrollments.length
    ? Math.round(enrollments.reduce((s, e) => s + (e.progressPercent || 0), 0) / enrollments.length)
    : 0;

  return (
    <Layout breadcrumbs={[{ label: 'Student Dashboard' }]}>
      <SectionBox title="Student Learning Summary">
        <div className="lh-kpi-grid">
          <div className="lh-kpi-card"><div className="lh-kpi-value">{enrollments.length}</div><div className="lh-kpi-label">Enrolled Courses</div></div>
          <div className="lh-kpi-card green"><div className="lh-kpi-value">{avgProgress}%</div><div className="lh-kpi-label">Avg Progress</div></div>
          <div className="lh-kpi-card amber"><div className="lh-kpi-value">{attempts.length}</div><div className="lh-kpi-label">Quiz Attempts</div></div>
          <div className="lh-kpi-card pink"><div className="lh-kpi-value">{certs.length}</div><div className="lh-kpi-label">Certificates Earned</div></div>
        </div>

        <div className="lh-toolbar">
          <Link to="/courses" className="lh-btn-green">Browse All Courses</Link>
          <Link to="/progress" className="lh-btn-dark">View Progress</Link>
          <Link to="/certificates" className="lh-btn-outline">My Certificates</Link>
        </div>

        {loading ? <LoadingSpinner /> : myCourses.length === 0 ? (
          <div className="lh-empty">You are not enrolled in any courses yet. Browse All Courses to enroll.</div>
        ) : (
          <div className="lh-course-grid">
            {myCourses.map((c) => {
              const en = enrollments.find((e) => e.courseId === c.id);
              return (
                <CourseCard
                  key={c.id}
                  course={c}
                  progress={en?.progressPercent || 0}
                  onOpen={(x) => navigate(`/courses/${x.id}`)}
                />
              );
            })}
          </div>
        )}
      </SectionBox>
    </Layout>
  );
}
