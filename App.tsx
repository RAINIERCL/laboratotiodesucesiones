import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import {
  Menu,
  X,
  Sun,
  Moon,
  Maximize2,
  Minimize2,
  FlaskConical,
  Compass,
  Award,
  Palette,
  BookOpen,
  RotateCcw,
  Trash2,
  Check,
  AlertCircle,
  Trophy,
  Lightbulb,
  Volume2,
  VolumeX,
  Minus,
  Plus,
  ArrowLeft,
  ChevronRight,
  CheckCircle2,
  Search,
  Shuffle,
  FileText,
} from 'lucide-react';
import { GameState, SequenceConfig, SequenceData, ChallengeQuestion, ExpertProblem } from './types';
import { EXPERT_PROBLEMS } from './data/expertProblems';
import MachineUI from './components/MachineUI';
import SequenceChart from './components/SequenceChart';
import ExpertProblemVisual from './components/ExpertProblemVisual';
import ExecutiveManualModal from './components/ExecutiveManualModal';
import { GeminiService } from './services/geminiService';

type Mode = 'LAB' | 'NORMAL' | 'EXPERT';

const LAB_PRESETS: Array<{ label: string; a: number; b: number }> = [
  { label: '2n + 1', a: 2, b: 1 },
  { label: '3n − 2', a: 3, b: -2 },
  { label: '−2n + 10', a: -2, b: 10 },
  { label: '5n', a: 5, b: 0 },
];

/**
 * Generates strictly non-consecutive ("salteados") integer n values with gap >= 2
 * from each other and from already used values, avoiding forbidden prediction points.
 */
function buildSkippedValues(existing: number[], forbidden: number[], count: number): number[] {
  const blocked = new Set<number>([...existing, ...forbidden]);
  const chosen: number[] = [];
  const existingMax = existing.length > 0 ? Math.max(...existing) : 0;
  const ceiling = Math.max(18, existingMax + 12);

  // Build candidate pool starting at 1 (non-negative real-world counts)
  const candidates: number[] = [];
  for (let n = 1; n <= ceiling; n++) {
    if (!blocked.has(n)) candidates.push(n);
  }
  // Shuffle with light determinism via Math.random
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  // Pass 1: strictly require gap >= 2 from ALL existing and newly chosen values
  for (const n of candidates) {
    if (chosen.length >= count) break;
    const farFromAll = [...existing, ...chosen].every((u) => Math.abs(n - u) >= 2);
    if (farFromAll) chosen.push(n);
  }

  // Pass 2: if pool was dense, allow gap >= 2 inside chosen batch and extend upward
  let extra = ceiling + 2;
  while (chosen.length < count && extra < ceiling + 40) {
    if (!blocked.has(extra) && [...existing, ...chosen].every((u) => Math.abs(extra - u) >= 2)) {
      chosen.push(extra);
    }
    extra += 2;
  }

  return chosen.sort((a, b) => a - b);
}

const SOLVED_STORAGE_KEY = 'sucesiones-expert-solved';

function formatFormulaText(a: number, b: number): string {
  const aPart = a === 0 ? '' : a === 1 ? 'n' : a === -1 ? '−n' : `${a}n`;
  if (a === 0) return `f(n) = ${b}`;
  if (b === 0) return `f(n) = ${aPart}`;
  return b > 0 ? `f(n) = ${aPart} + ${b}` : `f(n) = ${aPart} − ${Math.abs(b)}`;
}

function getInitialTheme(): boolean {
  if (typeof window === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
}

function getInitialSolved(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SOLVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

const App: React.FC = () => {
  const [isDark, setIsDark] = useState<boolean>(getInitialTheme);
  const [isProjecting, setIsProjecting] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const [gameState, setGameState] = useState<GameState>(GameState.EXPERIMENTING);
  const [activeMode, setActiveMode] = useState<Mode>('LAB');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isManualOpen, setIsManualOpen] = useState(false);

  const [config, setConfig] = useState<SequenceConfig>({ a: 2, b: 5 });
  const [labA, setLabA] = useState('2');
  const [labB, setLabB] = useState('5');

  const [selectedProblem, setSelectedProblem] = useState<ExpertProblem | null>(null);
  const [missionNumber, setMissionNumber] = useState<number>(1);
  const [solvedIds, setSolvedIds] = useState<string[]>(getInitialSolved);
  const [expertDifficulty, setExpertDifficulty] = useState<'TODOS' | 'Básico' | 'Intermedio' | 'Reto'>('TODOS');
  const [expertSearch, setExpertSearch] = useState<string>('');

  const [history, setHistory] = useState<SequenceData[]>([]);
  const [highlightedN, setHighlightedN] = useState<number | null>(null);
  const [fitTrigger, setFitTrigger] = useState<number>(0);

  const [isProcessing, setIsProcessing] = useState(false);
  const [guessA, setGuessA] = useState('');
  const [guessB, setGuessB] = useState('');
  const [challengeQuestions, setChallengeQuestions] = useState<ChallengeQuestion[]>([]);
  const [showHint, setShowHint] = useState(false);

  const [lastInput, setLastInput] = useState<number | null>(null);
  const [lastResult, setLastResult] = useState<number | null>(null);
  const [machineImage, setMachineImage] = useState<string | undefined>();
  const [isGeneratingImg, setIsGeneratingImg] = useState(false);
  const [styleError, setStyleError] = useState<string | null>(null);

  const [autoQueue, setAutoQueue] = useState<number[]>([]);
  const [nextNTrigger, setNextNTrigger] = useState<number | null>(null);

  const [formulaFeedback, setFormulaFeedback] = useState<string | null>(null);
  const [showChallengeError, setShowChallengeError] = useState(false);
  const [challengeRowErrors, setChallengeRowErrors] = useState<boolean[]>([]);
  const [resetCounter, setResetCounter] = useState<number>(0);

  const historyRef = useRef<SequenceData[]>([]);
  const rowRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const calcTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoRunningRef = useRef<boolean>(false);

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  useEffect(() => {
    autoRunningRef.current = autoQueue.length > 0;
  }, [autoQueue.length]);

  // Smoothly scroll matching table row into view when hovering a point on the Cartesian plane
  useEffect(() => {
    if (highlightedN === null) return;
    const el = rowRefs.current[highlightedN];
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [highlightedN]);

  const cancelPendingCalc = useCallback(() => {
    if (calcTimerRef.current) {
      clearTimeout(calcTimerRef.current);
      calcTimerRef.current = null;
    }
    if (finishTimerRef.current) {
      clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    setIsProcessing(false);
    setResetCounter((c) => c + 1);
  }, []);

  useEffect(() => {
    return () => {
      if (calcTimerRef.current) clearTimeout(calcTimerRef.current);
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
    };
  }, []);

  // Sync theme with <html> and localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('sucesiones-theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  // Persist solved Expert problems
  useEffect(() => {
    try {
      localStorage.setItem(SOLVED_STORAGE_KEY, JSON.stringify(solvedIds));
    } catch {
      // Ignore storage errors
    }
  }, [solvedIds]);

  // Listen to browser fullscreen exits
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsProjecting(Boolean(document.fullscreenElement));
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isProjecting && !document.fullscreenElement) {
        setIsProjecting(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProjecting]);

  const toggleProjecting = useCallback(async () => {
    if (isProjecting) {
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          // Fallback to state toggle
        }
      }
      setIsProjecting(false);
    } else {
      setIsProjecting(true);
      try {
        if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        }
      } catch {
        // Fallback: expanded classroom projection layout inside viewport
      }
    }
  }, [isProjecting]);

  const playSuccessSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime + start);
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + start + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(audioCtx.currentTime + start);
        osc.stop(audioCtx.currentTime + start + duration);
      };
      playTone(523.25, 0, 0.18);
      playTone(659.25, 0.1, 0.18);
      playTone(783.99, 0.2, 0.35);
    } catch {
      // Audio unavailable
    }
  }, [soundEnabled]);

  const playErrorSound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(110, audioCtx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.09, audioCtx.currentTime);
      gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.25);
    } catch {
      // Audio unavailable
    }
  }, [soundEnabled]);

  const changeStyle = useCallback(async (forcedMode?: Mode) => {
    const targetMode = forcedMode || activeMode;
    setIsGeneratingImg(true);
    setStyleError(null);
    let style = 'modern educational mathematics geometry minimal blue';
    if (targetMode === 'LAB') {
      style = 'bright emerald science math laboratory abstract geometric wave';
    } else if (targetMode === 'EXPERT') {
      style = 'warm amber precision geometric grid minimal mathematics';
    }
    try {
      const img = await GeminiService.generateMachineImage(style);
      if (img) setMachineImage(img);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'No se pudo actualizar el estilo visual.';
      setStyleError(message);
    } finally {
      setIsGeneratingImg(false);
    }
  }, [activeMode]);

  useEffect(() => {
    cancelPendingCalc();
    setHistory([]);
    setHighlightedN(null);
    setLastInput(null);
    setLastResult(null);
    setGuessA('');
    setGuessB('');
    setAutoQueue([]);
    setNextNTrigger(null);
    setFormulaFeedback(null);
    setShowChallengeError(false);
    setChallengeRowErrors([]);
    setShowHint(false);
    setStyleError(null);
    setMachineImage(undefined);
    setSelectedProblem(null);
    if (activeMode === 'LAB') {
      setGameState(GameState.EXPERIMENTING);
    } else {
      setGameState(GameState.IDLE);
    }
    setFitTrigger((t) => t + 1);
    setIsMenuOpen(false);
  }, [activeMode, cancelPendingCalc]);

  useEffect(() => {
    if (activeMode === 'LAB' && gameState === GameState.EXPERIMENTING) {
      cancelPendingCalc();
      setHistory([]);
      setHighlightedN(null);
      setLastInput(null);
      setLastResult(null);
      setAutoQueue([]);
      setNextNTrigger(null);
      setConfig({ a: parseInt(labA, 10) || 0, b: parseInt(labB, 10) || 0 });
      setFitTrigger((t) => t + 1);
    }
  }, [labA, labB, activeMode, gameState, cancelPendingCalc]);

  useEffect(() => {
    if (autoQueue.length > 0 && !isProcessing && nextNTrigger === null) {
      const nextN = autoQueue[0];
      setAutoQueue((prev) => prev.slice(1));
      setNextNTrigger(nextN);
    }
  }, [autoQueue, isProcessing, nextNTrigger]);

  useEffect(() => {
    if (isProcessing && nextNTrigger !== null) {
      setNextNTrigger(null);
    }
  }, [isProcessing, nextNTrigger]);

  const openExpertProblem = useCallback((problem: ExpertProblem) => {
    cancelPendingCalc();
    setSelectedProblem(problem);
    setConfig({ a: problem.a, b: problem.b });
    setHistory([]);
    setLastInput(null);
    setLastResult(null);
    setHighlightedN(null);
    setGuessA('');
    setGuessB('');
    setChallengeQuestions([]);
    setChallengeRowErrors([]);
    setAutoQueue([]);
    setNextNTrigger(null);
    setFormulaFeedback(null);
    setShowChallengeError(false);
    setShowHint(false);
    setGameState(GameState.EXPLORING);
    setFitTrigger((t) => t + 1);
  }, [cancelPendingCalc]);

  const startNewGame = useCallback(() => {
    if (activeMode === 'EXPERT') {
      if (selectedProblem) {
        openExpertProblem(selectedProblem);
      } else {
        setGameState(GameState.IDLE);
      }
      return;
    }

    cancelPendingCalc();
    setHistory([]);
    setHighlightedN(null);
    setLastInput(null);
    setLastResult(null);
    setGuessA('');
    setGuessB('');
    setChallengeQuestions([]);
    setChallengeRowErrors([]);
    setAutoQueue([]);
    setNextNTrigger(null);
    setFormulaFeedback(null);
    setShowChallengeError(false);
    setShowHint(false);
    if (activeMode === 'LAB') {
      setConfig({ a: parseInt(labA, 10) || 0, b: parseInt(labB, 10) || 0 });
      setGameState(GameState.EXPERIMENTING);
    } else {
      // Pick a fresh random non-zero integer slope (mix of positive & negative) different from previous rule
      const poolA = [-8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9];
      let a = poolA[Math.floor(Math.random() * poolA.length)];
      let b = Math.floor(Math.random() * 25) - 12;
      let attempts = 0;
      while (a === config.a && b === config.b && attempts < 10) {
        a = poolA[Math.floor(Math.random() * poolA.length)];
        b = Math.floor(Math.random() * 25) - 12;
        attempts++;
      }
      setConfig({ a, b });
      setMissionNumber((m) => (gameState === GameState.IDLE ? 1 : m + 1));
      setGameState(GameState.EXPLORING);
    }
    setFitTrigger((t) => t + 1);
  }, [activeMode, labA, labB, selectedProblem, openExpertProblem, cancelPendingCalc, config.a, config.b, gameState]);

  const openCurrentInLab = useCallback(() => {
    setLabA(config.a.toString());
    setLabB(config.b.toString());
    setActiveMode('LAB');
  }, [config]);

  const handleProcess = useCallback((n: number) => {
    if (calcTimerRef.current) clearTimeout(calcTimerRef.current);
    if (finishTimerRef.current) clearTimeout(finishTimerRef.current);

    setIsProcessing(true);
    setLastInput(n);

    const isAuto = autoRunningRef.current;
    const calcDelay = isAuto ? 320 : 560;
    const finishDelay = isAuto ? 160 : 240;

    calcTimerRef.current = setTimeout(() => {
      calcTimerRef.current = null;
      const currentA = activeMode === 'LAB' ? (parseInt(labA, 10) || 0) : config.a;
      const currentB = activeMode === 'LAB' ? (parseInt(labB, 10) || 0) : config.b;
      const result = currentA * n + currentB;
      setLastResult(result);

      const nextHistory = [...historyRef.current];
      if (!nextHistory.some((h) => h.n === n)) {
        nextHistory.push({ n, result });
      }
      nextHistory.sort((x, y) => x.n - y.n);
      setHistory(nextHistory);
      setHighlightedN(n);

      finishTimerRef.current = setTimeout(() => {
        finishTimerRef.current = null;
        setIsProcessing(false);
      }, finishDelay);
    }, calcDelay);
  }, [activeMode, labA, labB, config]);

  const handleAutoFill = useCallback(() => {
    if (isProcessing || autoQueue.length > 0) return;
    if (activeMode === 'EXPERT') {
      const existingNs = historyRef.current.map((h) => h.n);
      if (existingNs.length === 0 && selectedProblem && selectedProblem.initialPoints.length > 0) {
        setAutoQueue([...selectedProblem.initialPoints]);
        return;
      }
      const forbiddenNs = selectedProblem ? selectedProblem.questions.map((q) => q.n) : [];
      const skipped = buildSkippedValues(existingNs, forbiddenNs, 3);
      if (skipped.length > 0) {
        setAutoQueue(skipped);
      }
      return;
    }
    cancelPendingCalc();
    setHistory([]);
    setHighlightedN(null);
    setLastInput(null);
    setLastResult(null);
    setAutoQueue([0, 1, 2, 3, 4, 5]);
  }, [isProcessing, autoQueue.length, activeMode, selectedProblem, cancelPendingCalc]);

  const expertQuickInputs = useMemo(() => {
    if (!selectedProblem) return [2, 5, 8, 12, 16];
    const base = [...selectedProblem.initialPoints];
    const forbidden = selectedProblem.questions.map((q) => q.n);
    const pool = [1, 3, 5, 6, 8, 9, 11, 13, 14, 16, 17, 19, 21, 23, 25];
    for (const n of pool) {
      if (base.length >= 6) break;
      if (base.includes(n) || forbidden.includes(n)) continue;
      if (base.every((p) => Math.abs(n - p) >= 2)) {
        base.push(n);
      }
    }
    return base.sort((a, b) => a - b);
  }, [selectedProblem]);

  const checkFormula = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (guessA.trim() === '') {
      setFormulaFeedback('Escribe el valor de a (el cambio constante por cada paso en n).');
      playErrorSound();
      return;
    }
    const userA = parseInt(guessA, 10);
    const userB = guessB.trim() === '' ? 0 : parseInt(guessB, 10);

    if (Number.isNaN(userA) || Number.isNaN(userB)) {
      setFormulaFeedback('Usa números enteros para completar a y b.');
      playErrorSound();
      return;
    }

    if (userA === config.a && userB === config.b) {
      setFormulaFeedback(null);
      playSuccessSound();
      if (activeMode === 'EXPERT' && selectedProblem) {
        const questions: ChallengeQuestion[] = selectedProblem.questions.map((q) => ({
          n: q.n,
          expected: config.a * q.n + config.b,
          userAnswer: '',
          label: q.prompt,
          unit: q.unit,
        }));
        setChallengeQuestions(questions);
        setChallengeRowErrors(questions.map(() => false));
      } else {
        const n1 = Math.floor(Math.random() * 12) + 10;
        const n2 = Math.floor(Math.random() * 18) + 24;
        const positions: ChallengeQuestion[] = [n1, n2].map((n) => ({
          n,
          expected: config.a * n + config.b,
          userAnswer: '',
        }));
        setChallengeQuestions(positions);
        setChallengeRowErrors([false, false]);
      }
      setGameState(GameState.CHALLENGING_POSITIONS);
    } else if (userA !== config.a && userB === config.b) {
      setFormulaFeedback(
        activeMode === 'EXPERT'
          ? 'Tu valor inicial b es correcto. Analiza cuánto cambia el resultado entre los puntos de la tabla para ajustar a.'
          : 'Tu valor inicial b es correcto. Revisa la columna Cambio Δ para ajustar a.'
      );
      playErrorSound();
    } else if (userA === config.a && userB !== config.b) {
      setFormulaFeedback('¡Vas muy bien! Tu pendiente a es correcta. Solo falta ajustar el valor inicial b (cuando n = 0).');
      playErrorSound();
    } else {
      setFormulaFeedback('Casi: prueba sustituyendo uno de los valores n de la tabla en tu regla.');
      playErrorSound();
    }
  };

  const handleChallengeSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const rowErrors = challengeQuestions.map(
      (q) => q.userAnswer.trim() === '' || parseInt(q.userAnswer, 10) !== q.expected
    );
    setChallengeRowErrors(rowErrors);

    if (rowErrors.every((err) => !err)) {
      setShowChallengeError(false);
      playSuccessSound();
      if (activeMode === 'EXPERT' && selectedProblem) {
        setSolvedIds((prev) => (prev.includes(selectedProblem.id) ? prev : [...prev, selectedProblem.id]));
      }
      setGameState(GameState.COMPLETED);
    } else {
      setShowChallengeError(true);
      playErrorSound();
    }
  };

  const stepLabValue = (
    setter: React.Dispatch<React.SetStateAction<string>>,
    current: string,
    delta: number,
    min: number,
    max: number
  ) => {
    const val = parseInt(current, 10) || 0;
    const next = Math.max(min, Math.min(max, val + delta));
    setter(next.toString());
  };

  const currentLabA = parseInt(labA, 10) || 0;
  const currentLabB = parseInt(labB, 10) || 0;

  const theme = {
    LAB: {
      text: 'text-emerald-700 dark:text-emerald-400',
      border: 'border-emerald-500 dark:border-emerald-400',
      bg: 'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950',
      soft: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30',
      hex: isDark ? '#34d399' : '#059669',
      label: 'Laboratorio',
      shortDesc: 'Crea y explora tu propia regla',
    },
    NORMAL: {
      text: 'text-blue-700 dark:text-blue-400',
      border: 'border-blue-500 dark:border-blue-400',
      bg: 'bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950',
      soft: 'bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30',
      hex: isDark ? '#60a5fa' : '#2563eb',
      label: 'Misión',
      shortDesc: 'Descubre la regla secreta',
    },
    EXPERT: {
      text: 'text-amber-700 dark:text-amber-400',
      border: 'border-amber-500 dark:border-amber-400',
      bg: 'bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950',
      soft: 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30',
      hex: isDark ? '#fbbf24' : '#d97706',
      label: 'Experto',
      shortDesc: '30 problemas reales con valores salteados',
    },
  }[activeMode];

  const renderDataTable = (rows: SequenceData[], showDelta: boolean) => {
    const isTwoCol = activeMode === 'EXPERT';
    const visibleDelta = !isTwoCol && showDelta;
    const gridColsClass = isTwoCol ? 'grid-cols-2' : visibleDelta ? 'grid-cols-4' : 'grid-cols-3';
    const xColHeader = selectedProblem ? selectedProblem.nLabel : 'n (Eje X)';
    const yColHeader = selectedProblem ? selectedProblem.fnLabel : 'f(n) (Eje Y)';
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50/50 dark:bg-slate-950/40">
        <div
          className={`grid ${gridColsClass} bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs font-bold`}
        >
          <span className="text-center text-red-600 dark:text-rose-400 truncate" title="Eje X">
            {xColHeader}
          </span>
          <span className="text-center text-violet-700 dark:text-violet-400 truncate" title="Eje Y">
            {yColHeader}
          </span>
          {!isTwoCol && (
            <span className="text-center text-slate-700 dark:text-slate-200">Par (x, y)</span>
          )}
          {visibleDelta && (
            <span className="text-center text-slate-600 dark:text-slate-300" title="Diferencia entre términos consecutivos">
              Cambio Δ
            </span>
          )}
        </div>
        <div
          className={`overflow-y-auto ${isProjecting ? 'max-h-[340px]' : 'max-h-[260px]'}`}
          onMouseLeave={() => setHighlightedN(null)}
        >
          {rows.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Introduce valores en la máquina para llenar la tabla.
            </div>
          ) : (
            rows.map((h, idx) => {
              const prev = idx > 0 ? rows[idx - 1] : null;
              const dx = prev !== null ? h.n - prev.n : 0;
              const dy = prev !== null ? h.result - prev.result : 0;
              const deltaText =
                prev === null
                  ? '—'
                  : dx === 1
                  ? dy >= 0
                    ? `+${dy}`
                    : `−${Math.abs(dy)}`
                  : `${dy >= 0 ? `+${dy}` : `−${Math.abs(dy)}`}/${dx}`;
              const deltaTitle =
                prev !== null && dx > 0
                  ? `Cambio en y: ${dy}, cambio en x: ${dx} (cociente: ${Math.round((dy / dx) * 100) / 100})`
                  : undefined;
              const isHighlighted = highlightedN === h.n;
              return (
                <div
                  key={h.n}
                  ref={(el) => {
                    rowRefs.current[h.n] = el;
                  }}
                  onMouseEnter={() => setHighlightedN(h.n)}
                  onClick={() => setHighlightedN((curr) => (curr === h.n ? null : h.n))}
                  className={`animate-fade-row cursor-pointer grid ${gridColsClass} items-center px-3 py-2.5 border-b border-slate-200/70 dark:border-slate-800/70 last:border-0 font-mono tabular-nums transition-colors ${
                    isHighlighted
                      ? 'bg-amber-100/90 dark:bg-amber-500/20 ring-1 ring-inset ring-amber-400 dark:ring-amber-400/70'
                      : idx % 2 === 1
                      ? 'bg-white/70 dark:bg-slate-900/60 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                      : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                  } ${isProjecting ? 'text-base py-3' : 'text-sm'}`}
                >
                  <span className="text-center font-bold text-red-600 dark:text-rose-400">{h.n}</span>
                  <span className="text-center font-bold text-violet-700 dark:text-violet-400">
                    {selectedProblem?.fnUnit === '$' ? `$${h.result}` : h.result}
                  </span>
                  {!isTwoCol && (
                    <span className="text-center font-semibold text-slate-800 dark:text-slate-100">
                      ({h.n}, {h.result})
                    </span>
                  )}
                  {visibleDelta && (
                    <span
                      title={deltaTitle}
                      className="text-center text-xs sm:text-sm text-slate-600 dark:text-slate-400 whitespace-nowrap"
                    >
                      {deltaText}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  const currentExpertIdx = selectedProblem
    ? EXPERT_PROBLEMS.findIndex((p) => p.id === selectedProblem.id)
    : -1;
  const prevExpertProblem =
    currentExpertIdx > 0 ? EXPERT_PROBLEMS[currentExpertIdx - 1] : null;
  const nextExpertProblem =
    currentExpertIdx >= 0 && currentExpertIdx < EXPERT_PROBLEMS.length - 1
      ? EXPERT_PROBLEMS[currentExpertIdx + 1]
      : null;

  const returnToExpertGallery = useCallback(() => {
    cancelPendingCalc();
    setSelectedProblem(null);
    setHistory([]);
    setHighlightedN(null);
    setLastInput(null);
    setLastResult(null);
    setAutoQueue([]);
    setNextNTrigger(null);
    setGuessA('');
    setGuessB('');
    setChallengeQuestions([]);
    setChallengeRowErrors([]);
    setFormulaFeedback(null);
    setShowChallengeError(false);
    setShowHint(false);
    setGameState(GameState.IDLE);
    setFitTrigger((t) => t + 1);
  }, [cancelPendingCalc]);

  const handleSelectMode = useCallback(
    (mode: Mode) => {
      setIsMenuOpen(false);
      if (mode === activeMode) {
        if (mode === 'EXPERT' && selectedProblem) {
          returnToExpertGallery();
        }
        return;
      }
      setActiveMode(mode);
    },
    [activeMode, selectedProblem, returnToExpertGallery]
  );

  return (
    <div className={`min-h-screen w-full flex flex-col transition-colors duration-200 ${isProjecting ? 'bg-white dark:bg-slate-950' : ''}`}>
      {/* Slide-out Options Drawer */}
      {isMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-40"
          onClick={() => setIsMenuOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        aria-label="Menú de opciones"
        className={`fixed top-0 left-0 h-full w-72 max-w-[85vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 z-50 transform transition-transform duration-200 ease-out shadow-2xl flex flex-col p-6 ${
          isMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Opciones</h2>
          <button
            type="button"
            onClick={() => setIsMenuOpen(false)}
            aria-label="Cerrar menú"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Modo de actividad</p>
          {([
            { id: 'LAB' as Mode, name: 'Laboratorio', desc: 'Experimenta con cualquier regla', icon: FlaskConical },
            { id: 'NORMAL' as Mode, name: 'Misión', desc: 'Adivina la regla sin límite de pruebas', icon: Compass },
            { id: 'EXPERT' as Mode, name: 'Experto', desc: '30 problemas reales salteados', icon: Award },
          ]).map((item) => {
            const Icon = item.icon;
            const isActive = activeMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectMode(item.id)}
                className={`w-full p-3 rounded-xl border text-left flex items-start gap-3 transition-colors ${
                  isActive
                    ? `${theme.soft} ${theme.text} border-current`
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-5 h-5 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="font-display font-semibold text-sm flex items-center justify-between">
                    <span>{item.name}</span>
                    {isActive && <Check className="w-4 h-4 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Clase y pantalla</p>
          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className="w-full py-2.5 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between transition-colors"
          >
            <span className="flex items-center gap-2">
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              Efectos de sonido
            </span>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {soundEnabled ? 'Activo' : 'Silencio'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => changeStyle()}
            disabled={isGeneratingImg}
            className="w-full py-2.5 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <Palette className="w-4 h-4 shrink-0" />
            <span>{isGeneratingImg ? 'Generando estilo...' : 'Nuevo estilo visual'}</span>
          </button>
          {styleError && (
            <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/30 rounded-xl p-3">
              {styleError}
            </p>
          )}
        </div>

        <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <button
            type="button"
            onClick={() => {
              setIsMenuOpen(false);
              setIsManualOpen(true);
            }}
            className="w-full py-2.5 px-3.5 rounded-xl border border-blue-200 dark:border-blue-500/40 bg-blue-50 dark:bg-blue-500/10 text-sm font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-500/20 flex items-center gap-2 transition-colors"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Instructivo de uso</span>
          </button>
          <a
            href="https://www.youtube.com/watch?v=UZk2FFHuBhs"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Ver video guía</span>
          </a>
        </div>
      </aside>

      {/* Top Navigation Bar */}
      <header className={`sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md transition-colors ${isProjecting ? 'px-4 sm:px-6' : 'px-4 sm:px-6 lg:px-8'}`}>
        <div className={`mx-auto flex items-center justify-between gap-4 sm:gap-8 h-16 ${isProjecting ? 'max-w-none' : 'max-w-7xl'}`}>
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              aria-label="Abrir menú de opciones"
              className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display font-bold text-base sm:text-xl tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 truncate">
              Laboratorio de Sucesiones
            </h1>
          </div>

          <nav aria-label="Modos de juego" className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 shrink-0">
            {([
              { id: 'LAB' as Mode, label: 'Laboratorio' },
              { id: 'NORMAL' as Mode, label: 'Misión' },
              { id: 'EXPERT' as Mode, label: 'Experto' },
            ]).map((item) => {
              const active = activeMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectMode(item.id)}
                  className={`px-3.5 py-1.5 text-sm font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    active
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {activeMode === 'NORMAL' && (
              <button
                type="button"
                onClick={startNewGame}
                title="Generar una nueva misión aleatoria al instante"
                aria-label="Generar una nueva misión"
                className="h-10 px-2.5 sm:px-3.5 rounded-xl border border-blue-300 dark:border-blue-500/50 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-500/25 font-semibold text-xs sm:text-sm flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <Shuffle className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Nueva misión</span>
                <span className="sm:hidden">Nueva</span>
              </button>
            )}
            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={isDark ? 'Modo oscuro activo (clic para modo claro)' : 'Modo claro activo (clic para modo oscuro)'}
              onClick={() => setIsDark((prev) => !prev)}
              className="relative inline-flex items-center h-10 w-[72px] rounded-full border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-1 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span className="sr-only">{isDark ? 'Modo oscuro' : 'Modo claro'}</span>
              <span
                aria-hidden="true"
                className={`absolute top-1 left-1 w-8 h-8 rounded-full bg-white dark:bg-slate-950 shadow-sm border border-slate-200 dark:border-slate-700 transition-transform duration-200 ease-out flex items-center justify-center ${
                  isDark ? 'translate-x-8' : 'translate-x-0'
                }`}
              />
              <span className="relative z-10 w-8 h-8 flex items-center justify-center">
                <Sun className={`w-4 h-4 transition-colors ${!isDark ? 'text-amber-500' : 'text-slate-400'}`} />
              </span>
              <span className="relative z-10 w-8 h-8 flex items-center justify-center">
                <Moon className={`w-4 h-4 transition-colors ${isDark ? 'text-sky-400' : 'text-slate-400'}`} />
              </span>
            </button>

            <button
              type="button"
              onClick={toggleProjecting}
              className={`h-10 px-3.5 sm:px-4 rounded-xl font-semibold text-sm flex items-center gap-2 transition-all whitespace-nowrap shrink-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                isProjecting
                  ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200'
                  : 'bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400'
              }`}
            >
              {isProjecting ? (
                <>
                  <Minimize2 className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Salir</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Proyectar</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={`flex-1 w-full mx-auto ${isProjecting ? 'max-w-none px-4 sm:px-6 py-4 sm:py-5' : 'max-w-7xl px-4 sm:px-6 lg:px-8 py-6'}`}>
        {/* Mobile mode switcher */}
        <div className="md:hidden mb-4 flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/90">
          {([
            { id: 'LAB' as Mode, label: 'Laboratorio' },
            { id: 'NORMAL' as Mode, label: 'Misión' },
            { id: 'EXPERT' as Mode, label: 'Experto' },
          ]).map((item) => {
            const active = activeMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectMode(item.id)}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Context strip */}
        {!isProjecting && (
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div className="flex flex-wrap items-baseline gap-2 text-sm text-slate-600 dark:text-slate-400">
              <span className={`font-display font-bold ${theme.text}`}>{theme.label}</span>
              <span aria-hidden="true">·</span>
              <span>{theme.shortDesc}</span>
            </div>
            {activeMode === 'EXPERT' ? (
              <div className="flex items-center gap-3">
                {selectedProblem && (
                  <button
                    type="button"
                    onClick={returnToExpertGallery}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors whitespace-nowrap"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Cambiar problema
                  </button>
                )}
                <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                  Resueltos: {solvedIds.length} / {EXPERT_PROBLEMS.length}
                </span>
              </div>
            ) : activeMode === 'NORMAL' && gameState !== GameState.IDLE ? (
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                Misión #{missionNumber} · Muestras: {history.length}
              </span>
            ) : (
              gameState !== GameState.IDLE && (
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  Muestras: {history.length}
                </span>
              )
            )}
          </div>
        )}

        {/* EXPERT PROBLEM GALLERY (30 Real-World Problems with skipped x values) */}
        {activeMode === 'EXPERT' && gameState === GameState.IDLE ? (
          <section className="space-y-5 animate-fade-row">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className={`font-display font-bold tracking-tight text-slate-900 dark:text-white ${isProjecting ? 'text-3xl' : 'text-2xl'}`}>
                    30 problemas reales con sucesiones aritméticas
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
                    Los valores de <span className="font-mono font-semibold text-red-600 dark:text-rose-400">x (n)</span> aparecen salteados. Analiza la tabla y los puntos unidos en la gráfica para deducir <span className="font-mono font-semibold">f(n) = an + b</span> por tu cuenta.
                  </p>
                </div>
                <div className="sm:w-56 shrink-0">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    <span>Progreso</span>
                    <span className="font-mono tabular-nums">{solvedIds.length} de {EXPERT_PROBLEMS.length}</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all duration-300"
                      style={{ width: `${(solvedIds.length / EXPERT_PROBLEMS.length) * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Filters + Search + Random Problem button */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90">
                  {(['TODOS', 'Básico', 'Intermedio', 'Reto'] as const).map((level) => {
                    const active = expertDifficulty === level;
                    const count =
                      level === 'TODOS'
                        ? EXPERT_PROBLEMS.length
                        : EXPERT_PROBLEMS.filter((p) => p.difficulty === level).length;
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setExpertDifficulty(level)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {level === 'TODOS' ? `Todos (${count})` : `${level} (${count})`}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
                  <div className="relative flex-1 sm:w-56 min-w-[160px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={expertSearch}
                      onChange={(e) => setExpertSearch(e.target.value)}
                      placeholder="Buscar problema..."
                      aria-label="Buscar problema"
                      className="w-full h-9 pl-9 pr-3 text-xs sm:text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const unsolved = EXPERT_PROBLEMS.filter((p) => !solvedIds.includes(p.id));
                      const pool = unsolved.length > 0 ? unsolved : EXPERT_PROBLEMS;
                      const picked = pool[Math.floor(Math.random() * pool.length)];
                      openExpertProblem(picked);
                    }}
                    className={`h-9 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-[0.98] ${theme.bg}`}
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Aleatorio</span>
                  </button>
                </div>
              </div>
            </div>

            {(() => {
              const q = expertSearch.trim().toLowerCase();
              const filtered = EXPERT_PROBLEMS.filter((p) => {
                const matchDiff = expertDifficulty === 'TODOS' || p.difficulty === expertDifficulty;
                const matchQuery =
                  !q ||
                  p.title.toLowerCase().includes(q) ||
                  p.category.toLowerCase().includes(q) ||
                  p.story.toLowerCase().includes(q) ||
                  p.number.toString() === q;
                return matchDiff && matchQuery;
              });

              if (filtered.length === 0) {
                return (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    No se encontraron problemas que coincidan con tu búsqueda.
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 items-stretch">
                  {filtered.map((problem) => {
                    const isSolved = solvedIds.includes(problem.id);
                    return (
                      <button
                        key={problem.id}
                        type="button"
                        onClick={() => openExpertProblem(problem)}
                        className="group text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500/70 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                      >
                        <div className="relative aspect-video w-full overflow-hidden">
                          <ExpertProblemVisual problem={problem} className="w-full h-full group-hover:scale-[1.03] transition-transform duration-300" />
                        </div>
                        <div className="p-4 flex-1 flex flex-col">
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                            <span className="truncate">
                              {problem.number}. {problem.category}
                            </span>
                            {isSolved ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Listo
                              </span>
                            ) : (
                              <span className="shrink-0 font-medium text-amber-700 dark:text-amber-400">
                                {problem.difficulty}
                              </span>
                            )}
                          </div>
                          <h3 className="font-display font-bold text-base text-slate-900 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors leading-snug">
                            {problem.title}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 line-clamp-2 flex-1 leading-relaxed">
                            {problem.story}
                          </p>
                          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                            <span className="font-mono text-[11px] tabular-nums text-red-600 dark:text-rose-400">
                              n: {problem.initialPoints.join(', ')}
                            </span>
                            <span className="inline-flex items-center gap-0.5 font-semibold text-amber-700 dark:text-amber-400 shrink-0">
                              {isSolved ? 'Repetir' : 'Abrir'}
                              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })()}
          </section>
        ) : gameState === GameState.IDLE ? (
          /* NORMAL MODE WELCOME */
          <section className="max-w-2xl mx-auto my-8 sm:my-14 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 sm:p-12 shadow-sm text-center animate-fade-row">
            <div className={`w-16 h-16 mx-auto rounded-2xl border flex items-center justify-center mb-6 ${theme.soft} ${theme.text}`}>
              <Compass className="w-8 h-8" />
            </div>
            <h2 className={`font-display font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance] ${isProjecting ? 'text-4xl' : 'text-2xl sm:text-3xl'}`}>
              Encuentra la regla secreta
            </h2>
            <p className={`text-slate-600 dark:text-slate-400 max-w-md mx-auto mt-3 leading-relaxed ${isProjecting ? 'text-lg' : 'text-base'}`}>
              Introduce los valores de <span className="font-mono font-semibold">n</span> que necesites, observa las salidas en la tabla y el plano cartesiano, y descubre la fórmula <span className="font-mono font-semibold">f(n) = an + b</span>.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={startNewGame}
                className={`px-8 py-3.5 rounded-xl font-semibold text-base transition-all active:scale-[0.98] shadow-sm ${theme.bg}`}
              >
                Iniciar reto
              </button>
              <button
                type="button"
                onClick={() => setActiveMode('LAB')}
                className="px-6 py-3.5 rounded-xl font-semibold text-base border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Ir al Laboratorio
              </button>
            </div>
          </section>
        ) : (
          /* ACTIVE WORKSPACE (Lab / Misión / Selected Expert Problem) */
          <div className="space-y-5">
            {/* Expert Problem Banner with Image + Story */}
            {activeMode === 'EXPERT' && selectedProblem && (
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm animate-fade-row">
                <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
                  <div className="md:col-span-5 lg:col-span-4 aspect-video md:aspect-auto min-h-[190px]">
                    <ExpertProblemVisual problem={selectedProblem} className="w-full h-full" />
                  </div>
                  <div className="md:col-span-7 lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={returnToExpertGallery}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors whitespace-nowrap"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            Ver los 30 problemas
                          </button>
                          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 overflow-hidden">
                            <button
                              type="button"
                              disabled={!prevExpertProblem}
                              onClick={() => prevExpertProblem && openExpertProblem(prevExpertProblem)}
                              title={prevExpertProblem ? `Anterior: ${prevExpertProblem.title}` : 'Primer problema'}
                              className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                            >
                              ← Anterior
                            </button>
                            <button
                              type="button"
                              disabled={!nextExpertProblem}
                              onClick={() => nextExpertProblem && openExpertProblem(nextExpertProblem)}
                              title={nextExpertProblem ? `Siguiente: ${nextExpertProblem.title}` : 'Último problema'}
                              className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 border-l border-slate-200 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-35 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                            >
                              Siguiente →
                            </button>
                          </div>
                        </div>
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          Problema {selectedProblem.number} de {EXPERT_PROBLEMS.length} · {selectedProblem.category} · {selectedProblem.difficulty}
                        </span>
                      </div>
                      <h2 className={`font-display font-bold tracking-tight text-slate-900 dark:text-white ${isProjecting ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'}`}>
                        {selectedProblem.title}
                      </h2>
                      <p className={`text-slate-700 dark:text-slate-300 mt-2 leading-relaxed ${isProjecting ? 'text-base sm:text-lg' : 'text-sm sm:text-base'}`}>
                        {selectedProblem.story}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-medium pt-3 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-red-600 dark:text-rose-400">
                        Eje X: <strong className="font-semibold">{selectedProblem.nLabel}</strong>
                      </span>
                      <span className="text-violet-700 dark:text-violet-400">
                        Eje Y: <strong className="font-semibold">{selectedProblem.fnLabel}</strong>
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        Usa la máquina o Auto llenar salteado para mostrar los datos.
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
              {/* Left / Interactive Stage: Machine + GeoGebra-style Cartesian Plane */}
              <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-5">
                <MachineUI
                  onProcess={handleProcess}
                  onAutoFill={handleAutoFill}
                  isProcessing={isProcessing}
                  machineImage={machineImage}
                  lastInput={lastInput}
                  lastResult={lastResult}
                  currentConfig={activeMode === 'LAB' ? { a: currentLabA, b: currentLabB } : config}
                  mode={activeMode}
                  externalTriggerN={nextNTrigger}
                  isAutoRunning={autoQueue.length > 0}
                  isProjecting={isProjecting}
                  soundEnabled={soundEnabled}
                  resetCounter={resetCounter}
                  quickInputs={activeMode === 'EXPERT' ? expertQuickInputs : undefined}
                  autoFillLabel={activeMode === 'EXPERT' ? 'Auto llenar salteado' : 'Auto llenar 0–5'}
                />

                <SequenceChart
                  data={history}
                  color={theme.hex}
                  isDark={isDark}
                  isProjecting={isProjecting}
                  showSlopeHint={activeMode === 'LAB' || gameState === GameState.COMPLETED || gameState === GameState.CHALLENGING_POSITIONS}
                  slope={activeMode === 'LAB' ? currentLabA : config.a}
                  intercept={activeMode === 'LAB' ? currentLabB : config.b}
                  xLabel={selectedProblem ? selectedProblem.nLabel : 'n'}
                  yLabel={selectedProblem ? selectedProblem.fnLabel : 'f(n)'}
                  xUnit={selectedProblem ? selectedProblem.nUnit : ''}
                  yUnit={selectedProblem ? selectedProblem.fnUnit : ''}
                  highlightedN={highlightedN}
                  onHighlightN={setHighlightedN}
                  fitTrigger={fitTrigger}
                  hideSlopeTools={activeMode === 'EXPERT'}
                />
              </div>

              {/* Right / Control, Rule & Data Deck */}
              <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-5">
                {gameState === GameState.EXPERIMENTING && (
                  <section className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5 ${isProjecting ? 'p-5 sm:p-6' : 'p-4 sm:p-5'}`}>
                    <div>
                      <div className="flex items-baseline justify-between gap-2 mb-3">
                        <h2 className={`font-display font-bold tracking-tight text-slate-900 dark:text-white ${isProjecting ? 'text-2xl' : 'text-lg'}`}>
                          Regla de la sucesión
                        </h2>
                        <span className={`font-mono font-bold tabular-nums ${theme.text} ${isProjecting ? 'text-lg' : 'text-sm'}`}>
                          {formatFormulaText(currentLabA, currentLabB)}
                        </span>
                      </div>

                      <div className="space-y-2 py-3 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="lab-a-input" className={`font-medium text-slate-700 dark:text-slate-200 ${isProjecting ? 'text-base' : 'text-sm'}`}>
                            Diferencia o pendiente (<span className="font-mono font-bold">a</span>)
                          </label>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label="Disminuir a"
                              onClick={() => stepLabValue(setLabA, labA, -1, -10, 10)}
                              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              id="lab-a-input"
                              type="number"
                              value={labA}
                              onChange={(e) => setLabA(e.target.value)}
                              className="w-14 h-8 text-center font-mono font-bold tabular-nums text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                            <button
                              type="button"
                              aria-label="Aumentar a"
                              onClick={() => stepLabValue(setLabA, labA, 1, -10, 10)}
                              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-10}
                          max={10}
                          step={1}
                          value={Math.max(-10, Math.min(10, currentLabA))}
                          onChange={(e) => setLabA(e.target.value)}
                          aria-label="Deslizador para el valor de a"
                          className="w-full accent-emerald-600 dark:accent-emerald-400 cursor-pointer"
                        />
                      </div>

                      <div className="space-y-2 py-3 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="lab-b-input" className={`font-medium text-slate-700 dark:text-slate-200 ${isProjecting ? 'text-base' : 'text-sm'}`}>
                            Valor inicial en n = 0 (<span className="font-mono font-bold">b</span>)
                          </label>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label="Disminuir b"
                              onClick={() => stepLabValue(setLabB, labB, -1, -20, 20)}
                              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              id="lab-b-input"
                              type="number"
                              value={labB}
                              onChange={(e) => setLabB(e.target.value)}
                              className="w-14 h-8 text-center font-mono font-bold tabular-nums text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                            <button
                              type="button"
                              aria-label="Aumentar b"
                              onClick={() => stepLabValue(setLabB, labB, 1, -20, 20)}
                              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={-20}
                          max={20}
                          step={1}
                          value={Math.max(-20, Math.min(20, currentLabB))}
                          onChange={(e) => setLabB(e.target.value)}
                          aria-label="Deslizador para el valor de b"
                          className="w-full accent-emerald-600 dark:accent-emerald-400 cursor-pointer"
                        />
                      </div>

                      <p className={`text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-xl px-3.5 py-2.5 leading-relaxed ${isProjecting ? 'text-sm' : 'text-xs'}`}>
                        Por cada <span className="font-mono font-semibold text-red-600 dark:text-rose-400">+1</span> en <span className="font-mono font-semibold text-red-600 dark:text-rose-400">n</span>, el valor en{' '}
                        <span className="font-mono font-semibold text-violet-700 dark:text-violet-400">f(n)</span>{' '}
                        {currentLabA > 0
                          ? `aumenta ${currentLabA}`
                          : currentLabA < 0
                          ? `disminuye ${Math.abs(currentLabA)}`
                          : 'se mantiene constante'}
                        . En <span className="font-mono font-semibold">n = 0</span>, corta el eje Y en <span className="font-mono font-semibold text-violet-700 dark:text-violet-400">{currentLabB}</span>.
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">Ejemplos:</span>
                        {LAB_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                              setLabA(preset.a.toString());
                              setLabB(preset.b.toString());
                            }}
                            className="px-2.5 py-1 rounded-lg font-mono text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className={`font-display font-bold text-slate-900 dark:text-white ${isProjecting ? 'text-xl' : 'text-base'}`}>
                          Tabla de valores
                        </h3>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              cancelPendingCalc();
                              setAutoQueue([]);
                              setNextNTrigger(null);
                              setHistory([]);
                              setHighlightedN(null);
                              setLastInput(null);
                              setLastResult(null);
                            }}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Limpiar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              cancelPendingCalc();
                              setAutoQueue([]);
                              setNextNTrigger(null);
                              setLabA('2');
                              setLabB('5');
                              setHistory([]);
                              setHighlightedN(null);
                              setLastInput(null);
                              setLastResult(null);
                            }}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Reiniciar
                          </button>
                        </div>
                      </div>
                      {renderDataTable(history, true)}
                    </div>
                  </section>
                )}

                {gameState === GameState.EXPLORING && (
                  <section className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5 ${isProjecting ? 'p-5 sm:p-6' : 'p-4 sm:p-5'}`}>
                    <form onSubmit={checkFormula} className="space-y-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <h2 className={`font-display font-bold tracking-tight text-slate-900 dark:text-white ${isProjecting ? 'text-2xl' : 'text-lg'}`}>
                          {activeMode === 'EXPERT' ? 'Paso 1: Escribe la regla' : 'Escribe la regla'}
                        </h2>
                        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {history.length} muestras
                        </span>
                      </div>

                      <div
                        className={`rounded-2xl border p-4 transition-all ${
                          formulaFeedback
                            ? 'border-amber-400 dark:border-amber-500 bg-amber-50/50 dark:bg-amber-950/20 animate-shake'
                            : theme.soft
                        }`}
                      >
                        <p className={`text-xs font-medium mb-3 text-center ${formulaFeedback ? 'text-amber-800 dark:text-amber-300' : 'text-slate-600 dark:text-slate-300'}`}>
                          Completa los valores de <span className="font-mono font-bold">a</span> y <span className="font-mono font-bold">b</span>
                        </p>

                        <div className="flex items-center justify-center gap-2 sm:gap-2.5">
                          <span className={`font-mono font-bold ${theme.text} ${isProjecting ? 'text-2xl' : 'text-xl'}`}>f(n) =</span>
                          <input
                            type="number"
                            value={guessA}
                            onChange={(e) => {
                              setGuessA(e.target.value);
                              setFormulaFeedback(null);
                            }}
                            placeholder="a"
                            aria-label="Valor de a"
                            className={`text-center font-mono font-bold tabular-nums rounded-xl border-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                              isProjecting ? 'w-20 h-14 text-2xl' : 'w-16 h-12 text-xl'
                            } ${formulaFeedback ? 'border-amber-500' : 'border-slate-300 dark:border-slate-600'}`}
                          />
                          <span className={`font-mono font-bold text-slate-600 dark:text-slate-300 ${isProjecting ? 'text-2xl' : 'text-xl'}`}>n +</span>
                          <input
                            type="number"
                            value={guessB}
                            onChange={(e) => {
                              setGuessB(e.target.value);
                              setFormulaFeedback(null);
                            }}
                            placeholder="b"
                            aria-label="Valor de b"
                            className={`text-center font-mono font-bold tabular-nums rounded-xl border-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                              isProjecting ? 'w-20 h-14 text-2xl' : 'w-16 h-12 text-xl'
                            } ${formulaFeedback ? 'border-amber-500' : 'border-slate-300 dark:border-slate-600'}`}
                          />
                        </div>

                        {formulaFeedback && (
                          <div className="mt-3 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300 leading-snug">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{formulaFeedback}</span>
                          </div>
                        )}
                      </div>

                      <button
                        type="submit"
                        className={`w-full py-3 rounded-xl font-semibold text-sm transition-all active:scale-[0.98] ${theme.bg} ${isProjecting ? 'text-base py-3.5' : ''}`}
                      >
                        Comprobar regla
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowHint((prev) => !prev)}
                        className="w-full py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        <span>{showHint ? 'Ocultar pista' : 'Ver una pista'}</span>
                      </button>

                      {showHint && (
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 p-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                          {selectedProblem
                            ? selectedProblem.hint
                            : history.length < 2
                            ? 'Prueba dos números seguidos (por ejemplo n = 0 y n = 1). El valor en n = 0 te dice b directamente.'
                            : 'Fíjate en la columna Cambio Δ: ese número constante es a. Luego evalúa en n = 0 para encontrar b.'}
                        </div>
                      )}
                    </form>

                    <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className={`font-display font-bold text-slate-900 dark:text-white ${isProjecting ? 'text-xl' : 'text-base'}`}>
                          Tabla de valores
                        </h3>
                        <button
                          type="button"
                          onClick={startNewGame}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          {activeMode === 'EXPERT' ? (
                            <>
                              <RotateCcw className="w-3.5 h-3.5" />
                              Reiniciar
                            </>
                          ) : (
                            <>
                              <Shuffle className="w-3.5 h-3.5" />
                              Nueva misión
                            </>
                          )}
                        </button>
                      </div>
                      {renderDataTable(history, true)}
                    </div>
                  </section>
                )}

                {gameState === GameState.CHALLENGING_POSITIONS && (
                  <section className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5 ${isProjecting ? 'p-5 sm:p-6' : 'p-4 sm:p-5'}`}>
                    <form onSubmit={handleChallengeSubmit} className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className={`text-xs font-semibold ${theme.text} flex items-center gap-1.5`}>
                            <Check className="w-4 h-4 shrink-0" />
                            ¡Regla correcta: {formatFormulaText(config.a, config.b)}!
                          </p>
                          {activeMode === 'NORMAL' && (
                            <button
                              type="button"
                              onClick={startNewGame}
                              className="px-2.5 py-1 rounded-lg border border-blue-300 dark:border-blue-500/40 bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-500/20 text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                            >
                              <Shuffle className="w-3.5 h-3.5" />
                              Nueva misión
                            </button>
                          )}
                        </div>
                        <h2 className={`font-display font-bold tracking-tight text-slate-900 dark:text-white mt-1 ${isProjecting ? 'text-2xl' : 'text-xl'}`}>
                          {activeMode === 'EXPERT' ? 'Paso 2: Responde el problema' : 'Fase de predicción'}
                        </h2>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                          Sustituye <span className="font-mono font-semibold text-red-600 dark:text-rose-400">n</span> en tu fórmula para calcular cada respuesta.
                        </p>
                      </div>

                      <div className="space-y-3">
                        {challengeQuestions.map((q, i) => {
                          const hasError = challengeRowErrors[i];
                          return (
                            <div
                              key={q.n}
                              className={`rounded-xl border p-3.5 transition-colors ${
                                hasError
                                  ? 'border-amber-500 bg-amber-50/60 dark:bg-amber-950/20'
                                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40'
                              }`}
                            >
                              <div className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 mb-2.5">
                                {q.label ? (
                                  q.label
                                ) : (
                                  <span>
                                    Calcula el resultado para <span className="font-mono font-bold text-red-600 dark:text-rose-400">n = {q.n}</span>
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2.5">
                                <span className="font-mono text-sm font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap inline-flex items-center">
                                  <span>f(</span>
                                  <span className="inline-flex items-center justify-center rounded-md bg-rose-600 text-white dark:bg-rose-500 font-extrabold px-1.5 py-0.5 mx-0.5 text-xs leading-none">
                                    {q.n}
                                  </span>
                                  <span>) =</span>
                                </span>
                                {q.unit === '$' && (
                                  <span className="font-mono text-sm font-bold text-slate-500">$</span>
                                )}
                                <input
                                  type="number"
                                  value={q.userAnswer}
                                  onChange={(e) => {
                                    const next = challengeQuestions.map((item, idx) =>
                                      idx === i ? { ...item, userAnswer: e.target.value } : item
                                    );
                                    setChallengeQuestions(next);
                                    setShowChallengeError(false);
                                    setChallengeRowErrors((prev) => prev.map((err, idx) => (idx === i ? false : err)));
                                  }}
                                  placeholder="?"
                                  aria-label={`Respuesta para n igual a ${q.n}`}
                                  className={`flex-1 min-w-0 text-center font-mono font-bold tabular-nums rounded-lg border-2 py-2 px-3 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                    hasError ? 'border-amber-500' : 'border-slate-300 dark:border-slate-600'
                                  } ${isProjecting ? 'text-lg' : 'text-sm'}`}
                                />
                                {q.unit && q.unit !== '$' && (
                                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                                    {q.unit}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {showChallengeError && (
                        <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/30 rounded-xl p-3">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>
                            Revisa las respuestas marcadas sustituyendo en <span className="font-mono font-semibold">{formatFormulaText(config.a, config.b)}</span>.
                          </span>
                        </div>
                      )}

                      <button
                        type="submit"
                        className={`w-full py-3.5 rounded-xl font-semibold text-sm transition-all active:scale-[0.98] ${theme.bg} ${isProjecting ? 'text-base' : ''}`}
                      >
                        Verificar respuestas
                      </button>
                    </form>
                  </section>
                )}

                {gameState === GameState.COMPLETED && (
                  <section className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm text-center space-y-5 animate-fade-row ${isProjecting ? 'p-7' : 'p-6'}`}>
                    <div className={`w-16 h-16 mx-auto rounded-2xl border flex items-center justify-center ${theme.soft} ${theme.text}`}>
                      <Trophy className="w-8 h-8" />
                    </div>
                    <div>
                      <h2 className={`font-display font-bold text-slate-900 dark:text-white ${isProjecting ? 'text-3xl' : 'text-2xl'}`}>
                        ¡Excelente trabajo!
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                        {selectedProblem ? selectedProblem.explanation : 'Descubriste y comprobaste la regla de la sucesión:'}
                      </p>
                      <p className={`font-mono font-bold tabular-nums mt-3 ${theme.text} ${isProjecting ? 'text-3xl' : 'text-2xl'}`}>
                        {formatFormulaText(config.a, config.b)}
                      </p>
                    </div>

                    {challengeQuestions.length > 0 && (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-3 space-y-1.5 text-sm font-mono tabular-nums">
                        {challengeQuestions.map((q) => (
                          <div key={q.n} className="flex items-center justify-between text-slate-700 dark:text-slate-200">
                            <span className="inline-flex items-center">
                              <span>f(</span>
                              <span className="inline-flex items-center justify-center rounded-md bg-rose-600 text-white dark:bg-rose-500 font-extrabold px-1.5 py-0.5 mx-0.5 text-xs leading-none">
                                {q.n}
                              </span>
                              <span>) = {q.unit === '$' ? `$${q.expected}` : `${q.expected}${q.unit ? ` ${q.unit}` : ''}`}</span>
                            </span>
                            <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 text-xs font-sans font-semibold">
                              <Check className="w-3.5 h-3.5" /> Correcto
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-col gap-2.5 pt-2">
                      {activeMode === 'EXPERT' && nextExpertProblem ? (
                        <button
                          type="button"
                          onClick={() => openExpertProblem(nextExpertProblem)}
                          className={`w-full py-3 rounded-xl font-semibold text-sm transition-all active:scale-[0.98] ${theme.bg}`}
                        >
                          Siguiente problema: {nextExpertProblem.title}
                        </button>
                      ) : activeMode === 'EXPERT' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProblem(null);
                            setGameState(GameState.IDLE);
                          }}
                          className={`w-full py-3 rounded-xl font-semibold text-sm transition-all active:scale-[0.98] ${theme.bg}`}
                        >
                          Ver los 30 problemas
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={startNewGame}
                          className={`w-full py-3 rounded-xl font-semibold text-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${theme.bg}`}
                        >
                          <Shuffle className="w-4 h-4" />
                          Nueva misión
                        </button>
                      )}
                      {activeMode === 'EXPERT' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProblem(null);
                            setGameState(GameState.IDLE);
                          }}
                          className="w-full py-2.5 rounded-xl font-semibold text-sm border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                        >
                          Volver a la lista de problemas
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={openCurrentInLab}
                        className="w-full py-2.5 rounded-xl font-semibold text-sm border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                      >
                        Abrir esta regla en Laboratorio
                      </button>
                    </div>
                  </section>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {!isProjecting && (
        <footer className="mt-auto border-t border-slate-200/80 dark:border-slate-800/80 py-5 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
          Laboratorio de Sucesiones · Práctica interactiva de sucesiones aritméticas para 2° y 3° de secundaria
        </footer>
      )}

      <ExecutiveManualModal isOpen={isManualOpen} onClose={() => setIsManualOpen(false)} />
    </div>
  );
};

export default App;
