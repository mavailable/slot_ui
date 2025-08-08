/*
 * Finite state machine and core logic for the slot machine.
 *
 * The reducer exposes a pure function that transitions the game
 * context in response to events.  Side effects such as timers and
 * animations are orchestrated in the React components (see App.tsx).
 */

export type GameState = 'waiting_credit' | 'waiting_player' | 'rolling' | 'result';

export interface ReelDisplay {
  top: string;
  mid: string;
  bottom: string;
}

export interface Context {
  state: GameState;
  credit: number;
  locks: boolean[];
  lastCombination: string[];
  lastWin: boolean;
  lastWinAmount: number;
  canLock: boolean;
  showDebug: boolean;
  logs: string[];
}

// Default values for credit and costs.  These constants can be
// overridden if desired but are defined here to centralise the
// configuration.
export const CREDIT_DEFAULT = 1000;
export const COST_PER_SPIN = 50;
export const SPIN_DURATION_MS = 3500;
export const RESULT_OVERLAY_MS = 2000;
export const WAITING_PLAYER_TIMEOUT_MS = 10000;
export const MAX_LOCKS = 3;

export interface SpinResult {
  result: string[];
  winAmount: number;
  isWin: boolean;
  finalReels: ReelDisplay[];
}

// Weighted symbol distribution.  More common symbols have larger
// weights and therefore appear more frequently during random draws.
const SYMBOL_DISTRIBUTION: { symbol: string; weight: number }[] = [
  { symbol: '🍒', weight: 30 }, // Cherry (common)
  { symbol: '🔔', weight: 30 }, // Bell (common)
  { symbol: '🍋', weight: 30 }, // Lemon (common)
  { symbol: '🍀', weight: 15 }, // Clover (uncommon)
  { symbol: '💎', weight: 5 },  // Diamond (rare)
  { symbol: '⭐', weight: 1 },  // Star (very rare)
];

// Payout table for five identical symbols on the centre payline.
const PAYOUT_TABLE: Record<string, number> = {
  '⭐': 2000,
  '💎': 1000,
  '🍀': 400,
  '🔔': 200,
  '🍋': 100,
  '🍒': 50,
};

// Compute a weighted random symbol based on the distribution above.
function weightedRandomSymbol(): string {
  const total = SYMBOL_DISTRIBUTION.reduce((sum, item) => sum + item.weight, 0);
  const r = Math.random() * total;
  let cumulative = 0;
  for (const item of SYMBOL_DISTRIBUTION) {
    cumulative += item.weight;
    if (r < cumulative) {
      return item.symbol;
    }
  }
  // Fallback: return the last symbol (should never happen)
  return SYMBOL_DISTRIBUTION[SYMBOL_DISTRIBUTION.length - 1].symbol;
}

/**
 * Generate a full spin result including top, middle and bottom
 * symbols for each reel, respecting locks and the previous
 * combination.  The `lastCombination` array must contain five
 * elements corresponding to the centre row of the previous spin; if
 * a reel is locked, its symbol in the result will match the
 * previous one.  Unlocked reels draw new random symbols.
 */
export function computeSpin(
  lastCombination: string[],
  locks: boolean[]
): SpinResult {
  const result: string[] = [];
  const finalReels: ReelDisplay[] = [];
  for (let i = 0; i < 5; i++) {
    let mid: string;
    if (locks[i] && lastCombination[i]) {
      mid = lastCombination[i];
    } else {
      mid = weightedRandomSymbol();
    }
    // Randomly generate top and bottom symbols; these are purely
    // cosmetic and do not influence the payout.
    const top = weightedRandomSymbol();
    const bottom = weightedRandomSymbol();
    finalReels.push({ top, mid, bottom });
    result.push(mid);
  }
  // Determine whether this spin is a win (five identical symbols)
  const isWin = result.every((sym) => sym === result[0]);
  const winAmount = isWin ? PAYOUT_TABLE[result[0]] || 0 : 0;
  return { result, winAmount, isWin, finalReels };
}

// Event type definitions.  Events are dispatched from the UI and
// processed by the reducer.  Additional events can be added as
// necessary but must be handled in the reducer below.
export type GameEvent =
  | { type: 'RFID_DETECTED' }
  | { type: 'START_PRESSED' }
  | { type: 'TIMEOUT' }
  | { type: 'SPIN_FINISHED'; payload: SpinResult }
  | { type: 'RESULT_OVER' }
  | { type: 'RESET' }
  | { type: 'TOGGLE_LOCK'; payload: { index: number } }
  | { type: 'TOGGLE_DEBUG' }
  | { type: 'TOGGLE_LANGUAGE' };

// The initial context at boot time.  No credit is assigned and all
// reels are unlocked.  The lastCombination array is empty; as soon
// as a spin completes it will be populated.
export const initialState: Context = {
  state: 'waiting_credit',
  credit: 0,
  locks: [false, false, false, false, false],
  lastCombination: ['', '', '', '', ''],
  lastWin: false,
  lastWinAmount: 0,
  canLock: false,
  showDebug: false,
  logs: [],
};

/**
 * Reducer function that transitions the context in response to an
 * event.  It returns a new context without side effects; timers and
 * asynchronous behaviour are handled in the React components.  A
 * simple log is appended for each significant event and state
 * transition.
 */
export function reducer(state: Context, event: GameEvent): Context {
  // Clone the logs array so that pushes don't mutate the original
  // state.  The rest of the state is shallow‑copied below.
  let newState: Context = { ...state, logs: [...state.logs] };
  const log = (msg: string) => {
    newState.logs.push(msg);
    // Also print to the browser console to aid development.
    // eslint-disable-next-line no-console
    console.log(msg);
  };
  switch (event.type) {
    case 'RFID_DETECTED': {
      if (state.state === 'waiting_credit') {
        log('EVENT: RFID_DETECTED');
        newState = {
          ...newState,
          state: 'waiting_player',
          credit: CREDIT_DEFAULT,
          locks: [false, false, false, false, false],
          canLock: false,
          lastCombination: ['', '', '', '', ''],
          lastWin: false,
          lastWinAmount: 0,
        };
        log('FSM: enter waiting_player');
      } else {
        log('EVENT: RFID_DETECTED ignored');
      }
      return newState;
    }
    case 'START_PRESSED': {
      if (state.state !== 'waiting_player') {
        log('EVENT: START_PRESSED ignored (wrong state)');
        return newState;
      }
      // The credit check is performed in the UI.  The reducer always
      // transitions to rolling when it receives this event and
      // subtracts the cost from credit.  If the credit was
      // insufficient, the event should not have been dispatched.
      newState.credit = Math.max(0, state.credit - COST_PER_SPIN);
      newState.state = 'rolling';
      newState.canLock = false;
      log('EVENT: START_PRESSED');
      log('FSM: enter rolling');
      return newState;
    }
    case 'TIMEOUT': {
      if (state.state === 'waiting_player') {
        log('EVENT: TIMEOUT');
        log('FSM: waiting_player timeout → waiting_credit');
        return {
          ...initialState,
          logs: newState.logs,
        };
      }
      return newState;
    }
    case 'SPIN_FINISHED': {
      if (state.state !== 'rolling') {
        log('EVENT: SPIN_FINISHED ignored (not rolling)');
        return newState;
      }
      const { result, winAmount, isWin } = event.payload;
      newState.state = 'result';
      newState.lastCombination = result;
      newState.lastWin = isWin;
      newState.lastWinAmount = winAmount;
      newState.credit = state.credit + (isWin ? winAmount : 0);
      newState.canLock = !isWin;
      // After a spin completes, locks are consumed and cleared.
      newState.locks = [false, false, false, false, false];
      if (isWin) {
        log(`RESULT: win +${winAmount}`);
      } else {
        log('RESULT: lose');
      }
      log('FSM: enter result');
      return newState;
    }
    case 'RESULT_OVER': {
      if (state.state === 'result') {
        newState.state = 'waiting_player';
        log('FSM: result → waiting_player');
      }
      return newState;
    }
    case 'RESET': {
      log('EVENT: RESET');
      log('FSM: reset → waiting_credit');
      return {
        ...initialState,
        logs: newState.logs,
      };
    }
    case 'TOGGLE_LOCK': {
      if (state.state !== 'waiting_player') {
        log('EVENT: TOGGLE_LOCK ignored (wrong state)');
        return newState;
      }
      if (!state.canLock) {
        log('EVENT: TOGGLE_LOCK ignored (locks unavailable)');
        return newState;
      }
      const idx = event.payload.index;
      const locks = [...state.locks];
      const lockedCount = locks.filter((l) => l).length;
      if (!locks[idx]) {
        if (lockedCount >= MAX_LOCKS) {
          log('EVENT: TOGGLE_LOCK ignored (max locks)');
          return newState;
        }
        locks[idx] = true;
        log(`EVENT: LOCK reel ${idx + 1}`);
      } else {
        locks[idx] = false;
        log(`EVENT: UNLOCK reel ${idx + 1}`);
      }
      newState.locks = locks;
      return newState;
    }
    case 'TOGGLE_DEBUG': {
      newState.showDebug = !state.showDebug;
      return newState;
    }
    case 'TOGGLE_LANGUAGE': {
      // The actual language change is handled outside of the reducer.
      log('EVENT: TOGGLE_LANGUAGE');
      return newState;
    }
    default:
      return state;
  }
}