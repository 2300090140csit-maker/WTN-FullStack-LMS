import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import LoadingSpinner from '../components/LoadingSpinner';
import { VideoIcon, DocIcon, CheckIcon, AwardIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { courseAPI, enrollmentAPI, contentAPI, assessmentAPI, certificateAPI } from '../api/axiosClient';

export default function CourseDetailsPage() {
  const { id } = useParams();
  const { user, refreshSidebar } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [avgRating, setAvgRating] = useState(0);
  const [contents, setContents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [enrollment, setEnrollment] = useState(null);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [cRes, matRes, aRes, qRes, enRes, pRes] = await Promise.allSettled([
        courseAPI.get(id),
        contentAPI.list(id),
        assessmentAPI.listAssignments(id),
        assessmentAPI.listQuizzes(id),
        user ? enrollmentAPI.list({ studentId: user.id, courseId: id }) : Promise.resolve({ data: [] }),
        user ? enrollmentAPI.getProgress(user.id, id) : Promise.resolve({ data: [] }),
      ]);
      if (cRes.status === 'fulfilled') {
        setCourse(cRes.value.data?.course);
        setAvgRating(cRes.value.data?.averageRating || 0);
      }
      if (matRes.status === 'fulfilled') setContents(matRes.value.data || []);
      if (aRes.status === 'fulfilled') setAssignments(aRes.value.data || []);
      if (qRes.status === 'fulfilled') setQuizzes(qRes.value.data || []);
      if (enRes.status === 'fulfilled' && enRes.value.data?.length) setEnrollment(enRes.value.data[0]);
      if (pRes.status === 'fulfilled') {
        setCompletedIds(new Set((pRes.value.data || []).filter((p) => p.completed).map((p) => p.contentId)));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id, user]);

  const enroll = async () => {
    setErr(''); setMsg('');
    try {
      const res = await enrollmentAPI.enroll(user.id, Number(id));
      setEnrollment(res.data);
      setMsg('Successfully enrolled in this course!');
      refreshSidebar(user);
    } catch (e) { setErr(e.response?.data?.message || 'Enrollment failed.'); }
  };

  const markComplete = async (contentId) => {
    try {
      const res = await enrollmentAPI.completeLesson(user.id, Number(id), contentId);
      setCompletedIds((prev) => new Set([...prev, contentId]));
      setEnrollment((prev) => (prev ? { ...prev, progressPercent: res.data.progressPercent } : prev));
      setMsg(`Lesson completed! Course progress: ${res.data.progressPercent}%`);
    } catch (e) { setErr('Failed to mark lesson complete.'); }
  };

  const generateCertificate = async () => {
    setErr(''); setMsg('');
    try {
      const res = await certificateAPI.generate(user.id, Number(id));
      setMsg(`Certificate ready (${res.data.certificateCode})!`);
      navigate('/certificates');
    } catch (e) {
      setErr(e.response?.data?.message || 'Course completion criteria not met yet.');
    }
  };

  if (loading) return <Layout breadcrumbs={[{ label: 'Course' }]}><LoadingSpinner /></Layout>;
  if (!course) return <Layout breadcrumbs={[{ label: 'Course' }]}><div className="lh-empty">Course not found.</div></Layout>;

  return (
    <Layout breadcrumbs={[{ label: 'All Courses', to: '/courses' }, { label: course.courseCode }]}>
      <SectionBox title={`${course.courseCode} — ${course.title}`}>
        {msg && <div className="lh-alert lh-alert-success">{msg}</div>}
        {err && <div className="lh-alert lh-alert-error">{err}</div>}

        <div className="lh-form-card" style={{ marginBottom: 16 }}>
          <p style={{ marginBottom: 10 }}>{course.description || 'Comprehensive academic course module.'}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 12, marginBottom: 12 }}>
            <span><strong>Instructor:</strong> {course.instructorName}</span>
            <span><strong>Category:</strong> {course.category}</span>
            <span><strong>Term:</strong> {course.academicTerm}</span>
            <span><strong>Passing Score:</strong> {course.passingScore}%</span>
            <span><strong>Rating:</strong> {avgRating > 0 ? `${avgRating} / 5` : 'No ratings yet'}</span>
          </div>

          {enrollment && (
            <div style={{ marginBottom: 12, maxWidth: 420 }}>
              <div style={{ fontSize: 12, fontWeight: 'bold', marginBottom: 4 }}>
                Your Progress: {enrollment.progressPercent}% ({enrollment.status})
              </div>
              <div className="lh-progress-bar"><div className="lh-progress-fill" style={{ width: `${enrollment.progressPercent}%` }} /></div>
            </div>
          )}

          <div className="lh-toolbar" style={{ marginBottom: 0 }}>
            {user?.role === 'STUDENT' && !enrollment && (
              <button className="lh-btn-green" onClick={enroll}>Enroll Now</button>
            )}
            <Link to={`/courses/${id}/materials`} className="lh-btn-dark">Learning Materials</Link>
            <Link to={`/courses/${id}/videos`} className="lh-btn-outline">Video Learning</Link>
            <Link to="/assignments" className="lh-btn-outline">Assignments ({assignments.length})</Link>
            <Link to="/quizzes" className="lh-btn-outline">Quizzes ({quizzes.length})</Link>
            <Link to={`/feedback?courseId=${id}`} className="lh-btn-outline">Rate &amp; Review</Link>
            {user?.role === 'STUDENT' && enrollment && (
              <button className="lh-btn-red" onClick={generateCertificate}><AwardIcon /> Generate Certificate</button>
            )}
          </div>
        </div>

        <h3 style={{ fontSize: 14, color: '#333333', marginBottom: 8 }}>Course Modules &amp; Materials ({contents.length})</h3>
        {contents.length === 0 ? (
          <div className="lh-empty">No learning materials uploaded yet.</div>
        ) : (
          <table className="lh-table">
            <thead><tr><th>Type</th><th>Title</th><th>Module</th><th>Duration</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {contents.map((m) => {
                const done = completedIds.has(m.id);
                return (
                  <tr key={m.id}>
                    <td>{m.contentType === 'VIDEO' ? <VideoIcon /> : <DocIcon />} {m.contentType}</td>
                    <td><strong>{m.title}</strong></td>
                    <td>{m.moduleName}</td>
                    <td>{m.durationMinutes} min</td>
                    <td><span className={`lh-badge ${done ? 'lh-badge-green' : 'lh-badge-amber'}`}>{done ? 'DONE' : 'PENDING'}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {m.fileUrl && <a className="lh-btn-outline" href={m.fileUrl} target="_blank" rel="noreferrer">Open</a>}
                        {user?.role === 'STUDENT' && !done && (
                          <button className="lh-btn-green" onClick={() => markComplete(m.id)}><CheckIcon /> Complete</button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </SectionBox>
    </Layout>
  );
}
