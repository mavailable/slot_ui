import React from 'react';
import { useTranslation } from 'react-i18next';

interface OverlayResultProps {
  win: boolean;
  amount: number;
}

/**
 * Full‑screen overlay displayed for a short period after each spin
 * finishes.  Shows either a win message with the amount awarded or
 * a generic loss message.
 */
const OverlayResult: React.FC<OverlayResultProps> = ({ win, amount }) => {
  const { t } = useTranslation();
  return (
    <div className={`overlay ${win ? 'win' : 'lose'}`}> 
      {win ? `${t('win')} +${amount}` : t('lose')} 
    </div>
  );
};

export default OverlayResult;