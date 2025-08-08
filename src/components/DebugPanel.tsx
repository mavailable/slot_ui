import React from 'react';
import type { Context } from '../state/fsm';

interface DebugPanelProps {
  context: Context;
  timeLeft: number;
  fps: number;
}

/**
 * Diagnostic overlay that exposes the internal state of the machine.
 * Toggle its visibility with the D key.  It displays the current
 * state, credit, active locks, remaining time, last combination,
 * whether the last spin was a win, the amount won, the estimated
 * frames per second and the recent event log.
 */
const DebugPanel: React.FC<DebugPanelProps> = ({ context, timeLeft, fps }) => {
  const locks = context.locks
    .map((locked, i) => (locked ? `Reel ${i + 1}` : ''))
    .filter(Boolean)
    .join(', ');
  return (
    <div className="debug-panel">
      <h2>Debug</h2>
      <div>State: {context.state}</div>
      <div>Credit: {context.credit}</div>
      <div>Locks: {locks || 'none'}</div>
      <div>Timer: {Math.ceil(timeLeft / 1000)}s</div>
      <div>Last combination: {context.lastCombination.join(' ')}</div>
      <div>Last result: {context.lastWin ? 'win' : 'lose'} {context.lastWin ? `(+${context.lastWinAmount})` : ''}</div>
      <div>FPS: {fps}</div>
      <div className="logs">
        {context.logs.slice(-50).map((msg, idx) => (
          <div key={idx}>{msg}</div>
        ))}
      </div>
    </div>
  );
};

export default DebugPanel;