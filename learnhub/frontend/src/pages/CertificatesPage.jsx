import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import LoadingSpinner from '../components/LoadingSpinner';
import { AwardIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { certificateAPI, courseAPI } from '../api/axiosClient';

export default function CertificatesPage() {
  const { user } = useAuth();
  const [certs, setCerts] = useState([]);
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [cRes, crRes] = await Promise.allSettled([
        certificateAPI.list(user?.role === 'STUDENT' ? user.id : undefined),
        courseAPI.list(),
      ]);
      if (cRes.status === 'fulfilled') setCerts(cRes.value.data || []);
      if (crRes.status === 'fulfilled') {
        const list = crRes.value.data || [];
        setCourses(list);
        if (list.length && !courseId) setCourseId(list[0].id);
      }
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [user]);

  const generate = async () => {
    setErr(''); setMsg('');
    try {
      const res = await certificateAPI.generate(user.id, Number(courseId));
      setMsg(`Certificate generated: ${res.data.certificateCode}`);
      load();
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Completion criteria not yet met.');
    }
  };

  return (
    <Layout breadcrumbs={[{ label: 'Certificates' }]}>
      <SectionBox title="Certificates of Completion" icon={<AwardIcon />}>
        {msg && <div className="lh-alert lh-alert-success">{msg}</div>}
        {err && <div className="lh-alert lh-alert-error">{err}</div>}

        {user?.role === 'STUDENT' && courses.length > 0 && (
          <div className="lh-toolbar">
            <select className="lh-select" style={{ maxWidth: 320 }} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.courseCode} — {c.title}</option>)}
            </select>
            <button className="lh-btn-red" onClick={generate}><AwardIcon /> Verify &amp; Generate Certificate</button>
          </div>
        )}

        {loading ? <LoadingSpinner /> : certs.length === 0 ? (
          <div className="lh-empty">Complete all required lessons and pass quizzes to unlock downloadable PDF certificates.</div>
        ) : (
          <table className="lh-table">
            <thead><tr><th>Certificate Code</th><th>Student</th><th>Course</th><th>Score</th><th>Issued</th><th>PDF</th></tr></thead>
            <tbody>
              {certs.map((c) => (
                <tr key={c.id}>
                  <td><code><strong>{c.certificateCode}</strong></code></td>
                  <td>{c.studentName}</td>
                  <td>{c.courseTitle} ({c.courseCode})</td>
                  <td>{c.finalScore}%</td>
                  <td>{c.issuedAt ? new Date(c.issuedAt).toLocaleDateString() : '—'}</td>
                  <td><a className="lh-btn-green" href={certificateAPI.downloadUrl(c.id)} target="_blank" rel="noreferrer">Download PDF</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionBox>
    </Layout>
  );
}
