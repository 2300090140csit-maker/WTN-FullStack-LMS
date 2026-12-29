import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { assessmentAPI, courseAPI } from '../api/axiosClient';

export default function OnlineQuizPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [courses, setCourses] = useState([]);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [quizForm, setQuizForm] = useState({ courseId: '', title: '', timeLimitMinutes: 20, passingMarks: 60 });
  const [qForm, setQForm] = useState({ questionText: '', optionA: '', optionB: '', optionC: '', optionD: '', correctOption: 'A', marks: 10 });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [qRes, cRes] = await Promise.allSettled([assessmentAPI.listQuizzes(), courseAPI.list()]);
      if (qRes.status === 'fulfilled') setQuizzes(qRes.value.data || []);
      if (cRes.status === 'fulfilled') {
        const list = cRes.value.data || [];
        setCourses(list);
        if (list.length && !quizForm.courseId) setQuizForm((f) => ({ ...f, courseId: list[0].id }));
      }
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openQuiz = async (quiz) => {
    setActiveQuiz(quiz);
    setAnswers({});
    const res = await assessmentAPI.listQuestions(quiz.id);
    setQuestions(res.data || []);
  };

  const createQuiz = async (e) => {
    e.preventDefault();
    await assessmentAPI.createQuiz({ ...quizForm, courseId: Number(quizForm.courseId), timeLimitMinutes: Number(quizForm.timeLimitMinutes), passingMarks: Number(quizForm.passingMarks), createdBy: user.id });
    setMsg('Quiz created! Click "Open" to add questions.');
    setQuizForm({ ...quizForm, title: '' });
    load();
  };

  const addQuestion = async (e) => {
    e.preventDefault();
    await assessmentAPI.addQuestion({ ...qForm, quizId: activeQuiz.id, marks: Number(qForm.marks) });
    setMsg('Question added.');
    setQForm({ questionText: '', optionA: '', optionB: '', optionC: '', optionD: '', correctOption: 'A', marks: 10 });
    openQuiz(activeQuiz);
  };

  const submitAttempt = async () => {
    const res = await assessmentAPI.attemptQuiz(activeQuiz.id, { studentId: user.id, studentName: user.fullName, answers });
    setMsg(`Quiz submitted! Score: ${res.data.percentage}% (${res.data.passed ? 'PASSED' : 'NEEDS RETRY'})`);
    setActiveQuiz(null);
    setTimeout(() => navigate('/quiz-results'), 1000);
  };

  return (
    <Layout breadcrumbs={[{ label: 'Online Quizzes' }]}>
      <SectionBox title="Online Quizzes & Assessments">
        {msg && <div className="lh-alert lh-alert-success">{msg}</div>}

        {(user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN') && !activeQuiz && (
          <form className="lh-form-card" style={{ marginBottom: 16 }} onSubmit={createQuiz}>
            <h3 style={{ fontSize: 13.5, marginBottom: 10 }}>Create New Quiz</h3>
            <div className="lh-form-row">
              <div className="lh-form-group"><label className="lh-form-label">Course</label>
                <select className="lh-select" value={quizForm.courseId} onChange={(e) => setQuizForm({ ...quizForm, courseId: e.target.value })}>
                  {courses.map((c) => <option key={c.id} value={c.id}>{c.courseCode} — {c.title}</option>)}
                </select>
              </div>
              <div className="lh-form-group"><label className="lh-form-label">Quiz Title *</label><input className="lh-input" value={quizForm.title} onChange={(e) => setQuizForm({ ...quizForm, title: e.target.value })} required /></div>
            </div>
            <div className="lh-form-row">
              <div className="lh-form-group"><label className="lh-form-label">Time Limit (mins)</label><input type="number" className="lh-input" value={quizForm.timeLimitMinutes} onChange={(e) => setQuizForm({ ...quizForm, timeLimitMinutes: e.target.value })} /></div>
              <div className="lh-form-group"><label className="lh-form-label">Passing %</label><input type="number" className="lh-input" value={quizForm.passingMarks} onChange={(e) => setQuizForm({ ...quizForm, passingMarks: e.target.value })} /></div>
            </div>
            <button type="submit" className="lh-btn-green">Create Quiz</button>
          </form>
        )}

        {activeQuiz ? (
          <div className="lh-form-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
              <h3>{activeQuiz.title}</h3>
              <button className="lh-btn-outline" onClick={() => setActiveQuiz(null)}>Back to Quizzes</button>
            </div>

            {(user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN') && (
              <form onSubmit={addQuestion} style={{ background: '#F1F1F1', padding: 12, border: '1px solid #DCDCDC', marginBottom: 16 }}>
                <strong style={{ display: 'block', marginBottom: 8 }}>Add Question</strong>
                <input className="lh-input" style={{ marginBottom: 8 }} placeholder="Question text" value={qForm.questionText} onChange={(e) => setQForm({ ...qForm, questionText: e.target.value })} required />
                <div className="lh-form-row">
                  <input className="lh-input" placeholder="Option A" value={qForm.optionA} onChange={(e) => setQForm({ ...qForm, optionA: e.target.value })} required />
                  <input className="lh-input" placeholder="Option B" value={qForm.optionB} onChange={(e) => setQForm({ ...qForm, optionB: e.target.value })} required />
                  <input className="lh-input" placeholder="Option C" value={qForm.optionC} onChange={(e) => setQForm({ ...qForm, optionC: e.target.value })} required />
                  <input className="lh-input" placeholder="Option D" value={qForm.optionD} onChange={(e) => setQForm({ ...qForm, optionD: e.target.value })} required />
                </div>
                <div className="lh-toolbar" style={{ marginTop: 8, marginBottom: 0 }}>
                  <select className="lh-select" style={{ width: 120 }} value={qForm.correctOption} onChange={(e) => setQForm({ ...qForm, correctOption: e.target.value })}>
                    <option value="A">Correct: A</option><option value="B">Correct: B</option><option value="C">Correct: C</option><option value="D">Correct: D</option>
                  </select>
                  <input type="number" className="lh-input" style={{ width: 90 }} value={qForm.marks} onChange={(e) => setQForm({ ...qForm, marks: e.target.value })} />
                  <button type="submit" className="lh-btn-green">Add Question</button>
                </div>
              </form>
            )}

            {questions.length === 0 ? <div className="lh-empty">No questions added yet.</div> : questions.map((q, i) => (
              <div key={q.id} style={{ padding: 12, border: '1px solid #DCDCDC', marginBottom: 10 }}>
                <div style={{ fontWeight: 'bold', marginBottom: 6 }}>Q{i + 1}. {q.questionText} ({q.marks} marks)</div>
                {['A', 'B', 'C', 'D'].map((opt) => (
                  <label key={opt} style={{ display: 'block', marginBottom: 4, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      checked={answers[String(q.id)] === opt}
                      onChange={() => setAnswers({ ...answers, [String(q.id)]: opt })}
                    />{' '}
                    <strong>{opt})</strong> {q[`option${opt}`]}
                  </label>
                ))}
              </div>
            ))}
            {user?.role === 'STUDENT' && questions.length > 0 && (
              <button className="lh-btn-red" onClick={submitAttempt}>Submit Quiz Attempt</button>
            )}
          </div>
        ) : loading ? <LoadingSpinner /> : quizzes.length === 0 ? (
          <div className="lh-empty">No quizzes published yet.</div>
        ) : (
          <table className="lh-table">
            <thead><tr><th>Course #</th><th>Quiz Title</th><th>Time</th><th>Pass %</th><th>Total Marks</th><th>Action</th></tr></thead>
            <tbody>
              {quizzes.map((q) => (
                <tr key={q.id}>
                  <td>#{q.courseId}</td>
                  <td><strong>{q.title}</strong></td>
                  <td>{q.timeLimitMinutes} min</td>
                  <td>{q.passingMarks}%</td>
                  <td>{q.totalMarks}</td>
                  <td><button className="lh-btn-green" onClick={() => openQuiz(q)}>{user?.role === 'STUDENT' ? 'Attempt Quiz' : 'Open / Edit'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionBox>
    </Layout>
  );
}
