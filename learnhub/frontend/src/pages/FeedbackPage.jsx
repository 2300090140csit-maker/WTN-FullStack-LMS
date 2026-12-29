import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import { useAuth } from '../context/AuthContext';
import { courseAPI } from '../api/axiosClient';

export default function FeedbackPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [courses, setCourses] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [form, setForm] = useState({ courseId: params.get('courseId') || '', rating: 5, comment: '' });
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [cRes, fRes] = await Promise.allSettled([courseAPI.list(), courseAPI.getFeedback()]);
    if (cRes.status === 'fulfilled') {
      const list = cRes.value.data || [];
      setCourses(list);
      if (list.length && !form.courseId) setForm((f) => ({ ...f, courseId: list[0].id }));
    }
    if (fRes.status === 'fulfilled') setFeedbacks(fRes.value.data || []);
  };

  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    await courseAPI.addFeedback({
      courseId: Number(form.courseId),
      studentId: user.id,
      studentName: user.fullName,
      rating: Number(form.rating),
      comment: form.comment,
    });
    setMsg('Thank you! Your rating and feedback have been saved.');
    setForm({ ...form, comment: '' });
    load();
  };

  const map = Object.fromEntries(courses.map((c) => [c.id, c]));

  return (
    <Layout breadcrumbs={[{ label: 'Feedback & Ratings' }]}>
      <SectionBox title="Course Feedback & Ratings">
        {msg && <div className="lh-alert lh-alert-success">{msg}</div>}
        <form className="lh-form-card" style={{ marginBottom: 16 }} onSubmit={submit}>
          <div className="lh-form-row">
            <div className="lh-form-group"><label className="lh-form-label">Course</label>
              <select className="lh-select" value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                {courses.map((c) => <option key={c.id} value={c.id}>{c.courseCode} — {c.title}</option>)}
              </select>
            </div>
            <div className="lh-form-group"><label className="lh-form-label">Rating (1–5)</label>
              <select className="lh-select" value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })}>
                {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{'★'.repeat(r)} ({r}/5)</option>)}
              </select>
            </div>
          </div>
          <div className="lh-form-group"><label className="lh-form-label">Comment</label><textarea rows={3} className="lh-textarea" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} required /></div>
          <button type="submit" className="lh-btn-green">Submit Feedback</button>
        </form>

        <table className="lh-table">
          <thead><tr><th>Course</th><th>Student</th><th>Rating</th><th>Comment</th></tr></thead>
          <tbody>
            {feedbacks.map((f) => (
              <tr key={f.id}>
                <td>{map[f.courseId]?.courseCode || `#${f.courseId}`}</td>
                <td>{f.studentName}</td>
                <td style={{ color: '#F0A500', fontWeight: 'bold' }}>{'★'.repeat(f.rating)}</td>
                <td>{f.comment}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </SectionBox>
    </Layout>
  );
}
