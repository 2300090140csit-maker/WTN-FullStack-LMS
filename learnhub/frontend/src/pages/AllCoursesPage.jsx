import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import CourseCard from '../components/CourseCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { courseAPI, enrollmentAPI } from '../api/axiosClient';

export default function AllCoursesPage() {
  const { user, refreshSidebar } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [enrolledIds, setEnrolledIds] = useState(new Set());
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setSearch(searchParams.get('search') || '');
  }, [searchParams]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [cRes, eRes] = await Promise.allSettled([
          courseAPI.list({ search: search || undefined }),
          user ? enrollmentAPI.list({ studentId: user.id }) : Promise.resolve({ data: [] }),
        ]);
        if (cRes.status === 'fulfilled') setCourses(cRes.value.data || []);
        if (eRes.status === 'fulfilled') setEnrolledIds(new Set((eRes.value.data || []).map((e) => e.courseId)));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [search, user]);

  const handleEnroll = async (course) => {
    try {
      await enrollmentAPI.enroll(user.id, course.id);
      setEnrolledIds((prev) => new Set([...prev, course.id]));
      setMsg(`Enrolled in ${course.title}!`);
      refreshSidebar(user);
    } catch (err) {
      setMsg(err.response?.data?.message || 'Enrollment failed.');
    }
  };

  return (
    <Layout breadcrumbs={[{ label: 'All Courses' }]}>
      <SectionBox title="All Available Courses">
        {msg && <div className="lh-alert lh-alert-success">{msg}</div>}
        <div className="lh-toolbar">
          <input
            className="lh-toolbar-search"
            style={{ width: 260 }}
            placeholder="Search by course title or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {loading ? <LoadingSpinner /> : courses.length === 0 ? (
          <div className="lh-empty">No courses match your search.</div>
        ) : (
          <div className="lh-course-grid">
            {courses.map((c) => {
              const enrolled = enrolledIds.has(c.id);
              return (
                <CourseCard
                  key={c.id}
                  course={c}
                  onOpen={(x) => navigate(`/courses/${x.id}`)}
                  actionLabel={user?.role === 'STUDENT' ? (enrolled ? 'Open' : 'Enroll') : 'View'}
                  onAction={(x) => (user?.role === 'STUDENT' && !enrolled ? handleEnroll(x) : navigate(`/courses/${x.id}`))}
                />
              );
            })}
          </div>
        )}
      </SectionBox>
    </Layout>
  );
}
