import React, { useEffect, useState } from 'react';
import type { ReelDisplay } from '../state/fsm';
import { computeSpin } from '../state/fsm'; // for weightedRandomSymbol fallback

interface ReelProps {
  spinning: boolean;
  finalSymbols: ReelDisplay;
  locked: boolean;
}

/**
 * Individual reel.  When `spinning` is true and the reel is not locked,
 * it periodically randomises its symbols to create the illusion of
 * rotation.  When spinning stops, the finalSymbols prop is used to
 * populate the display.  Locked reels simply display their final
 * symbols without animation.
 */
const Reel: React.FC<ReelProps> = ({ spinning, finalSymbols, locked }) => {
  // Maintain an internal set of three symbols representing top,
  // middle and bottom.  When the reel is spinning, these are
  // periodically replaced with random symbols.  When spinning stops,
  // they are set to the finalSymbols provided by the parent.
  const [symbols, setSymbols] = useState<ReelDisplay>(finalSymbols);

  // Helper for generating random symbols using computeSpin's
  // weighted random generator.  We instantiate a dummy spin to call
  // weightedRandomSymbol indirectly; this avoids duplicating the
  // logic here.  Because computeSpin draws five symbols, we only
  // use one value each call.
  function randomSymbol(): string {
    const spin = computeSpin(['', '', '', '', ''], [false, false, false, false, false]);
    return spin.result[0];
  }

  useEffect(() => {
    if (spinning && !locked) {
      // Start an interval to update symbols during the spin
      const interval = setInterval(() => {
        setSymbols({
          top: randomSymbol(),
          mid: randomSymbol(),
          bottom: randomSymbol(),
        });
      }, 100);
      return () => clearInterval(interval);
    }
    // When spinning stops or the reel is locked, update to finalSymbols
    setSymbols(finalSymbols);
  }, [spinning, locked, finalSymbols]);

  return (
    <div className={`reel${locked ? ' locked' : ''}`}>
      <div className="reel-symbol">{symbols.top || ''}</div>
      <div className="reel-symbol">{symbols.mid || ''}</div>
      <div className="reel-symbol">{symbols.bottom || ''}</div>
    </div>
  );
};

export default Reel;