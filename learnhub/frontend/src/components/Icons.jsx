import React from 'react';

export function LearnHubLogo({ compact = false }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <svg width={compact ? 38 : 48} height={compact ? 38 : 48} viewBox="0 0 64 64" aria-label="LearnHub Crest">
        <circle cx="32" cy="32" r="28" fill="none" stroke="#374348" strokeWidth="4" strokeDasharray="6 3" />
        <circle cx="32" cy="32" r="21" fill="#FFFFFF" stroke="#A90000" strokeWidth="3" />
        <path d="M22 23 L32 18 L42 23 L32 28 Z" fill="#A90000" />
        <path d="M26 27 V38 C26 41 38 41 38 38 V27 L32 30 Z" fill="#374348" />
        <circle cx="32" cy="44" r="2.5" fill="#F0A500" />
      </svg>
      <div style={{ lineHeight: 1 }}>
        <div style={{ fontSize: compact ? 22 : 30, fontWeight: 'bold', color: '#A90000', letterSpacing: 0.5 }}>
          Learn<span style={{ color: '#374348' }}>Hub</span>
        </div>
        <div style={{ fontSize: 9, fontWeight: 'bold', color: '#374348', letterSpacing: 1.8, marginTop: 2 }}>
          UNIVERSITY LMS PORTAL
        </div>
      </div>
    </div>
  );
}

export const BellIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 0 0-5.5-6.84V3a1.5 1.5 0 0 0-3 0v1.16A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2z" />
  </svg>
);

export const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
    <circle cx="11" cy="11" r="7" />
    <line x1="20" y1="20" x2="16.2" y2="16.2" />
  </svg>
);

export const AsteriskIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
    <line x1="12" y1="4" x2="12" y2="20" />
    <line x1="5" y1="8" x2="19" y2="16" />
    <line x1="19" y1="8" x2="5" y2="16" />
  </svg>
);

export const SitemapIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <rect x="9" y="3" width="6" height="5" />
    <rect x="2" y="16" width="6" height="5" />
    <rect x="9" y="16" width="6" height="5" />
    <rect x="16" y="16" width="6" height="5" />
    <path d="M12 8v4M5 12h14M5 12v4M12 12v4M19 12v4" stroke="currentColor" strokeWidth="2" />
  </svg>
);

export const HomeIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 3l9 8h-3v10h-5v-6h-2v6H6V11H3l9-8z" />
  </svg>
);

export const BookIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M4 4h11a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4V4zm2 2v10h10V7a1 1 0 0 0-1-1H6z" />
  </svg>
);

export const VideoIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M4 6h12v12H4V6zm13 4l5-3v10l-5-3v-4z" />
  </svg>
);

export const DocIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M6 2h9l5 5v15H6V2zm8 2v4h4l-4-4z" />
  </svg>
);

export const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export const AwardIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <circle cx="12" cy="9" r="6" />
    <path d="M9 14l-2 8 5-3 5 3-2-8" />
  </svg>
);
