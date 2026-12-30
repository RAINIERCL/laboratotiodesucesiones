import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ArrowRight, Cog, Play, Sparkles, Lock, HelpCircle } from 'lucide-react';
import { SequenceConfig } from '../types';

type Mode = 'LAB' | 'NORMAL' | 'EXPERT';

interface MachineUIProps {
  onProcess: (n: number) => void;
  onAutoFill?: () => void;
  isProcessing: boolean;
  machineImage?: string;
  lastInput?: number | null;
  lastResult?: number | null;
  fixedN?: number | null;
  isExpert?: boolean;
  isLocked?: boolean;
  currentConfig?: SequenceConfig;
  mode: Mode;
  externalTriggerN?: number | null;
  isAutoRunning?: boolean;
  isProjecting?: boolean;
  soundEnabled?: boolean;
  resetCounter?: number;
  quickInputs?: number[];
  autoFillLabel?: string;
}

type AnimationStage = 'IDLE' | 'ENTERING' | 'PROCESSING' | 'EXITING';

const QUICK_INPUTS = [-1, 0, 1, 2, 3, 4, 5, 10];

function formatRule(a: number, b: number): string {
  const aPart = a === 0 ? '' : a === 1 ? 'n' : a === -1 ? '−n' : `${a}n`;
  if (a === 0) return `${b}`;
  if (b === 0) return aPart;
  return b > 0 ? `${aPart} + ${b}` : `${aPart} − ${Math.abs(b)}`;
}

const MachineUI: React.FC<MachineUIProps> = ({
  onProcess,
  onAutoFill,
  isProcessing,
  machineImage,
  lastInput,
  lastResult,
  fixedN,
  isExpert,
  isLocked,
  currentConfig,
  mode,
  externalTriggerN,
  isAutoRunning,
  isProjecting = false,
  soundEnabled = true,
  resetCounter = 0,
  quickInputs,
  autoFillLabel,
}) => {
  const [inputValue, setInputValue] = useState<string>('');
  const [stage, setStage] = useState<AnimationStage>('IDLE');
  const [activeNumber, setActiveNumber] = useState<number | null>(null);

  const enterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const waitingForParentRef = useRef<boolean>(false);

  const clearTimers = useCallback(() => {
    if (enterTimerRef.current) {
      clearTimeout(enterTimerRef.current);
      enterTimerRef.current = null;
    }
    if (exitTimerRef.current) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
  }, []);

  // Clean up timers on unmount
  useEffect(() => clearTimers, [clearTimers]);

  // Reset animation cleanly whenever parent resets (mode change, clear, rule change)
  useEffect(() => {
    clearTimers();
    waitingForParentRef.current = false;
    setStage('IDLE');
    setActiveNumber(null);
  }, [resetCounter, mode, clearTimers]);

  const hasFixedN = fixedN !== undefined && fixedN !== null;

  useEffect(() => {
    if (hasFixedN) {
      setInputValue(fixedN.toString());
    } else if (isLocked) {
      setInputValue('');
    } else if (stage === 'IDLE' && !isExpert && (externalTriggerN === null || externalTriggerN === undefined)) {
      setInputValue('');
    }
  }, [fixedN, hasFixedN, stage, isExpert, isLocked, externalTriggerN]);

  const playEntrySound = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(420, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(760, audioCtx.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.25);
    } catch {
      // Audio unavailable
    }
  }, [soundEnabled]);

  const startProcess = useCallback((n: number) => {
    if (isLocked || stage !== 'IDLE' || isProcessing) return;
    clearTimers();
    playEntrySound();
    setActiveNumber(n);
    setInputValue(n.toString());
    setStage('ENTERING');
    waitingForParentRef.current = true;
    const enterDuration = isAutoRunning ? 260 : 380;
    enterTimerRef.current = setTimeout(() => {
      enterTimerRef.current = null;
      setStage('PROCESSING');
      onProcess(n);
    }, enterDuration);
  }, [isLocked, stage, isProcessing, isAutoRunning, clearTimers, onProcess, playEntrySound]);

  // Trigger auto-fill sequence items
  useEffect(() => {
    if (externalTriggerN !== null && externalTriggerN !== undefined && stage === 'IDLE' && !isProcessing) {
      startProcess(externalTriggerN);
    }
  }, [externalTriggerN, stage, isProcessing, startProcess]);

  // Track when parent actually starts processing
  useEffect(() => {
    if (isProcessing) {
      waitingForParentRef.current = false;
    }
  }, [isProcessing]);

  // Transition PROCESSING -> EXITING only after parent finished processing
  useEffect(() => {
    if (stage === 'PROCESSING' && !isProcessing && !waitingForParentRef.current) {
      setStage('EXITING');
    }
  }, [stage, isProcessing]);

  // Dedicated EXITING -> IDLE timer (never cancelled by its own state change!)
  useEffect(() => {
    if (stage !== 'EXITING') return;
    const exitDuration = isAutoRunning ? 320 : 520;
    exitTimerRef.current = setTimeout(() => {
      exitTimerRef.current = null;
      setStage('IDLE');
      setActiveNumber(null);
    }, exitDuration);
    return () => {
      if (exitTimerRef.current) {
        clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, [stage, isAutoRunning]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseInt(inputValue, 10);
    if (!Number.isNaN(n)) {
      startProcess(n);
    }
  };

  const accent = {
    LAB: {
      text: 'text-emerald-700 dark:text-emerald-400',
      bg: 'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950',
      soft: 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30',
      conduit: 'text-emerald-500 dark:text-emerald-400',
      ring: 'border-emerald-500 dark:border-emerald-400',
      token: 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950',
    },
    NORMAL: {
      text: 'text-blue-700 dark:text-blue-400',
      bg: 'bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950',
      soft: 'bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30',
      conduit: 'text-blue-500 dark:text-blue-400',
      ring: 'border-blue-500 dark:border-blue-400',
      token: 'bg-blue-600 text-white dark:bg-blue-400 dark:text-slate-950',
    },
    EXPERT: {
      text: 'text-amber-700 dark:text-amber-400',
      bg: 'bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950',
      soft: 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30',
      conduit: 'text-amber-500 dark:text-amber-400',
      ring: 'border-amber-500 dark:border-amber-400',
      token: 'bg-amber-600 text-white dark:bg-amber-400 dark:text-slate-950',
    },
  }[mode];

  const isBusy = stage !== 'IDLE' || isProcessing;
  const parsedInput = parseInt(inputValue, 10);
  const canSubmit = !isBusy && !isLocked && !isAutoRunning && !Number.isNaN(parsedInput);
  const hasResult = lastResult !== null && lastResult !== undefined;

  const renderProcessorContent = () => {
    if (isLocked) {
      return (
        <div className="flex flex-col items-center justify-center gap-1.5 text-center px-3">
          <Lock className="w-6 h-6 text-slate-500 dark:text-slate-400" />
          <span className="font-display font-semibold text-sm text-slate-700 dark:text-slate-200">
            5 muestras listas
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Ahora deduce la regla
          </span>
        </div>
      );
    }

    if (mode === 'LAB' && currentConfig) {
      const a = currentConfig.a;
      const b = currentConfig.b;
      const renderHighlightedRule = () => {
        if (a === 0) return <span>{b}</span>;
        const nSpan = (
          <span className="text-rose-600 dark:text-rose-400 font-extrabold">n</span>
        );
        const aNode = a === 1 ? nSpan : a === -1 ? <>−{nSpan}</> : <>{a}{nSpan}</>;
        if (b === 0) return aNode;
        return b > 0 ? <>{aNode} + {b}</> : <>{aNode} − {Math.abs(b)}</>;
      };

      const renderSubstitutedPill = (val: number, solid = false) => (
        <span
          className={`inline-flex items-center justify-center rounded-md font-mono font-extrabold tabular-nums leading-none px-1.5 py-0.5 mx-0.5 ${
            solid
              ? 'bg-rose-600 text-white dark:bg-rose-500 dark:text-white shadow-xs'
              : 'bg-rose-100 text-rose-700 border border-rose-300 dark:bg-rose-500/25 dark:text-rose-300 dark:border-rose-400/50'
          }`}
        >
          {val}
        </span>
      );

      if (stage === 'PROCESSING' && activeNumber !== null) {
        const product = a * activeNumber;
        return (
          <div className="flex flex-col items-center justify-center gap-1.5 px-3 text-center animate-fade-row">
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
              <span>Sustituyendo</span>
              <span className="font-mono text-rose-600 dark:text-rose-400 font-bold">n</span>
              <span>=</span>
              {renderSubstitutedPill(activeNumber, true)}
            </span>
            <div className={`font-mono font-bold tabular-nums whitespace-nowrap text-slate-900 dark:text-white flex items-center justify-center ${isProjecting ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'}`}>
              <span>{a}(</span>
              {renderSubstitutedPill(activeNumber, true)}
              <span>) {b >= 0 ? '+' : '−'} {Math.abs(b)}</span>
            </div>
            <span className={`font-mono text-xs sm:text-sm tabular-nums whitespace-nowrap text-slate-600 dark:text-slate-300 ${isProjecting ? 'sm:text-base' : ''}`}>
              = {product} {b >= 0 ? '+' : '−'} {Math.abs(b)}
            </span>
          </div>
        );
      }

      if (machineImage && stage === 'IDLE') {
        return (
          <div className="relative w-full h-full flex items-center justify-center overflow-hidden rounded-2xl">
            <img
              src={machineImage}
              alt="Estilo visual de la máquina"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-25 dark:opacity-35"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 px-3 text-center">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">Regla activa</span>
              <span className={`font-mono font-bold tabular-nums whitespace-nowrap text-slate-900 dark:text-white ${isProjecting ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl xl:text-2xl'}`}>
                f(<span className="text-rose-600 dark:text-rose-400 font-extrabold">n</span>) = {renderHighlightedRule()}
              </span>
              {lastInput !== null && lastInput !== undefined && hasResult && (
                <span className={`font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-100 mt-0.5 whitespace-nowrap inline-flex items-center ${isProjecting ? 'text-sm' : 'text-xs'}`}>
                  <span>f(</span>
                  {renderSubstitutedPill(lastInput, false)}
                  <span>) = {a}(</span>
                  {renderSubstitutedPill(lastInput, false)}
                  <span>) {b >= 0 ? '+' : '−'} {Math.abs(b)} = <strong className="text-emerald-700 dark:text-emerald-400">{lastResult}</strong></span>
                </span>
              )}
            </div>
          </div>
        );
      }

      return (
        <div className="flex flex-col items-center justify-center gap-1 px-4 text-center">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Regla activa
          </span>
          <span className={`font-mono font-bold tabular-nums whitespace-nowrap text-slate-900 dark:text-white ${isProjecting ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl xl:text-2xl'}`}>
            f(<span className="text-rose-600 dark:text-rose-400 font-extrabold">n</span>) = {renderHighlightedRule()}
          </span>
          {lastInput !== null && lastInput !== undefined && hasResult && stage === 'IDLE' && (
            <span className={`font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200 mt-1 whitespace-nowrap inline-flex items-center ${isProjecting ? 'text-sm sm:text-base' : 'text-xs sm:text-[13px]'}`}>
              <span>{a}(</span>
              {renderSubstitutedPill(lastInput, true)}
              <span>) {b >= 0 ? '+' : '−'} {Math.abs(b)} = </span>
              <span className="ml-1 font-extrabold text-emerald-700 dark:text-emerald-400">{lastResult}</span>
            </span>
          )}
        </div>
      );
    }

    if (machineImage && stage !== 'PROCESSING') {
      return (
        <div className="relative w-full h-full flex items-center justify-center overflow-hidden rounded-2xl">
          <img
            src={machineImage}
            alt="Estilo visual de la máquina"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-30 dark:opacity-40"
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
            <span className={`font-mono font-bold whitespace-nowrap text-slate-900 dark:text-white ${isProjecting ? 'text-2xl' : 'text-xl'}`}>
              f(n) = ?
            </span>
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 mt-1">
              Regla secreta
            </span>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center gap-1.5 px-3 text-center">
        {stage === 'PROCESSING' ? (
          <>
            <Cog className={`w-7 h-7 animate-spin ${accent.text}`} />
            <span className={`text-xs font-semibold ${accent.text}`}>
              Calculando...
            </span>
          </>
        ) : (
          <>
            <HelpCircle className={`w-7 h-7 ${accent.text}`} />
            <span className={`font-mono font-bold whitespace-nowrap text-slate-900 dark:text-white ${isProjecting ? 'text-2xl' : 'text-xl'}`}>
              f(n) = ?
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Regla oculta
            </span>
          </>
        )}
      </div>
    );
  };

  return (
    <section
      aria-label="Máquina de funciones"
      className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm transition-colors ${isProjecting ? 'p-5 sm:p-7' : 'p-4 sm:p-6'}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
        <div className="flex items-center gap-2.5">
          <h2 className={`font-display font-bold tracking-tight text-slate-900 dark:text-white ${isProjecting ? 'text-2xl' : 'text-lg sm:text-xl'}`}>
            Máquina de sucesiones
          </h2>
          <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <span className={`hidden sm:inline text-slate-500 dark:text-slate-400 ${isProjecting ? 'text-sm' : 'text-xs'}`}>
            Introduce un número n para ver su resultado f(n)
          </span>
        </div>
        {lastInput !== null && lastInput !== undefined && hasResult && (
          <span className={`font-mono tabular-nums font-semibold ${accent.text} ${isProjecting ? 'text-base' : 'text-xs'}`}>
            Último: ({lastInput}, {lastResult})
          </span>
        )}
      </div>

      {/* Main 3-stage Machine Flow */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-[minmax(120px,1fr)_auto_minmax(190px,1.55fr)_auto_minmax(120px,1fr)] items-center gap-3 sm:gap-4">
        {/* Stage 1: Input */}
        <div className="flex flex-col items-center gap-2.5">
          <label
            htmlFor="machine-input-n"
            className={`font-display font-semibold tracking-tight ${isLocked ? 'text-slate-400' : accent.text} ${isProjecting ? 'text-base' : 'text-sm'}`}
          >
            {isLocked ? 'Entrada cerrada' : hasFixedN ? 'Valor asignado (n)' : 'Entrada (n)'}
          </label>
          <div className="relative w-full max-w-[140px]">
            <input
              id="machine-input-n"
              type="number"
              inputMode="numeric"
              value={inputValue}
              onChange={(e) => !hasFixedN && !isLocked && stage === 'IDLE' && setInputValue(e.target.value)}
              placeholder="?"
              disabled={hasFixedN || isBusy || isLocked}
              className={`w-full text-center font-mono font-bold tabular-nums rounded-2xl border-2 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-4 focus:ring-slate-900/10 dark:focus:ring-white/10 transition-all disabled:opacity-75 ${
                isProjecting ? 'h-20 text-4xl' : 'h-16 text-3xl'
              } ${
                isLocked
                  ? 'border-slate-200 dark:border-slate-800'
                  : accent.soft
              }`}
            />
            {stage === 'ENTERING' && activeNumber !== null && (
              <div
                aria-hidden="true"
                className={`pointer-events-none hidden md:flex absolute left-1/2 top-1/2 -ml-6 -mt-6 w-12 h-12 rounded-full items-center justify-center font-mono font-bold text-lg shadow-lg z-20 animate-token-enter ${accent.token}`}
              >
                {activeNumber}
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={!canSubmit}
            className={`w-full max-w-[140px] flex items-center justify-center gap-1.5 rounded-xl font-semibold transition-all active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500 ${accent.bg} ${
              isProjecting ? 'py-3 px-4 text-base' : 'py-2.5 px-4 text-sm'
            }`}
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span>{hasFixedN ? 'Probar n' : 'Calcular'}</span>
          </button>
        </div>

        {/* Arrow 1 */}
        <div className="flex items-center justify-center md:pt-0">
          <div className={`hidden md:flex items-center gap-1 w-9 ${accent.conduit}`}>
            <div className={`h-1 flex-1 rounded-full conduit-stripe ${stage === 'ENTERING' || stage === 'PROCESSING' ? 'conduit-active opacity-100' : 'opacity-30'}`} />
            <ArrowRight className="w-5 h-5 shrink-0" />
          </div>
          <ArrowRight className={`md:hidden w-5 h-5 rotate-90 ${accent.conduit} opacity-60`} />
        </div>

        {/* Stage 2: Processor Chamber */}
        <div className="flex flex-col items-center">
          <div
            className={`relative w-full rounded-2xl border-2 flex items-center justify-center transition-all ${
              isProjecting ? 'min-h-[144px]' : 'min-h-[124px]'
            } ${
              stage === 'PROCESSING'
                ? `${accent.ring} bg-slate-50 dark:bg-slate-800/80 shadow-md`
                : 'border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/60'
            }`}
          >
            {stage === 'PROCESSING' && (
              <div
                aria-hidden="true"
                className={`absolute inset-0 rounded-2xl border-2 ${accent.ring} animate-pulse-ring pointer-events-none`}
              />
            )}
            {renderProcessorContent()}
          </div>
        </div>

        {/* Arrow 2 */}
        <div className="flex items-center justify-center md:pt-0">
          <div className={`hidden md:flex items-center gap-1 w-9 ${accent.conduit}`}>
            <div className={`h-1 flex-1 rounded-full conduit-stripe ${stage === 'EXITING' ? 'conduit-active opacity-100' : 'opacity-30'}`} />
            <ArrowRight className="w-5 h-5 shrink-0" />
          </div>
          <ArrowRight className={`md:hidden w-5 h-5 rotate-90 ${accent.conduit} opacity-60`} />
        </div>

        {/* Stage 3: Output */}
        <div className="flex flex-col items-center gap-2.5">
          <span className={`font-display font-semibold tracking-tight text-slate-700 dark:text-slate-200 ${isProjecting ? 'text-base' : 'text-sm'}`}>
            Salida f(n)
          </span>
          <div
            aria-live="polite"
            className={`relative w-full max-w-[140px] rounded-2xl border-2 flex items-center justify-center transition-colors ${
              isProjecting ? 'h-20' : 'h-16'
            } ${
              hasResult && stage === 'IDLE'
                ? 'border-emerald-500/70 dark:border-emerald-400/70 bg-emerald-50/60 dark:bg-emerald-500/10'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950'
            }`}
          >
            {stage === 'PROCESSING' ? (
              <div className="flex gap-1.5 items-end h-6" aria-label="Calculando resultado">
                <span className={`w-1.5 h-3 rounded-full animate-bounce [animation-delay:-0.25s] ${accent.token}`} />
                <span className={`w-1.5 h-5 rounded-full animate-bounce [animation-delay:-0.12s] ${accent.token}`} />
                <span className={`w-1.5 h-4 rounded-full animate-bounce ${accent.token}`} />
              </div>
            ) : stage === 'EXITING' && hasResult ? (
              <div className={`flex absolute inset-0 rounded-2xl items-center justify-center font-mono font-bold tabular-nums animate-token-exit bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950 ${isProjecting ? 'text-3xl' : 'text-2xl'}`}>
                {lastResult}
              </div>
            ) : hasResult && stage === 'IDLE' ? (
              <span className={`font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-300 animate-fade-row ${isProjecting ? 'text-4xl' : 'text-3xl'}`}>
                {lastResult}
              </span>
            ) : (
              <span className="font-mono text-2xl text-slate-300 dark:text-slate-700">—</span>
            )}
          </div>
          <span className={`text-slate-500 dark:text-slate-400 font-medium ${isProjecting ? 'text-sm' : 'text-xs'}`}>
            {stage === 'PROCESSING' || stage === 'ENTERING'
              ? 'Procesando...'
              : hasResult
              ? 'Resultado listo'
              : 'Esperando valor'}
          </span>
        </div>
      </form>

      {/* Quick number inputs for fast classroom interaction */}
      {!isLocked && (
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`text-slate-500 dark:text-slate-400 font-medium mr-1 ${isProjecting ? 'text-sm' : 'text-xs'}`}>
              {mode === 'EXPERT' ? 'Probar salteados:' : 'Probar rápido:'}
            </span>
            {(quickInputs ?? QUICK_INPUTS).map((num) => (
              <button
                key={num}
                type="button"
                disabled={isBusy || isAutoRunning}
                onClick={() => startProcess(num)}
                className={`min-w-[38px] font-mono font-semibold tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 ${
                  isProjecting ? 'h-10 px-3 text-base' : 'h-9 px-2.5 text-sm'
                }`}
              >
                {num}
              </button>
            ))}
          </div>
          {onAutoFill && (
            <button
              type="button"
              onClick={onAutoFill}
              disabled={isBusy || isAutoRunning}
              className={`flex items-center gap-1.5 rounded-lg border font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed ${accent.soft} ${accent.text} hover:brightness-95 dark:hover:brightness-110 ${
                isProjecting ? 'h-10 px-4 text-sm' : 'h-9 px-3 text-xs'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isAutoRunning
                  ? mode === 'EXPERT'
                    ? 'Llenando salteados...'
                    : 'Calculando 0–5...'
                  : autoFillLabel ?? (mode === 'EXPERT' ? 'Auto llenar salteado' : 'Auto llenar 0–5')}
              </span>
            </button>
          )}
        </div>
      )}
    </section>
  );
};

export default MachineUI;
