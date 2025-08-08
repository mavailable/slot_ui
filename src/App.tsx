import React, { useEffect, useReducer, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  reducer,
  initialState,
  computeSpin,
  SPIN_DURATION_MS,
  RESULT_OVERLAY_MS,
  WAITING_PLAYER_TIMEOUT_MS,
  COST_PER_SPIN,
} from './state/fsm';
import type { ReelDisplay } from './state/fsm';
import Reels from './components/Reels';
import HUD from './components/HUD';
import LedStripPreview from './components/LedStripPreview';
import OverlayResult from './components/OverlayResult';
import DebugPanel from './components/DebugPanel';
import './styles/global.css';

const App: React.FC = () => {
  const { i18n, t } = useTranslation();
  const [context, dispatch] = useReducer(reducer, initialState);
  // local state for countdown during waiting_player
  const [timeLeft, setTimeLeft] = useState<number>(0);
  // approximate FPS tracker for the debug panel
  const [fps, setFps] = useState<number>(0);
  // store the final display for each reel; this is set at the start
  // of every spin and consumed by the Reels component
  const [finalReels, setFinalReels] = useState<ReelDisplay[]>(
    Array.from({ length: 5 }, () => ({ top: '', mid: '', bottom: '' }))
  );
  // whether reels are currently spinning; passed to each Reel
  const [spinning, setSpinning] = useState<boolean>(false);
  // transient error message for insufficient credit or invalid locks
  const [toast, setToast] = useState<string>('');

  // FPS monitoring: track frames per second using requestAnimationFrame
  useEffect(() => {
    let last = performance.now();
    let frames = 0;
    let raf: number;
    const loop = (now: number) => {
      frames += 1;
      if (now - last >= 1000) {
        setFps(frames);
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Countdown timer for waiting_player state
  useEffect(() => {
    if (context.state === 'waiting_player') {
      setTimeLeft(WAITING_PLAYER_TIMEOUT_MS);
      const interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 100) {
            clearInterval(interval);
            dispatch({ type: 'TIMEOUT' });
            return 0;
          }
          return prev - 100;
        });
      }, 100);
      return () => clearInterval(interval);
    } else {
      setTimeLeft(0);
    }
  }, [context.state, dispatch]);

  // Manage the spinning animation and schedule the end of a spin
  useEffect(() => {
    if (context.state === 'rolling') {
      // Start spinning: generate the full spin result once
      const spinResult = computeSpin(context.lastCombination, context.locks);
      setSpinning(true);
      setFinalReels(spinResult.finalReels);
      const timer = setTimeout(() => {
        setSpinning(false);
        dispatch({ type: 'SPIN_FINISHED', payload: spinResult });
      }, SPIN_DURATION_MS);
      return () => clearTimeout(timer);
    }
  }, [context.state, context.lastCombination, context.locks, dispatch]);

  // After showing the result overlay, transition back to waiting_player
  useEffect(() => {
    if (context.state === 'result') {
      const timer = setTimeout(() => {
        dispatch({ type: 'RESULT_OVER' });
      }, RESULT_OVERLAY_MS);
      return () => clearTimeout(timer);
    }
  }, [context.state, dispatch]);

  // Keyboard handler: intercept key presses and dispatch events or show toasts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      // Prevent default browser behaviour for common keys to avoid side effects
      if ([
        'enter',
        'escape',
        'b',
        'a',
        'z',
        'e',
        'r',
        't',
        'd',
        'l',
      ].includes(key)) {
        e.preventDefault();
      }
      switch (key) {
        case 'b':
          dispatch({ type: 'RFID_DETECTED' });
          break;
        case 'enter':
          // Only allow starting a spin in waiting_player when credit is sufficient
          if (context.state === 'waiting_player') {
            if (context.credit < COST_PER_SPIN) {
              setToast(t('insufficient_credit'));
            } else {
              dispatch({ type: 'START_PRESSED' });
            }
          }
          break;
        case 'escape':
          dispatch({ type: 'RESET' });
          break;
        case 'a':
        case 'z':
        case 'e':
        case 'r':
        case 't': {
          const idx = ['a', 'z', 'e', 'r', 't'].indexOf(key);
          // Locks can only be toggled after a loss
          if (context.state !== 'waiting_player') {
            break;
          }
          if (!context.canLock) {
            setToast(t('lock_unavailable'));
            break;
          }
          const lockedCount = context.locks.filter((v) => v).length;
          if (!context.locks[idx] && lockedCount >= 3) {
            setToast(t('lock_unavailable'));
            break;
          }
          dispatch({ type: 'TOGGLE_LOCK', payload: { index: idx } });
          break;
        }
        case 'd':
          dispatch({ type: 'TOGGLE_DEBUG' });
          break;
        case 'l':
          // Toggle between French and English on the fly
          const newLang = i18n.language === 'fr' ? 'en' : 'fr';
          i18n.changeLanguage(newLang);
          dispatch({ type: 'TOGGLE_LANGUAGE' });
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [context.state, context.credit, context.locks, context.canLock, dispatch, i18n, t]);

  // Clear the toast after a short delay
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(''), 2000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Determine the LED strip animation based on the current state
  const ledMode = (() => {
    switch (context.state) {
      case 'waiting_credit':
        return 'breathe';
      case 'waiting_player':
        return 'pulse';
      case 'rolling':
        return 'chase';
      case 'result':
        return context.lastWin ? 'confetti' : 'flash-dim';
      default:
        return '';
    }
  })();

  // Whether the user can press START (enough credit and correct state)
  const canStart = context.state === 'waiting_player' && context.credit >= COST_PER_SPIN;

  return (
    <div className="app-container">
      {/* HUD at the top displays credit, timer and a start prompt */}
      <HUD
        credit={context.credit}
        timeLeft={timeLeft}
        canStart={canStart}
        onStart={() => {
          if (canStart) {
            dispatch({ type: 'START_PRESSED' });
          } else {
            setToast(t('insufficient_credit'));
          }
        }}
      />
      {/* Central area with reels */}
      <Reels finalReels={finalReels} spinning={spinning} locks={context.locks} />
      {/* LED strip proxy UI */}
      <LedStripPreview mode={ledMode} />
      {/* Result overlay appears briefly after a spin */}
      {context.state === 'result' && (
        <OverlayResult win={context.lastWin} amount={context.lastWinAmount} />
      )}
      {/* Display error messages as transient toasts */}
      {toast && <div className="toast">{toast}</div>}
      {/* Debug panel toggled with D key */}
      {context.showDebug && (
        <DebugPanel context={context} timeLeft={timeLeft} fps={fps} />
      )}
      {/* Waiting credit instructions */}
      {context.state === 'waiting_credit' && (
        <div className="overlay" style={{ backgroundColor: 'transparent', pointerEvents: 'none' }}>
          {t('waiting_credit')}
        </div>
      )}
      {/* Waiting player instructions when ready to start */}
      {context.state === 'waiting_player' && (
        <div
          className="overlay"
          style={{ backgroundColor: 'transparent', color: '#888', fontSize: '2rem', pointerEvents: 'none' }}
        >
          {t('waiting_player_start')}
        </div>
      )}
    </div>
  );
};

export default App;