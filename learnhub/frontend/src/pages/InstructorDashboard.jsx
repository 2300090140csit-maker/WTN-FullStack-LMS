import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import CourseCard from '../components/CourseCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { courseAPI, assessmentAPI } from '../api/axiosClient';

export default function InstructorDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [cRes, sRes] = await Promise.allSettled([
          courseAPI.list({ instructorId: user?.id }),
          assessmentAPI.listSubmissions(),
        ]);
        if (cRes.status === 'fulfilled') setCourses(cRes.value.data || []);
        if (sRes.status === 'fulfilled') setSubmissions(sRes.value.data || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  return (
    <Layout breadcrumbs={[{ label: 'Instructor Dashboard' }]}>
      <SectionBox
        title="Instructor Teaching Overview"
        right={<Link to="/instructor/create-course" className="lh-btn-green">+ Create New Course</Link>}
      >
        <div className="lh-kpi-grid">
          <div className="lh-kpi-card"><div className="lh-kpi-value">{courses.length}</div><div className="lh-kpi-label">My Courses</div></div>
          <div className="lh-kpi-card amber"><div className="lh-kpi-value">{submissions.length}</div><div className="lh-kpi-label">Submissions</div></div>
          <div className="lh-kpi-card green"><div className="lh-kpi-value">{submissions.filter((s) => s.status === 'GRADED').length}</div><div className="lh-kpi-label">Graded</div></div>
          <div className="lh-kpi-card pink"><div className="lh-kpi-value">{submissions.filter((s) => s.status === 'SUBMITTED').length}</div><div className="lh-kpi-label">Pending Review</div></div>
        </div>

        <div className="lh-toolbar">
          <Link to="/instructor/create-course" className="lh-btn-green">Create Course</Link>
          <Link to="/instructor/manage-courses" className="lh-btn-dark">Manage Courses</Link>
          <Link to="/assignments" className="lh-btn-outline">Assignments &amp; Grading</Link>
          <Link to="/quizzes" className="lh-btn-outline">Manage Quizzes</Link>
        </div>

        {loading ? <LoadingSpinner /> : courses.length === 0 ? (
          <div className="lh-empty">You have not created any courses yet. Click "Create New Course" to begin.</div>
        ) : (
          <div className="lh-course-grid">
            {courses.map((c) => (
              <CourseCard key={c.id} course={c} onOpen={(x) => navigate(`/courses/${x.id}`)} actionLabel="Manage" />
            ))}
          </div>
        )}
      </SectionBox>
    </Layout>
  );
}
