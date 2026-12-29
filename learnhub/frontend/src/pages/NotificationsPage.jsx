import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import LoadingSpinner from '../components/LoadingSpinner';
import { BellIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { notificationAPI } from '../api/axiosClient';

export default function NotificationsPage() {
  const { user, refreshSidebar } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await notificationAPI.list(user.id);
      setItems(res.data || []);
      refreshSidebar(user);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [user]);

  const markRead = async (id) => { await notificationAPI.markRead(id); load(); };
  const markAll = async () => { await notificationAPI.markAllRead(user.id); load(); };

  return (
    <Layout breadcrumbs={[{ label: 'Notifications' }]}>
      <SectionBox title="Notifications & Site Announcements" icon={<BellIcon />} right={<button className="lh-btn-green" onClick={markAll}>Mark All Read</button>}>
        {loading ? <LoadingSpinner /> : items.length === 0 ? (
          <div className="lh-empty">No notifications yet. Events from enrollments, assignments, quizzes, and certificates appear here via Kafka.</div>
        ) : (
          <table className="lh-table">
            <thead><tr><th>Type</th><th>Title</th><th>Message</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {items.map((n) => (
                <tr key={n.id} style={{ background: !n.isRead ? '#FFF4D6' : undefined }}>
                  <td><span className="lh-badge lh-badge-dark">{n.type}</span></td>
                  <td><strong>{n.title}</strong></td>
                  <td>{n.message}</td>
                  <td><span className={`lh-badge ${n.isRead ? 'lh-badge-green' : 'lh-badge-red'}`}>{n.isRead ? 'READ' : 'NEW'}</span></td>
                  <td>{!n.isRead && <button className="lh-btn-outline" onClick={() => markRead(n.id)}>Mark Read</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionBox>
    </Layout>
  );
}
