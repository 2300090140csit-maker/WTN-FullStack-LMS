import React from 'react';
import { AsteriskIcon } from './Icons';

export default function SectionBox({ title, icon = <AsteriskIcon />, right = null, children }) {
  return (
    <section className="lh-section">
      <div className="lh-section-header">
        <div className="lh-section-title-wrap">
          <div className="lh-section-icon">{icon}</div>
          <h2 className="lh-section-title">{title}</h2>
        </div>
        {right && <div style={{ paddingRight: 10 }}>{right}</div>}
      </div>
      <div className="lh-section-body">{children}</div>
    </section>
  );
}
