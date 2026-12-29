import React from 'react';
import { BookIcon } from './Icons';

const SAFE_COLORS = ['#374348', '#8BC34A', '#A68A4A', '#E75B9B', '#6B6B6B', '#7A6A4F', '#A90000', '#5A6650'];

function PatternSvg({ color, pattern, seed }) {
  const base = SAFE_COLORS.includes(color) ? color : SAFE_COLORS[seed % SAFE_COLORS.length];
  if (pattern === 'triangles') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 240 120" preserveAspectRatio="none">
        <rect width="240" height="120" fill={base} />
        <polygon points="0,0 60,0 30,60" fill="#FFFFFF" fillOpacity="0.12" />
        <polygon points="60,0 120,0 90,60" fill="#000000" fillOpacity="0.1" />
        <polygon points="120,0 180,0 150,60" fill="#FFFFFF" fillOpacity="0.14" />
        <polygon points="180,0 240,0 210,60" fill="#000000" fillOpacity="0.08" />
        <polygon points="30,60 90,60 60,120" fill="#FFFFFF" fillOpacity="0.1" />
        <polygon points="90,60 150,60 120,120" fill="#000000" fillOpacity="0.12" />
        <polygon points="150,60 210,60 180,120" fill="#FFFFFF" fillOpacity="0.15" />
      </svg>
    );
  }
  if (pattern === 'hexagons' || pattern === 'circles') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 240 120" preserveAspectRatio="none">
        <rect width="240" height="120" fill={base} />
        <circle cx="40" cy="35" r="24" fill="#FFFFFF" fillOpacity="0.12" />
        <circle cx="98" cy="35" r="24" fill="#000000" fillOpacity="0.09" />
        <circle cx="156" cy="35" r="24" fill="#FFFFFF" fillOpacity="0.14" />
        <circle cx="214" cy="35" r="24" fill="#000000" fillOpacity="0.08" />
        <circle cx="69" cy="86" r="24" fill="#FFFFFF" fillOpacity="0.1" />
        <circle cx="127" cy="86" r="24" fill="#000000" fillOpacity="0.12" />
        <circle cx="185" cy="86" r="24" fill="#FFFFFF" fillOpacity="0.13" />
      </svg>
    );
  }
  if (pattern === 'diamonds') {
    return (
      <svg width="100%" height="100%" viewBox="0 0 240 120" preserveAspectRatio="none">
        <rect width="240" height="120" fill={base} />
        <rect x="20" y="10" width="52" height="52" fill="#FFFFFF" fillOpacity="0.12" transform="rotate(45 46 36)" />
        <rect x="94" y="10" width="52" height="52" fill="#000000" fillOpacity="0.1" transform="rotate(45 120 36)" />
        <rect x="168" y="10" width="52" height="52" fill="#FFFFFF" fillOpacity="0.14" transform="rotate(45 194 36)" />
        <rect x="57" y="62" width="52" height="52" fill="#FFFFFF" fillOpacity="0.1" transform="rotate(45 83 88)" />
        <rect x="131" y="62" width="52" height="52" fill="#000000" fillOpacity="0.11" transform="rotate(45 157 88)" />
      </svg>
    );
  }
  return (
    <svg width="100%" height="100%" viewBox="0 0 240 120" preserveAspectRatio="none">
      <rect width="240" height="120" fill={base} />
      <rect x="12" y="12" width="42" height="42" fill="none" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="6" />
      <rect x="74" y="12" width="42" height="42" fill="#FFFFFF" fillOpacity="0.1" />
      <rect x="136" y="12" width="42" height="42" fill="none" stroke="#000000" strokeOpacity="0.14" strokeWidth="6" />
      <rect x="196" y="12" width="32" height="42" fill="#FFFFFF" fillOpacity="0.12" />
      <rect x="12" y="68" width="42" height="42" fill="#000000" fillOpacity="0.1" />
      <rect x="74" y="68" width="42" height="42" fill="none" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="6" />
      <rect x="136" y="68" width="42" height="42" fill="#FFFFFF" fillOpacity="0.13" />
      <rect x="196" y="68" width="32" height="42" fill="none" stroke="#000000" strokeOpacity="0.14" strokeWidth="6" />
    </svg>
  );
}

export default function CourseCard({ course, viewMode = 'card', onOpen, progress, actionLabel, onAction }) {
  if (viewMode === 'list') {
    return (
      <div className="lh-course-list-row" onClick={() => onOpen(course)}>
        <div className="lh-pink-course-icon"><BookIcon /></div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 'bold', color: '#333333', textTransform: 'uppercase' }}>{course.title}</div>
          <div style={{ fontSize: 11.5, color: '#666666' }}>
            {course.courseCode} &nbsp;|&nbsp; {course.yearLabel || 'IV YEAR'} &nbsp;|&nbsp; {course.instructorName || 'Faculty'}
          </div>
          {progress !== undefined && (
            <div style={{ marginTop: 6, maxWidth: 260 }}>
              <div className="lh-progress-bar"><div className="lh-progress-fill" style={{ width: `${progress}%` }} /></div>
            </div>
          )}
        </div>
        {actionLabel && (
          <button className="lh-btn-green" onClick={(e) => { e.stopPropagation(); onAction ? onAction(course) : onOpen(course); }}>
            {actionLabel}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="lh-course-card" onClick={() => onOpen(course)}>
      <div className="lh-course-banner">
        <PatternSvg color={course.bannerColor} pattern={course.bannerPattern} seed={course.id || 0} />
        <button
          type="button"
          className="lh-course-dots-btn"
          title="Open course"
          onClick={(e) => { e.stopPropagation(); onOpen(course); }}
        >
          ...
        </button>
      </div>
      <div className="lh-course-card-body">
        <div className="lh-course-title">{course.title}</div>
        {progress !== undefined && (
          <div style={{ marginBottom: 8 }}>
            <div className="lh-progress-bar"><div className="lh-progress-fill" style={{ width: `${progress}%` }} /></div>
          </div>
        )}
        <div className="lh-course-meta">
          <span>{course.yearLabel || 'IV YEAR'}</span>
          {actionLabel ? (
            <button
              type="button"
              className="lh-btn-green"
              style={{ padding: '3px 8px', fontSize: 11 }}
              onClick={(e) => { e.stopPropagation(); onAction ? onAction(course) : onOpen(course); }}
            >
              {actionLabel}
            </button>
          ) : (
            <span>{course.courseCode}</span>
          )}
        </div>
      </div>
    </div>
  );
}
