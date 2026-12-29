import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import SectionBox from '../components/SectionBox';
import LoadingSpinner from '../components/LoadingSpinner';
import { VideoIcon, CheckIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { contentAPI, enrollmentAPI } from '../api/axiosClient';

export default function VideoLearningPage() {
  const { id: courseId } = useParams();
  const { user } = useAuth();
  const [videos, setVideos] = useState([]);
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await contentAPI.list(courseId);
        const list = (res.data || []).filter((c) => c.contentType === 'VIDEO');
        setVideos(list);
        if (list.length) setActive(list[0]);
      } finally { setLoading(false); }
    };
    load();
  }, [courseId]);

  const markWatched = async () => {
    if (!active || !user) return;
    const res = await enrollmentAPI.completeLesson(user.id, Number(courseId), active.id);
    setMsg(`Video lesson marked complete! Course progress: ${res.data.progressPercent}%`);
  };

  return (
    <Layout breadcrumbs={[{ label: `Course #${courseId}`, to: `/courses/${courseId}` }, { label: 'Video Learning' }]}>
      <SectionBox title="Video Learning Player" icon={<VideoIcon />}>
        {msg && <div className="lh-alert lh-alert-success">{msg}</div>}
        {loading ? <LoadingSpinner /> : videos.length === 0 ? (
          <div className="lh-empty">No video lectures uploaded for this course yet.</div>
        ) : (
          <div>
            <div style={{ background: '#1F2629', border: '1px solid #374348', marginBottom: 12 }}>
              {active?.fileUrl ? (
                <video key={active.id} src={active.fileUrl} controls style={{ width: '100%', maxHeight: 420, display: 'block' }} />
              ) : (
                <div style={{ color: '#FFFFFF', padding: 60, textAlign: 'center' }}>No playable stream URL attached.</div>
              )}
            </div>
            {active && (
              <div className="lh-form-card" style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h3 style={{ color: '#222222', fontSize: 15 }}>{active.title}</h3>
                  <div style={{ fontSize: 12 }}>{active.moduleName} &bull; {active.durationMinutes} min</div>
                </div>
                {user?.role === 'STUDENT' && (
                  <button className="lh-btn-green" onClick={markWatched}><CheckIcon /> Mark Lesson Complete</button>
                )}
              </div>
            )}
            <table className="lh-table">
              <thead><tr><th>#</th><th>Lecture Title</th><th>Module</th><th>Duration</th><th>Play</th></tr></thead>
              <tbody>
                {videos.map((v, idx) => (
                  <tr key={v.id} style={{ background: active?.id === v.id ? '#FFF4D6' : undefined }}>
                    <td>{idx + 1}</td>
                    <td><strong>{v.title}</strong></td>
                    <td>{v.moduleName}</td>
                    <td>{v.durationMinutes} min</td>
                    <td><button className="lh-btn-dark" onClick={() => setActive(v)}>Watch</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionBox>
    </Layout>
  );
}
