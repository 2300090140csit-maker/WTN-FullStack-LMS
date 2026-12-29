import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LearnHubLogo } from '../components/Icons';

export default function LoginPage() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    try {
      const user = await login(email.trim(), password);
      if (user.role === 'ADMIN') navigate('/admin');
      else if (user.role === 'INSTRUCTOR') navigate('/instructor');
      else navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Verify your credentials and backend API status.');
    }
  };

  return (
    <div className="lh-auth-page">
      <div className="lh-header" style={{ justifyContent: 'center' }}>
        <LearnHubLogo />
      </div>
      <div className="lh-navbar" style={{ justifyContent: 'center' }}>
        <span style={{ color: '#FFFFFF', lineHeight: '44px', fontSize: 13 }}>
          Welcome to LearnHub University Learning Management System
        </span>
      </div>

      <div className="lh-auth-box">
        <div className="lh-section-header">
          <div className="lh-section-title-wrap">
            <div className="lh-section-icon">▶</div>
            <h2 className="lh-section-title">Portal Sign In</h2>
          </div>
        </div>
        <div className="lh-auth-body">
          {error && <div className="lh-alert lh-alert-error">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="lh-form-group">
              <label className="lh-form-label">University Email</label>
              <input
                type="email"
                className="lh-input"
                placeholder="student@learnhub.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="lh-form-group">
              <label className="lh-form-label">Password</label>
              <input
                type="password"
                className="lh-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="lh-btn-red" style={{ width: '100%', justifyContent: 'center', padding: 10 }} disabled={loading}>
              {loading ? 'Signing in...' : 'Log in'}
            </button>
          </form>

          <div style={{ marginTop: 14, textAlign: 'center', fontSize: 12.5 }}>
            New to LearnHub? <Link to="/register" style={{ color: '#A90000', fontWeight: 'bold' }}>Create an account</Link>
          </div>

          <div style={{ marginTop: 16, padding: 10, background: '#F1F1F1', border: '1px solid #DCDCDC', fontSize: 11.5 }}>
            <strong>Seeded Demo Accounts (MySQL DataSeeder):</strong><br />
            Admin: <code>admin@learnhub.edu</code> / <code>admin123</code><br />
            Instructor: <code>instructor@learnhub.edu</code> / <code>instructor123</code><br />
            Student: <code>student@learnhub.edu</code> / <code>student123</code>
          </div>
        </div>
      </div>

      <footer className="lh-footer" style={{ marginTop: 'auto' }}>
        LearnHub LMS &bull; Secure JWT &amp; BCrypt Authentication
      </footer>
    </div>
  );
}
