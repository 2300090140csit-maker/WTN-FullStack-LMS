import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { assessmentAPI } from '../api/axiosClient';

export default function QuizResultsPage() {
  const { user } = useAuth();
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await assessmentAPI.listAttempts(user?.role === 'STUDENT' ? { studentId: user.id } : {});
        setAttempts(res.data || []);
      } finally { setLoading(false); }
    };
    load();
  }, [user]);

  return (
    <Layout breadcrumbs={[{ label: 'Quiz Results' }]}>
      <SectionBox title="Quiz Attempt Results">
        {loading ? <LoadingSpinner /> : attempts.length === 0 ? (
          <div className="lh-empty">No quiz attempts recorded yet.</div>
        ) : (
          <table className="lh-table">
            <thead><tr><th>Quiz #</th><th>Student</th><th>Score</th><th>Percentage</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {attempts.map((a) => (
                <tr key={a.id}>
                  <td>#{a.quizId}</td>
                  <td>{a.studentName}</td>
                  <td>{a.score} / {a.totalMarks}</td>
                  <td><strong>{a.percentage}%</strong></td>
                  <td><span className={`lh-badge ${a.passed ? 'lh-badge-green' : 'lh-badge-red'}`}>{a.passed ? 'PASSED' : 'FAILED'}</span></td>
                  <td>{a.attemptedAt ? new Date(a.attemptedAt).toLocaleString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionBox>
    </Layout>
  );
}
