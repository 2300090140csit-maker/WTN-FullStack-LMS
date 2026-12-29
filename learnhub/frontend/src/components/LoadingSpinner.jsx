import React from 'react';

export default function LoadingSpinner({ text = 'Loading data...' }) {
  return (
    <div className="lh-spinner-wrap">
      <div className="lh-spinner" />
      <div>{text}</div>
    </div>
  );
}
