import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { assessmentAPI, courseAPI } from '../api/axiosClient';

export default function AssignmentsPage() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [form, setForm] = useState({ courseId: '', title: '', description: '', maxMarks: 100 });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [aRes, cRes, sRes] = await Promise.allSettled([
        assessmentAPI.listAssignments(),
        courseAPI.list(),
        assessmentAPI.listSubmissions(user?.role === 'STUDENT' ? { studentId: user.id } : {}),
      ]);
      if (aRes.status === 'fulfilled') setAssignments(aRes.value.data || []);
      if (cRes.status === 'fulfilled') {
        const list = cRes.value.data || [];
        setCourses(list);
        if (list.length && !form.courseId) setForm((f) => ({ ...f, courseId: list[0].id }));
      }
      if (sRes.status === 'fulfilled') setSubmissions(sRes.value.data || []);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [user]);

  const create = async (e) => {
    e.preventDefault();
    await assessmentAPI.createAssignment({ ...form, courseId: Number(form.courseId), maxMarks: Number(form.maxMarks), createdBy: user.id });
    setMsg('Assignment created!');
    setForm({ ...form, title: '', description: '' });
    load();
  };

  const grade = async (subId) => {
    const marks = window.prompt('Enter marks obtained:');
    if (marks === null) return;
    const feedback = window.prompt('Enter feedback:') || 'Evaluated.';
    await assessmentAPI.gradeSubmission(subId, { marksObtained: Number(marks), feedback });
    setMsg('Submission graded!');
    load();
  };

  const courseMap = Object.fromEntries(courses.map((c) => [c.id, c]));

  return (
    <Layout breadcrumbs={[{ label: 'Assignments' }]}>
      <SectionBox title="Assignments & Evaluations">
        {msg && <div className="lh-alert lh-alert-success">{msg}</div>}

        {(user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN') && (
          <form className="lh-form-card" style={{ marginBottom: 16 }} onSubmit={create}>
            <h3 style={{ fontSize: 13.5, marginBottom: 10 }}>Create New Assignment</h3>
            <div className="lh-form-row">
              <div className="lh-form-group">
                <label className="lh-form-label">Course</label>
                <select className="lh-select" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                  {courses.map((c) => <option key={c.id} value={c.id}>{c.courseCode} — {c.title}</option>)}
                </select>
              </div>
              <div className="lh-form-group"><label className="lh-form-label">Title *</label><input className="lh-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
            </div>
            <div className="lh-form-row">
              <div className="lh-form-group"><label className="lh-form-label">Instructions</label><input className="lh-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="lh-form-group"><label className="lh-form-label">Max Marks</label><input type="number" className="lh-input" value={form.maxMarks} onChange={(e) => setForm({ ...form, maxMarks: e.target.value })} /></div>
            </div>
            <button type="submit" className="lh-btn-green">Post Assignment</button>
          </form>
        )}

        {loading ? <LoadingSpinner /> : (
          <>
            <table className="lh-table" style={{ marginBottom: 18 }}>
              <thead><tr><th>Course</th><th>Assignment</th><th>Max Marks</th><th>Action</th></tr></thead>
              <tbody>
                {assignments.map((a) => (
                  <tr key={a.id}>
                    <td>{courseMap[a.courseId]?.courseCode || `#${a.courseId}`}</td>
                    <td><strong>{a.title}</strong><div style={{ fontSize: 11 }}>{a.description}</div></td>
                    <td>{a.maxMarks}</td>
                    <td>
                      <Link className="lh-btn-green" to={`/assignments/${a.id}/submit`}>
                        {user?.role === 'STUDENT' ? 'Submit' : 'View'}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h3 style={{ fontSize: 14, marginBottom: 8 }}>Submissions ({submissions.length})</h3>
            <table className="lh-table">
              <thead><tr><th>Assignment #</th><th>Student</th><th>Status</th><th>Marks</th><th>Feedback</th><th>Action</th></tr></thead>
              <tbody>
                {submissions.map((s) => (
                  <tr key={s.id}>
                    <td>#{s.assignmentId}</td>
                    <td>{s.studentName || `Student #${s.studentId}`}</td>
                    <td><span className={`lh-badge ${s.status === 'GRADED' ? 'lh-badge-green' : 'lh-badge-amber'}`}>{s.status}</span></td>
                    <td>{s.marksObtained ?? '—'}</td>
                    <td>{s.feedback || '—'}</td>
                    <td>
                      {(user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN') ? (
                        <button className="lh-btn-dark" onClick={() => grade(s.id)}>Evaluate</button>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </SectionBox>
    </Layout>
  );
}
