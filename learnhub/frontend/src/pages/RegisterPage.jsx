import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LearnHubLogo } from '../components/Icons';

export default function RegisterPage() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '', email: '', password: '', role: 'STUDENT',
    studentId: '', department: 'CSE', phone: '',
  });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    try {
      const user = await register(form);
      if (user.role === 'INSTRUCTOR') navigate('/instructor');
      else if (user.role === 'ADMIN') navigate('/admin');
      else navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please check all fields.');
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="lh-auth-page">
      <div className="lh-header" style={{ justifyContent: 'center' }}>
        <LearnHubLogo />
      </div>
      <div className="lh-navbar" style={{ justifyContent: 'center' }}>
        <span style={{ color: '#FFFFFF', lineHeight: '44px', fontSize: 13 }}>
          Student, Instructor &amp; Administrator Registration
        </span>
      </div>

      <div className="lh-auth-box" style={{ maxWidth: 540 }}>
        <div className="lh-section-header">
          <div className="lh-section-title-wrap">
            <div className="lh-section-icon">+</div>
            <h2 className="lh-section-title">New User Registration</h2>
          </div>
        </div>
        <div className="lh-auth-body">
          {error && <div className="lh-alert lh-alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="lh-form-row">
              <div className="lh-form-group">
                <label className="lh-form-label">Full Name *</label>
                <input className="lh-input" value={form.fullName} onChange={set('fullName')} required />
              </div>
              <div className="lh-form-group">
                <label className="lh-form-label">Role *</label>
                <select className="lh-select" value={form.role} onChange={set('role')}>
                  <option value="STUDENT">Student</option>
                  <option value="INSTRUCTOR">Instructor</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
            </div>
            <div className="lh-form-row">
              <div className="lh-form-group">
                <label className="lh-form-label">University Email *</label>
                <input type="email" className="lh-input" value={form.email} onChange={set('email')} required />
              </div>
              <div className="lh-form-group">
                <label className="lh-form-label">Password (min 6 chars) *</label>
                <input type="password" className="lh-input" value={form.password} onChange={set('password')} required />
              </div>
            </div>
            <div className="lh-form-row">
              <div className="lh-form-group">
                <label className="lh-form-label">Roll / Faculty ID (optional)</label>
                <input className="lh-input" placeholder="e.g. 2300030890" value={form.studentId} onChange={set('studentId')} />
              </div>
              <div className="lh-form-group">
                <label className="lh-form-label">Department</label>
                <input className="lh-input" value={form.department} onChange={set('department')} />
              </div>
            </div>
            <div className="lh-form-group">
              <label className="lh-form-label">Phone Number</label>
              <input className="lh-input" value={form.phone} onChange={set('phone')} />
            </div>
            <button type="submit" className="lh-btn-green" style={{ width: '100%', justifyContent: 'center', padding: 10 }} disabled={loading}>
              {loading ? 'Creating account...' : 'Register Account'}
            </button>
          </form>
          <div style={{ marginTop: 14, textAlign: 'center', fontSize: 12.5 }}>
            Already registered? <Link to="/login" style={{ color: '#A90000', fontWeight: 'bold' }}>Log in here</Link>
          </div>
        </div>
      </div>

      <footer className="lh-footer" style={{ marginTop: 'auto' }}>
        LearnHub LMS &bull; Account stored securely in MySQL
      </footer>
    </div>
  );
}
