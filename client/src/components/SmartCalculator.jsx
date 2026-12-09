import React, { useCallback, useEffect, useState } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { History, Settings, Delete, X, Sparkles } from 'lucide-react';
import { useVault } from '../context/VaultContext.jsx';
import {
  evaluateBinaryOperation,
  formatCalculatorDisplay,
  isSecretUnlockSequence,
} from '../utils/calcEngine.js';

const ACCENT_THEMES = {
  cyan: {
    label: 'Cyan Glow',
    eqGradient: 'from-cyan-400 via-sky-500 to-indigo-500',
    eqShadow: 'shadow-[0_6px_24px_rgba(34,211,238,0.45)]',
    ring: 'focus-visible:ring-cyan-400',
    orb1: 'bg-cyan-500/20',
    orb2: 'bg-indigo-500/20',
  },
  emerald: {
    label: 'Emerald Glow',
    eqGradient: 'from-emerald-400 via-teal-500 to-cyan-500',
    eqShadow: 'shadow-[0_6px_24px_rgba(16,185,129,0.45)]',
    ring: 'focus-visible:ring-emerald-400',
    orb1: 'bg-emerald-500/20',
    orb2: 'bg-cyan-500/20',
  },
  violet: {
    label: 'Indigo Glow',
    eqGradient: 'from-indigo-400 via-violet-500 to-fuchsia-500',
    eqShadow: 'shadow-[0_6px_24px_rgba(129,140,248,0.45)]',
    ring: 'focus-visible:ring-indigo-400',
    orb1: 'bg-indigo-500/20',
    orb2: 'bg-fuchsia-500/20',
  },
};

export default function SmartCalculator() {
  const { secretCode, setSecretCode, unlockVault, calcResetNonce } = useVault();

  const [display, setDisplay] = useState('0');
  const [previousValue, setPreviousValue] = useState(null);
  const [operator, setOperator] = useState(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [accentKey, setAccentKey] = useState('cyan');
  const [draftSecret, setDraftSecret] = useState(secretCode);

  const theme = ACCENT_THEMES[accentKey] || ACCENT_THEMES.cyan;

  // Reset calculator cleanly on Panic Quick-Exit
  useEffect(() => {
    setDisplay('0');
    setPreviousValue(null);
    setOperator(null);
    setWaitingForOperand(false);
    setShowHistory(false);
    setShowSettings(false);
  }, [calcResetNonce]);

  // 3D pointer tilt motion values
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [7, -7]), {
    stiffness: 180,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-7, 7]), {
    stiffness: 180,
    damping: 22,
  });

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(x);
    pointerY.set(y);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const inputDigit = useCallback(
    (digit) => {
      if (waitingForOperand) {
        setDisplay(digit);
        setWaitingForOperand(false);
      } else {
        setDisplay((prev) => (prev === '0' || prev === 'Error' ? digit : prev + digit));
      }
    },
    [waitingForOperand]
  );

  const inputDot = useCallback(() => {
    if (waitingForOperand) {
      setDisplay('0.');
      setWaitingForOperand(false);
      return;
    }
    setDisplay((prev) => (prev.includes('.') ? prev : `${prev}.`));
  }, [waitingForOperand]);

  const clearAll = useCallback(() => {
    setDisplay('0');
    setPreviousValue(null);
    setOperator(null);
    setWaitingForOperand(false);
  }, []);

  const backspace = useCallback(() => {
    setDisplay((prev) => {
      if (prev === 'Error' || prev.length <= 1) return '0';
      return prev.slice(0, -1);
    });
  }, []);

  const toggleSign = useCallback(() => {
    setDisplay((prev) => {
      if (prev === '0' || prev === 'Error') return prev;
      return prev.startsWith('-') ? prev.slice(1) : `-${prev}`;
    });
  }, []);

  const applyPercent = useCallback(() => {
    setDisplay((prev) => {
      const val = Number(prev);
      if (!Number.isFinite(val)) return 'Error';
      return String(Number((val / 100).toPrecision(12)));
    });
  }, []);

  const performOperation = useCallback(
    (nextOperator) => {
      if (previousValue === null) {
        setPreviousValue(display);
      } else if (operator && !waitingForOperand) {
        const result = evaluateBinaryOperation(previousValue, operator, display);
        setDisplay(result);
        setPreviousValue(result === 'Error' ? null : result);
      }
      setWaitingForOperand(true);
      setOperator(nextOperator);
    },
    [display, operator, previousValue, waitingForOperand]
  );

  const handleEquals = useCallback(() => {
    // Check secret unlock sequence (e.g., 1995=)
    if (!operator && display === '9999') {
      window.location.assign('/responder');
      return;
    }

    if (!operator && isSecretUnlockSequence(display, secretCode)) {
      setDisplay('0');
      unlockVault('overview');
      return;
    }

    if (operator && previousValue !== null) {
      const result = evaluateBinaryOperation(previousValue, operator, display);
      const entry = `${previousValue} ${operator} ${display} = ${result}`;
      setHistory((prev) => [entry, ...prev].slice(0, 12));
      setDisplay(result);
      setPreviousValue(null);
      setOperator(null);
      setWaitingForOperand(true);
    }
  }, [display, operator, previousValue, secretCode, unlockVault]);

  // Full keyboard bindings
  useEffect(() => {
    const onKeyDown = (e) => {
      if (showSettings) return;
      if (/^[0-9]$/.test(e.key)) {
        inputDigit(e.key);
      } else if (e.key === '.') {
        inputDot();
      } else if (e.key === '+' || e.key === '-') {
        performOperation(e.key);
      } else if (e.key === '*') {
        performOperation('×');
      } else if (e.key === '/') {
        e.preventDefault();
        performOperation('÷');
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (e.key === 'Backspace') {
        backspace();
      } else if (e.key === 'Escape') {
        clearAll();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showSettings,
    inputDigit,
    inputDot,
    performOperation,
    handleEquals,
    backspace,
    clearAll,
  ]);

  const buttons = [
    { label: 'AC', type: 'fn', onClick: clearAll },
    { label: '+/-', type: 'fn', onClick: toggleSign },
    { label: '%', type: 'fn', onClick: applyPercent },
    { label: '÷', type: 'op', onClick: () => performOperation('÷') },
    { label: '7', type: 'num', onClick: () => inputDigit('7') },
    { label: '8', type: 'num', onClick: () => inputDigit('8') },
    { label: '9', type: 'num', onClick: () => inputDigit('9') },
    { label: '×', type: 'op', onClick: () => performOperation('×') },
    { label: '4', type: 'num', onClick: () => inputDigit('4') },
    { label: '5', type: 'num', onClick: () => inputDigit('5') },
    { label: '6', type: 'num', onClick: () => inputDigit('6') },
    { label: '-', type: 'op', onClick: () => performOperation('-') },
    { label: '1', type: 'num', onClick: () => inputDigit('1') },
    { label: '2', type: 'num', onClick: () => inputDigit('2') },
    { label: '3', type: 'num', onClick: () => inputDigit('3') },
    { label: '+', type: 'op', onClick: () => performOperation('+') },
    { label: '0', type: 'num', onClick: () => inputDigit('0') },
    { label: '.', type: 'num', onClick: inputDot },
    { label: '⌫', type: 'fn', onClick: backspace, ariaLabel: 'Backspace' },
    { label: '=', type: 'eq', onClick: handleEquals },
  ];

  return (
    <main
      role="main"
      className="relative min-h-screen w-full overflow-hidden bg-[#090d16] flex items-center justify-center p-4"
    >
      {/* Ambient Glowing Orbs */}
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, 30, -20, 0], y: [0, -25, 20, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className={`pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full blur-3xl ${theme.orb1}`}
      />
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, -25, 25, 0], y: [0, 20, -25, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className={`pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full blur-3xl ${theme.orb2}`}
      />

      {/* 3D Perspective Chassis */}
      <div
        style={{ perspective: '1200px' }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="w-full max-w-[380px]"
      >
        <motion.section
          aria-label="Smart Calc"
          style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 24 }}
          className="relative rounded-[2rem] border border-white/15 bg-gradient-to-b from-slate-900/90 via-[#0f172a]/95 to-[#090d16]/95 p-5 shadow-[0_25px_70px_rgba(0,0,0,0.75),0_0_40px_rgba(34,211,238,0.12)] backdrop-blur-2xl"
        >
          {/* Specular Glass Top Bar */}
          <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
              <span className="font-semibold tracking-wide text-slate-200">
                Smart Calc
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setShowHistory((v) => !v);
                  setShowSettings(false);
                }}
                aria-label="Toggle calculation history"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-cyan-300"
              >
                <History className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftSecret(secretCode);
                  setShowSettings((v) => !v);
                  setShowHistory(false);
                }}
                aria-label="Calculator preferences"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-cyan-300"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* LCD/OLED Glass Display */}
          <div className="mb-4 rounded-2xl border border-cyan-500/20 bg-black/45 px-4 py-4 shadow-inner">
            <div className="min-h-[20px] text-right font-mono-tabular text-xs text-cyan-300/75">
              {previousValue !== null && operator
                ? `${previousValue} ${operator}`
                : '\u00A0'}
            </div>
            <div
              aria-live="polite"
              className="mt-1 truncate text-right font-mono-tabular text-4xl font-bold tracking-tight text-white"
            >
              {formatCalculatorDisplay(display)}
            </div>
          </div>

          {/* Optional History Tape */}
          <AnimatePresence>
            {showHistory && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-3 overflow-hidden rounded-xl border border-white/10 bg-slate-950/80 p-3 text-xs"
              >
                <div className="mb-1.5 flex items-center justify-between text-slate-400">
                  <span>Recent Calculations</span>
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="text-cyan-400 hover:underline"
                  >
                    Clear
                  </button>
                </div>
                {history.length === 0 ? (
                  <p className="text-slate-500">No calculations yet.</p>
                ) : (
                  <ul className="max-h-28 space-y-1 overflow-y-auto font-mono-tabular text-slate-300">
                    {history.map((item, idx) => (
                      <li key={`${item}-${idx}`} className="truncate text-right">
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Optional Preferences Popover */}
          <AnimatePresence>
            {showSettings && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="mb-3 rounded-xl border border-cyan-500/25 bg-slate-950/90 p-3 text-xs text-slate-200"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-semibold text-cyan-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    Preferences
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowSettings(false)}
                    aria-label="Close preferences"
                    className="rounded p-0.5 text-slate-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mb-2.5 flex gap-1.5">
                  {Object.entries(ACCENT_THEMES).map(([key, val]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setAccentKey(key)}
                      className={`flex-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                        accentKey === key
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                      }`}
                    >
                      {val.label}
                    </button>
                  ))}
                </div>

                <label className="block text-[11px] text-slate-400">
                  Memory Preset Code (type code then =)
                  <div className="mt-1 flex gap-1.5">
                    <input
                      type="password"
                      inputMode="numeric"
                      value={draftSecret}
                      onChange={(e) => setDraftSecret(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1 font-mono-tabular text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (draftSecret.trim().length >= 3) {
                          setSecretCode(draftSecret.trim());
                          setShowSettings(false);
                        }
                      }}
                      className="rounded-lg bg-cyan-500/20 px-2.5 py-1 font-semibold text-cyan-200 hover:bg-cyan-500/30"
                    >
                      Save
                    </button>
                  </div>
                </label>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 3D Tactile Keypad */}
          <div className="grid grid-cols-4 gap-2.5">
            {buttons.map((btn) => {
              const baseClasses =
                'relative flex h-14 items-center justify-center rounded-2xl font-semibold text-lg transition focus-visible:outline-none focus-visible:ring-2 ' +
                theme.ring;

              let styleClasses =
                'bg-slate-800/80 text-slate-100 border border-white/10 shadow-[0_4px_0_#0f172a] hover:bg-slate-700/80';

              if (btn.type === 'fn') {
                styleClasses =
                  'bg-slate-700/60 text-cyan-200 border border-white/10 shadow-[0_4px_0_#0f172a] hover:bg-slate-700';
              } else if (btn.type === 'op') {
                styleClasses =
                  'bg-indigo-500/20 text-cyan-300 border border-cyan-400/25 shadow-[0_4px_0_#1e1b4b] hover:bg-indigo-500/30';
              } else if (btn.type === 'eq') {
                styleClasses = `bg-gradient-to-br ${theme.eqGradient} text-slate-950 font-bold border border-white/25 ${theme.eqShadow}`;
              }

              return (
                <motion.button
                  key={btn.label}
                  type="button"
                  onClick={btn.onClick}
                  aria-label={btn.ariaLabel || btn.label}
                  whileTap={{ y: 3, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                  className={`${baseClasses} ${styleClasses}`}
                >
                  {btn.label === '⌫' ? <Delete className="h-5 w-5" /> : btn.label}
                </motion.button>
              );
            })}
          </div>
        </motion.section>
      </div>
    </main>
  );
}
