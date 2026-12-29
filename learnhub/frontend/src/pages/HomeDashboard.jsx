import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import CourseCard from '../components/CourseCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { AsteriskIcon, BookIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { courseAPI, enrollmentAPI } from '../api/axiosClient';

export default function HomeDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [filterCat, setFilterCat] = useState('ALL');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('title');
  const [viewMode, setViewMode] = useState('card');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [cRes, eRes] = await Promise.allSettled([
          courseAPI.list({ sort }),
          user ? enrollmentAPI.list({ studentId: user.id }) : Promise.resolve({ data: [] }),
        ]);
        if (cRes.status === 'fulfilled') setCourses(cRes.value.data || []);
        else setError('Could not reach CourseService via API Gateway. Start backend services and MySQL to load live data.');
        if (eRes.status === 'fulfilled') setEnrollments(eRes.value.data || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, sort]);

  const progressMap = useMemo(() => {
    const map = {};
    enrollments.forEach((e) => { map[e.courseId] = e.progressPercent || 0; });
    return map;
  }, [enrollments]);

  const categories = useMemo(() => {
    const set = new Set(courses.map((c) => c.category).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [courses]);

  const filtered = useMemo(() => {
    return courses.filter((c) => {
      const catOk = filterCat === 'ALL' || (c.category || '').toUpperCase() === filterCat.toUpperCase();
      const q = search.trim().toLowerCase();
      const searchOk = !q || c.title.toLowerCase().includes(q) || (c.courseCode || '').toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [courses, filterCat, search]);

  const recentCourses = useMemo(() => {
    if (enrollments.length > 0) {
      const ids = enrollments.slice(0, 3).map((e) => e.courseId);
      const matched = ids.map((id) => courses.find((c) => c.id === id)).filter(Boolean);
      if (matched.length > 0) return matched;
    }
    return courses.slice(0, 3);
  }, [courses, enrollments]);

  return (
    <Layout breadcrumbs={[{ label: 'Site pages' }, { label: 'My courses' }]}>
      {/* Recently accessed courses with pink icons */}
      <SectionBox title="Recently accessed courses" icon={<BookIcon />}>
        {loading ? (
          <LoadingSpinner text="Loading recent courses..." />
        ) : recentCourses.length === 0 ? (
          <div className="lh-empty">No recently accessed courses yet. Browse All Courses to get started.</div>
        ) : (
          <div className="lh-recent-grid">
            {recentCourses.map((c) => (
              <div key={c.id} className="lh-recent-card" onClick={() => navigate(`/courses/${c.id}`)}>
                <div className="lh-pink-course-icon"><BookIcon /></div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 'bold', color: '#333333', fontSize: 12, textTransform: 'uppercase', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {c.title}
                  </div>
                  <div style={{ fontSize: 11, color: '#666666' }}>{c.courseCode} &bull; {c.yearLabel || 'IV YEAR'}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionBox>

      {/* Main Course overview section — exact KL University LMS screenshot replica */}
      <SectionBox title="Course overview" icon={<AsteriskIcon />}>
        {error && <div className="lh-alert lh-alert-error">{error}</div>}

        <div className="lh-toolbar">
          <select className="lh-select-green" value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat === 'ALL' ? 'All' : cat}</option>
            ))}
          </select>

          <input
            type="text"
            className="lh-toolbar-search"
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select className="lh-select-green" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="title">Sort by course name</option>
            <option value="code">Sort by course code</option>
            <option value="latest">Sort by latest</option>
          </select>

          <select className="lh-select-green" value={viewMode} onChange={(e) => setViewMode(e.target.value)}>
            <option value="card">Card</option>
            <option value="list">List</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner text="Loading course overview..." />
        ) : filtered.length === 0 ? (
          <div className="lh-empty">
            No courses found. {user?.role === 'INSTRUCTOR' && (
              <button className="lh-btn-green" style={{ marginLeft: 8 }} onClick={() => navigate('/instructor/create-course')}>
                Create First Course
              </button>
            )}
          </div>
        ) : viewMode === 'card' ? (
          <div className="lh-course-grid">
            {filtered.map((c) => (
              <CourseCard
                key={c.id}
                course={c}
                viewMode="card"
                progress={progressMap[c.id]}
                onOpen={(course) => navigate(`/courses/${course.id}`)}
              />
            ))}
          </div>
        ) : (
          <div>
            {filtered.map((c) => (
              <CourseCard
                key={c.id}
                course={c}
                viewMode="list"
                progress={progressMap[c.id]}
                onOpen={(course) => navigate(`/courses/${course.id}`)}
              />
            ))}
          </div>
        )}
      </SectionBox>
    </Layout>
  );
}
