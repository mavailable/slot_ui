import React from 'react';

interface LedStripPreviewProps {
  mode: string;
}

/**
 * Small horizontal bar representing the LED strip on the physical
 * hardware.  Different CSS classes are applied based on the
 * machine's state to animate the bar.
 */
const LedStripPreview: React.FC<LedStripPreviewProps> = ({ mode }) => {
  return <div className={`led-strip ${mode}`}></div>;
};

export default LedStripPreview;