import React from 'react';
import { useTranslation } from 'react-i18next';

interface HUDProps {
  credit: number;
  timeLeft: number;
  canStart: boolean;
  onStart: () => void;
}

/**
 * Heads up display at the top of the screen.  Shows the current credit,
 * remaining time before the session times out and a START button.  The
 * button is disabled when the player does not have enough credit or
 * when the game is not in the correct state.
 */
const HUD: React.FC<HUDProps> = ({ credit, timeLeft, canStart, onStart }) => {
  const { t } = useTranslation();
  const seconds = Math.ceil(timeLeft / 1000);
  return (
    <div className="hud">
      <div className="credit-display">
        {t('credit_label')}: {credit}
      </div>
      <div className="timer-display">
        {seconds > 0 ? `${seconds}s` : ''}
      </div>
      <button
        className={`start-button ${canStart ? '' : 'disabled'}`}
        onClick={canStart ? onStart : undefined}
      >
        {t('start_button')}
      </button>
    </div>
  );
};

export default HUD;