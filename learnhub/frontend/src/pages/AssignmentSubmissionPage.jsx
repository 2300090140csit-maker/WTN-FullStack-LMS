import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import { useAuth } from '../context/AuthContext';
import { assessmentAPI } from '../api/axiosClient';

export default function AssignmentSubmissionPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setMsg('');
    try {
      await assessmentAPI.submitAssignment({
        assignmentId: Number(id),
        studentId: user.id,
        studentName: user.fullName,
        submissionText: text,
        fileName: fileName || 'submission.txt',
      });
      setMsg('Assignment submitted successfully!');
      setTimeout(() => navigate('/assignments'), 900);
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Submission failed.');
    }
  };

  return (
    <Layout breadcrumbs={[{ label: 'Assignments', to: '/assignments' }, { label: `Submit #${id}` }]}>
      <SectionBox title={`Assignment Submission (#${id})`}>
        {msg && <div className="lh-alert lh-alert-success">{msg}</div>}
        {err && <div className="lh-alert lh-alert-error">{err}</div>}
        <form className="lh-form-card" onSubmit={submit}>
          <div className="lh-form-group">
            <label className="lh-form-label">Answer / Solution Notes *</label>
            <textarea rows={7} className="lh-textarea" value={text} onChange={(e) => setText(e.target.value)} required placeholder="Write your assignment answer, code explanation, or repository URL..." />
          </div>
          <div className="lh-form-group">
            <label className="lh-form-label">Reference File Name (optional)</label>
            <input className="lh-input" placeholder="e.g. Lab1_Solution.pdf" value={fileName} onChange={(e) => setFileName(e.target.value)} />
          </div>
          <div className="lh-toolbar">
            <button type="submit" className="lh-btn-green">Submit Assignment</button>
            <button type="button" className="lh-btn-outline" onClick={() => navigate('/assignments')}>Back</button>
          </div>
        </form>
      </SectionBox>
    </Layout>
  );
}
