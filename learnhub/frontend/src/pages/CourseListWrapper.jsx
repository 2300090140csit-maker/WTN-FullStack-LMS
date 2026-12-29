import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import CourseCard from '../components/CourseCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { courseAPI, enrollmentAPI } from '../api/axiosClient';

export default function MyCoursesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [viewMode, setViewMode] = useState('card');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);
      try {
        const [cRes, eRes] = await Promise.allSettled([
          user.role === 'INSTRUCTOR' ? courseAPI.list({ instructorId: user.id }) : courseAPI.list(),
          enrollmentAPI.list({ studentId: user.id }),
        ]);
        const allCourses = cRes.status === 'fulfilled' ? cRes.value.data || [] : [];
        const enList = eRes.status === 'fulfilled' ? eRes.value.data || [] : [];
        setEnrollments(enList);
        if (user.role === 'STUDENT') {
          const ids = new Set(enList.map((e) => e.courseId));
          setCourses(allCourses.filter((c) => ids.has(c.id)));
        } else {
          setCourses(allCourses);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  return (
    <Layout breadcrumbs={[{ label: 'Site pages' }, { label: 'My courses' }]}>
      <SectionBox title="My Courses">
        <div className="lh-toolbar">
          <select className="lh-select-green" value={viewMode} onChange={(e) => setViewMode(e.target.value)}>
            <option value="card">Card</option>
            <option value="list">List</option>
          </select>
        </div>
        {loading ? <LoadingSpinner /> : courses.length === 0 ? (
          <div className="lh-empty">
            No courses here yet.{' '}
            <button className="lh-btn-green" onClick={() => navigate('/courses')}>Browse All Courses</button>
          </div>
        ) : (
          <div className={viewMode === 'card' ? 'lh-course-grid' : ''}>
            {courses.map((c) => {
              const en = enrollments.find((e) => e.courseId === c.id);
              return (
                <CourseCard
                  key={c.id}
                  course={c}
                  viewMode={viewMode}
                  progress={en?.progressPercent}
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
