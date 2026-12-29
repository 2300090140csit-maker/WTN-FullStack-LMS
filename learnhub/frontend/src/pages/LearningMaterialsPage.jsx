import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import LoadingSpinner from '../components/LoadingSpinner';
import { DocIcon, VideoIcon, CheckIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { contentAPI, enrollmentAPI } from '../api/axiosClient';

export default function LearningMaterialsPage() {
  const { id: courseId } = useParams();
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [form, setForm] = useState({ title: '', description: '', contentType: 'PDF', moduleName: 'Module 1', durationMinutes: 20, externalUrl: '' });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [mRes, pRes] = await Promise.allSettled([
        contentAPI.list(courseId),
        user ? enrollmentAPI.getProgress(user.id, courseId) : Promise.resolve({ data: [] }),
      ]);
      if (mRes.status === 'fulfilled') setItems(mRes.value.data || []);
      if (pRes.status === 'fulfilled') setCompletedIds(new Set((pRes.value.data || []).filter((p) => p.completed).map((p) => p.contentId)));
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [courseId, user]);

  const upload = async (e) => {
    e.preventDefault();
    setErr(''); setMsg('');
    try {
      const fd = new FormData();
      fd.append('courseId', courseId);
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('contentType', form.contentType);
      fd.append('moduleName', form.moduleName);
      fd.append('durationMinutes', form.durationMinutes);
      if (form.externalUrl) fd.append('externalUrl', form.externalUrl);
      if (file) fd.append('file', file);
      await contentAPI.upload(fd);
      setMsg('Material uploaded successfully!');
      setForm({ title: '', description: '', contentType: 'PDF', moduleName: 'Module 1', durationMinutes: 20, externalUrl: '' });
      setFile(null);
      load();
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Upload failed.');
    }
  };

  const complete = async (contentId) => {
    const res = await enrollmentAPI.completeLesson(user.id, Number(courseId), contentId);
    setCompletedIds((p) => new Set([...p, contentId]));
    setMsg(`Marked complete! Progress: ${res.data.progressPercent}%`);
  };

  const remove = async (id) => {
    await contentAPI.remove(id);
    setMsg('Material deleted.');
    load();
  };

  return (
    <Layout breadcrumbs={[{ label: `Course #${courseId}`, to: `/courses/${courseId}` }, { label: 'Learning Materials' }]}>
      <SectionBox title="Learning Materials & Document Uploads" right={<Link to={`/courses/${courseId}/videos`} className="lh-btn-dark">Video Learning</Link>}>
        {msg && <div className="lh-alert lh-alert-success">{msg}</div>}
        {err && <div className="lh-alert lh-alert-error">{err}</div>}

        {(user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN') && (
          <form className="lh-form-card" style={{ marginBottom: 16 }} onSubmit={upload}>
            <h3 style={{ fontSize: 13.5, marginBottom: 10 }}>Upload Video / PDF Material</h3>
            <div className="lh-form-row">
              <div className="lh-form-group"><label className="lh-form-label">Title *</label><input className="lh-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
              <div className="lh-form-group">
                <label className="lh-form-label">Type</label>
                <select className="lh-select" value={form.contentType} onChange={(e) => setForm({ ...form, contentType: e.target.value })}>
                  <option value="PDF">PDF Document</option>
                  <option value="VIDEO">Video Lecture</option>
                  <option value="DOCUMENT">Document / Slides</option>
                  <option value="LINK">External Link</option>
                </select>
              </div>
            </div>
            <div className="lh-form-row">
              <div className="lh-form-group"><label className="lh-form-label">Module Name</label><input className="lh-input" value={form.moduleName} onChange={(e) => setForm({ ...form, moduleName: e.target.value })} /></div>
              <div className="lh-form-group"><label className="lh-form-label">Duration (mins)</label><input type="number" className="lh-input" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} /></div>
            </div>
            <div className="lh-form-row">
              <div className="lh-form-group"><label className="lh-form-label">File (PDF, MP4, DOC, PPT)</label><input type="file" className="lh-input" onChange={(e) => setFile(e.target.files?.[0] || null)} /></div>
              <div className="lh-form-group"><label className="lh-form-label">Or External URL</label><input className="lh-input" placeholder="https://..." value={form.externalUrl} onChange={(e) => setForm({ ...form, externalUrl: e.target.value })} /></div>
            </div>
            <button type="submit" className="lh-btn-green">Upload Material</button>
          </form>
        )}

        {loading ? <LoadingSpinner /> : items.length === 0 ? (
          <div className="lh-empty">No materials uploaded for this course yet.</div>
        ) : (
          <table className="lh-table">
            <thead><tr><th>Type</th><th>Title</th><th>Module</th><th>File</th><th>Actions</th></tr></thead>
            <tbody>
              {items.map((m) => (
                <tr key={m.id}>
                  <td>{m.contentType === 'VIDEO' ? <VideoIcon /> : <DocIcon />} {m.contentType}</td>
                  <td><strong>{m.title}</strong><div style={{ fontSize: 11 }}>{m.description}</div></td>
                  <td>{m.moduleName}</td>
                  <td>{m.fileName || 'Link'}</td>
                  <td style={{ display: 'flex', gap: 6 }}>
                    {m.fileUrl && <a className="lh-btn-dark" href={m.fileUrl} target="_blank" rel="noreferrer">View</a>}
                    {user?.role === 'STUDENT' && !completedIds.has(m.id) && (
                      <button className="lh-btn-green" onClick={() => complete(m.id)}><CheckIcon /> Complete</button>
                    )}
                    {user?.role === 'STUDENT' && completedIds.has(m.id) && <span className="lh-badge lh-badge-green">DONE</span>}
                    {(user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN') && (
                      <button className="lh-btn-red" onClick={() => remove(m.id)}>Delete</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionBox>
    </Layout>
  );
}
