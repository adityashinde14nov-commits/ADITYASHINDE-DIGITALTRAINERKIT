import React from 'react';

interface SignalLabelProps {
  label: string;
  className?: string;
}

/**
 * Renders TTL signal labels cleanly, using an overbar for active-LOW prefixes
 * (e.g. '/1G' -> overbar on '1G', '/E1' -> overbar on 'E1', 'D//U' -> 'D/' + overbar 'U').
 */
export const SignalLabel: React.FC<SignalLabelProps> = ({ label, className = '' }) => {
  if (label === 'D//U') {
    return (
      <span className={`font-mono ${className}`} title="D / U (LOW=Up, HIGH=Down)">
        D/<span className="signal-overbar">U</span>
      </span>
    );
  }
  if (label === '/U/D') {
    return (
      <span className={`font-mono ${className}`} title="Up (LOW) / Down (HIGH)">
        <span className="signal-overbar">U</span>/D
      </span>
    );
  }
  if (label === '/A/B') {
    return (
      <span className={`font-mono ${className}`} title="Select A (LOW) / B (HIGH)">
        <span className="signal-overbar">A</span>/B
      </span>
    );
  }
  if (label.startsWith('/') && label.length > 1) {
    const rest = label.slice(1);
    return (
      <span className={`font-mono ${className}`} title={`${label} (Active LOW)`}>
        <span className="signal-overbar">{rest}</span>
      </span>
    );
  }
  return <span className={`font-mono ${className}`}>{label}</span>;
};
