import React from 'react';
import type { ReelDisplay } from '../state/fsm';
import Reel from './Reel';

interface ReelsProps {
  finalReels: ReelDisplay[];
  spinning: boolean;
  locks: boolean[];
}

/**
 * Container for all five reels.  The finalReels prop holds the
 * top/middle/bottom symbols for each reel after a spin completes.
 * During spinning the Reel component animates by randomly changing
 * its symbols until the spin finishes.
 */
const Reels: React.FC<ReelsProps> = ({ finalReels, spinning, locks }) => {
  return (
    <div className="reels-container">
      {Array.from({ length: 5 }).map((_, i) => (
        <Reel
          key={i}
          spinning={spinning}
          finalSymbols={finalReels[i]}
          locked={locks[i]}
        />
      ))}
    </div>
  );
};

export default Reels;