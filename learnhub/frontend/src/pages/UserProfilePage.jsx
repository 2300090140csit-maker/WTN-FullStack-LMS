import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import { useAuth } from '../context/AuthContext';
import { userAPI } from '../api/axiosClient';

export default function UserProfilePage() {
  const { user, updateLocalUser } = useAuth();
  const [form, setForm] = useState({ fullName: user?.fullName || '', department: user?.department || '', phone: '', bio: '' });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    userAPI.get(user.id).then((res) => {
      setForm({
        fullName: res.data.fullName || '',
        department: res.data.department || '',
        phone: res.data.phone || '',
        bio: res.data.bio || '',
      });
    }).catch(() => {});
  }, [user]);

  const save = async (e) => {
    e.preventDefault();
    const res = await userAPI.update(user.id, form);
    updateLocalUser({ fullName: res.data.fullName, department: res.data.department });
    setMsg('Profile updated successfully.');
  };

  return (
    <Layout breadcrumbs={[{ label: 'User Profile' }]}>
      <SectionBox title="User Profile Settings">
        {msg && <div className="lh-alert lh-alert-success">{msg}</div>}
        <form className="lh-form-card" onSubmit={save}>
          <div className="lh-form-row">
            <div className="lh-form-group"><label className="lh-form-label">Full Name</label><input className="lh-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required /></div>
            <div className="lh-form-group"><label className="lh-form-label">Email (read-only)</label><input className="lh-input" value={user?.email || ''} disabled /></div>
          </div>
          <div className="lh-form-row">
            <div className="lh-form-group"><label className="lh-form-label">Roll / Faculty ID</label><input className="lh-input" value={user?.studentId || ''} disabled /></div>
            <div className="lh-form-group"><label className="lh-form-label">Role</label><input className="lh-input" value={user?.role || ''} disabled /></div>
          </div>
          <div className="lh-form-row">
            <div className="lh-form-group"><label className="lh-form-label">Department</label><input className="lh-input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></div>
            <div className="lh-form-group"><label className="lh-form-label">Phone</label><input className="lh-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          </div>
          <div className="lh-form-group"><label className="lh-form-label">Bio</label><textarea rows={3} className="lh-textarea" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></div>
          <button type="submit" className="lh-btn-green">Save Profile</button>
        </form>
      </SectionBox>
    </Layout>
  );
}
