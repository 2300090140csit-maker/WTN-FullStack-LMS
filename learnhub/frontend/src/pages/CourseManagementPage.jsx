import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { courseAPI } from '../api/axiosClient';

export default function CourseManagementPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await courseAPI.list(user?.role === 'INSTRUCTOR' ? { instructorId: user.id } : {});
      setCourses(res.data || []);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [user]);

  const remove = async (id) => {
    if (!window.confirm('Delete this course?')) return;
    await courseAPI.remove(id);
    setMsg('Course removed.');
    load();
  };

  return (
    <Layout breadcrumbs={[{ label: 'Course Management' }]}>
      <SectionBox title="Course Management" right={<Link to="/instructor/create-course" className="lh-btn-green">+ New Course</Link>}>
        {msg && <div className="lh-alert lh-alert-success">{msg}</div>}
        {loading ? <LoadingSpinner /> : (
          <div className="lh-table-wrap">
            <table className="lh-table">
              <thead><tr><th>Code</th><th>Title</th><th>Category</th><th>Term</th><th>Actions</th></tr></thead>
              <tbody>
                {courses.map((c) => (
                  <tr key={c.id}>
                    <td>{c.courseCode}</td>
                    <td><strong>{c.title}</strong></td>
                    <td>{c.category}</td>
                    <td>{c.academicTerm}</td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <Link className="lh-btn-dark" to={`/courses/${c.id}/materials`}>Materials</Link>
                      <Link className="lh-btn-outline" to={`/courses/${c.id}`}>Open</Link>
                      <button className="lh-btn-red" onClick={() => remove(c.id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionBox>
    </Layout>
  );
}
