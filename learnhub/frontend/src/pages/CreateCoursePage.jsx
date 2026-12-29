import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import { useAuth } from '../context/AuthContext';
import { courseAPI } from '../api/axiosClient';

export default function CreateCoursePage() {
  const { user, refreshSidebar } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    courseCode: '', title: '', subtitle: '', description: '', category: 'Computer Science',
    academicTerm: '2026-2027 EVEN SEMESTER', yearLabel: 'IV YEAR', passingScore: 60,
    bannerColor: '#374348', bannerPattern: 'squares',
  });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setSaving(true);
    try {
      const res = await courseAPI.create({
        ...form,
        passingScore: Number(form.passingScore),
        instructorId: user.id,
        instructorName: user.fullName,
        published: true,
      });
      refreshSidebar(user);
      navigate(`/courses/${res.data.id}`);
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Failed to create course.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout breadcrumbs={[{ label: 'Instructor', to: '/instructor' }, { label: 'Create Course' }]}>
      <SectionBox title="Create New Academic Course">
        {err && <div className="lh-alert lh-alert-error">{err}</div>}
        <form className="lh-form-card" onSubmit={handleSubmit}>
          <div className="lh-form-row">
            <div className="lh-form-group">
              <label className="lh-form-label">Course Code *</label>
              <input className="lh-input" placeholder="e.g. CS301" value={form.courseCode} onChange={set('courseCode')} required />
            </div>
            <div className="lh-form-group">
              <label className="lh-form-label">Course Title *</label>
              <input className="lh-input" placeholder="e.g. Java Programming & Spring Boot" value={form.title} onChange={set('title')} required />
            </div>
          </div>
          <div className="lh-form-group">
            <label className="lh-form-label">Description *</label>
            <textarea rows={4} className="lh-textarea" value={form.description} onChange={set('description')} required />
          </div>
          <div className="lh-form-row">
            <div className="lh-form-group">
              <label className="lh-form-label">Category</label>
              <input className="lh-input" value={form.category} onChange={set('category')} />
            </div>
            <div className="lh-form-group">
              <label className="lh-form-label">Academic Term</label>
              <input className="lh-input" value={form.academicTerm} onChange={set('academicTerm')} />
            </div>
          </div>
          <div className="lh-form-row">
            <div className="lh-form-group">
              <label className="lh-form-label">Year Label</label>
              <input className="lh-input" value={form.yearLabel} onChange={set('yearLabel')} />
            </div>
            <div className="lh-form-group">
              <label className="lh-form-label">Passing Score (%)</label>
              <input type="number" min="1" max="100" className="lh-input" value={form.passingScore} onChange={set('passingScore')} />
            </div>
          </div>
          <div className="lh-form-row">
            <div className="lh-form-group">
              <label className="lh-form-label">Card Accent Color</label>
              <select className="lh-select" value={form.bannerColor} onChange={set('bannerColor')}>
                <option value="#374348">Dark Charcoal (#374348)</option>
                <option value="#8BC34A">Academic Green (#8BC34A)</option>
                <option value="#A68A4A">Ochre Gold (#A68A4A)</option>
                <option value="#E75B9B">Rose Pink (#E75B9B)</option>
                <option value="#A90000">University Red (#A90000)</option>
                <option value="#6B6B6B">Slate Grey (#6B6B6B)</option>
              </select>
            </div>
            <div className="lh-form-group">
              <label className="lh-form-label">Card Pattern</label>
              <select className="lh-select" value={form.bannerPattern} onChange={set('bannerPattern')}>
                <option value="squares">Squares</option>
                <option value="triangles">Triangles</option>
                <option value="hexagons">Circles</option>
                <option value="diamonds">Diamonds</option>
              </select>
            </div>
          </div>
          <div className="lh-toolbar">
            <button type="submit" className="lh-btn-green" disabled={saving}>{saving ? 'Creating...' : 'Create Course'}</button>
            <button type="button" className="lh-btn-outline" onClick={() => navigate('/instructor')}>Cancel</button>
          </div>
        </form>
      </SectionBox>
    </Layout>
  );
}
