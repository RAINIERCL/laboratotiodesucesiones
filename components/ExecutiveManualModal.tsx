import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Printer,
  BookOpen,
  Compass,
  FlaskConical,
  Award,
  Sun,
  Moon,
  Maximize2,
  Expand,
  Triangle,
  Eye,
  Shuffle,
  Menu,
  Play,
  Sparkles,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  MousePointerClick,
  Keyboard,
} from 'lucide-react';

interface ExecutiveManualModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ManualSection {
  id: string;
  label: string;
  num: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SECTIONS: ManualSection[] = [
  { id: 'presentacion', label: 'Presentación', num: '01', icon: BookOpen },
  { id: 'pantalla', label: 'Conoce la pantalla', num: '02', icon: Menu },
  { id: 'maquina', label: 'La máquina', num: '03', icon: Play },
  { id: 'plano', label: 'Tabla y gráfica', num: '04', icon: Expand },
  { id: 'modos', label: 'Los 3 modos', num: '05', icon: Compass },
  { id: 'pasos', label: 'Cómo resolver retos', num: '06', icon: CheckCircle2 },
  { id: 'dudas', label: 'Dudas y atajos', num: '07', icon: HelpCircle },
];

const ExecutiveManualModal: React.FC<ExecutiveManualModalProps> = ({ isOpen, onClose }) => {
  const [activeId, setActiveId] = useState<string>('presentacion');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const scrollToSection = (id: string) => {
    setActiveId(id);
    const el = scrollContainerRef.current?.querySelector(`#manual-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleScroll = () => {
    const root = scrollContainerRef.current;
    if (!root) return;
    const topThreshold = root.getBoundingClientRect().top + 130;
    let current = SECTIONS[0].id;
    for (const sec of SECTIONS) {
      const el = root.querySelector(`#manual-${sec.id}`);
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= topThreshold) {
          current = sec.id;
        }
      }
    }
    setActiveId(current);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Instructivo de uso de Laboratorio de Sucesiones"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-slate-950/65 backdrop-blur-xs print:static print:p-0 print:bg-white print:backdrop-blur-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-6xl h-[93vh] sm:h-[90vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden print:h-auto print:max-w-none print:border-0 print:shadow-none print:rounded-none print:overflow-visible">
        {/* Top Bar */}
        <header className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:border-slate-300">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white dark:bg-blue-500 dark:text-slate-950 flex items-center justify-center shrink-0 shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-lg sm:text-xl tracking-tight text-slate-900 dark:text-white truncate">
                Instructivo de uso
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">
                Laboratorio de Sucesiones · Guía oficial para 2.º y 3.º de secundaria
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              title="Imprimir o guardar este instructivo como PDF"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Imprimir / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar instructivo"
              className="h-9 px-3.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <X className="w-4 h-4 shrink-0" />
              <span>Cerrar</span>
            </button>
          </div>
        </header>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row print:block">
          {/* Index Sidebar */}
          <nav
            aria-label="Secciones del instructivo"
            className="shrink-0 md:w-64 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-3 md:p-4 overflow-x-auto md:overflow-y-auto print:hidden"
          >
            <p className="hidden md:block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3 mb-2.5">
              Índice
            </p>
            <div className="flex md:flex-col gap-1 min-w-max md:min-w-0">
              {SECTIONS.map((sec) => {
                const Icon = sec.icon;
                const isActive = activeId === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className={`px-3 py-2 rounded-xl text-left text-xs sm:text-sm font-semibold flex items-center gap-2.5 transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-blue-600 text-white dark:bg-blue-500 dark:text-slate-950 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span className={`font-mono text-[11px] ${isActive ? 'opacity-90' : 'opacity-65'} shrink-0`}>
                      {sec.num}
                    </span>
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{sec.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Scrollable Content */}
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-8 lg:px-10 py-6 sm:py-8 space-y-12 text-slate-700 dark:text-slate-300 print:overflow-visible print:px-0 print:py-4"
          >
            {/* 01 · Presentación (Hero Card) */}
            <section id="manual-presentacion" className="scroll-mt-6 space-y-6">
              <div className="rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 dark:from-blue-600 dark:via-indigo-700 dark:to-slate-900 text-white p-6 sm:p-9 shadow-lg overflow-hidden relative">
                <div className="relative z-10 max-w-3xl space-y-4">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-xs font-semibold">
                    <span>Guía oficial</span>
                    <span aria-hidden="true">·</span>
                    <span>Matemáticas 2.º y 3.º de secundaria</span>
                  </div>
                  <h3 className="font-display font-extrabold text-2xl sm:text-4xl tracking-tight leading-tight">
                    Aprende a usar el Laboratorio de Sucesiones paso a paso
                  </h3>
                  <p className="text-sm sm:text-base text-blue-100 leading-relaxed max-w-2xl">
                    En esta aplicación descubrirás cómo funcionan las sucesiones lineales con la regla{' '}
                    <span className="font-mono font-bold text-white bg-white/15 px-2 py-0.5 rounded-md">
                      f(n) = an + b
                    </span>
                    . Podrás probar números, llenar tablas, observar la gráfica y resolver retos reales a tu propio ritmo.
                  </p>
                  <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
                    {[
                      { num: '3', label: 'Modos de práctica', sub: 'De lo guiado al reto real' },
                      { num: '30', label: 'Problemas ilustrados', sub: 'Con datos salteados' },
                      { num: '100%', label: 'Interactiva', sub: 'Tabla, fórmula y gráfica unidas' },
                    ].map((stat) => (
                      <div key={stat.label} className="rounded-2xl bg-white/12 border border-white/20 px-4 py-3">
                        <p className="font-display font-extrabold text-2xl text-white leading-none">
                          {stat.num}
                        </p>
                        <p className="text-xs sm:text-sm font-bold text-white mt-1">{stat.label}</p>
                        <p className="text-[11px] sm:text-xs text-blue-100/90 mt-0.5">{stat.sub}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                  Los 3 colores que te guiarán siempre
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                  <div className="flex items-start gap-3 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-500/30 p-3.5">
                    <span className="w-8 h-8 rounded-lg bg-rose-600 text-white font-mono font-extrabold text-sm flex items-center justify-center shrink-0">
                      X
                    </span>
                    <div>
                      <p className="font-bold text-rose-700 dark:text-rose-400">Rojo coral</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        Eje X, número de entrada <strong>n</strong> y el valor que sustituyes en la fórmula.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl bg-white dark:bg-slate-900 border border-violet-200 dark:border-violet-500/30 p-3.5">
                    <span className="w-8 h-8 rounded-lg bg-violet-700 text-white font-mono font-extrabold text-sm flex items-center justify-center shrink-0">
                      Y
                    </span>
                    <div>
                      <p className="font-bold text-violet-700 dark:text-violet-400">Violeta</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        Eje Y y el resultado final <strong>f(n)</strong> que sale de la máquina.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-500/30 p-3.5">
                    <span className="w-8 h-8 rounded-lg bg-amber-500 text-white font-mono font-extrabold text-sm flex items-center justify-center shrink-0">
                      m
                    </span>
                    <div>
                      <p className="font-bold text-amber-700 dark:text-amber-300">Ámbar</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                        Triángulo de pendiente y cálculo de cuánto sube o baja la recta.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 02 · Conoce la pantalla */}
            <section id="manual-pantalla" className="scroll-mt-6 space-y-5">
              <div>
                <p className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                  Sección 02
                </p>
                <h3 className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-1">
                  Conoce la pantalla principal
                </h3>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-1">
                  En la barra superior encontrarás los controles principales para moverte con comodidad.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    icon: Menu,
                    iconClass: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
                    title: 'Menú lateral (≡)',
                    desc: 'Abre las opciones para cambiar de modo, activar o silenciar sonidos, abrir este instructivo y consultar el video de apoyo.',
                  },
                  {
                    icon: Compass,
                    iconClass: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
                    title: 'Selector de modo',
                    desc: 'Cambia al instante entre Laboratorio, Misión y Experto desde el centro de la barra superior.',
                  },
                  {
                    icon: Sun,
                    iconClass: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300',
                    title: 'Botón Claro / Oscuro',
                    desc: 'Un solo botón interruptor cambia entre fondo claro (ideal con mucha luz) y fondo oscuro (descansa la vista).',
                    extraIcon: Moon,
                  },
                  {
                    icon: Maximize2,
                    iconClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
                    title: 'Botón Proyectar',
                    desc: 'Agranda los textos, botones y la gráfica para que todo el salón vea con claridad desde las últimas bancas.',
                  },
                  {
                    icon: Shuffle,
                    iconClass: 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
                    title: 'Nueva misión (en modo Misión)',
                    desc: 'Permanece siempre visible arriba para generar un ejercicio nuevo al instante si deseas practicar con otra regla.',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const ExtraIcon = item.extraIcon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-start gap-3.5"
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 gap-0.5 ${item.iconClass}`}>
                        <Icon className="w-4 h-4" />
                        {ExtraIcon && <ExtraIcon className="w-4 h-4" />}
                      </div>
                      <div>
                        <h4 className="font-display font-bold text-base text-slate-900 dark:text-white">
                          {item.title}
                        </h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 03 · La máquina de sucesiones (Visual Diagram!) */}
            <section id="manual-maquina" className="scroll-mt-6 space-y-5">
              <div>
                <p className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                  Sección 03
                </p>
                <h3 className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-1">
                  Cómo funciona la máquina de sucesiones
                </h3>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-1">
                  Imagina una máquina matemática: tú le das un número de entrada (<strong>n</strong>), ella aplica la regla y te entrega el resultado (<strong>f(n)</strong>).
                </p>
              </div>

              {/* Visual example of the machine */}
              <div className="rounded-2xl border-2 border-emerald-200 dark:border-emerald-500/35 bg-emerald-50/40 dark:bg-emerald-950/20 p-5 sm:p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-4 text-center">
                  Ejemplo visual · Regla f(n) = 2n + 3 con entrada n = 4
                </p>
                <div className="flex flex-col md:flex-row items-center justify-center gap-3 sm:gap-5">
                  <div className="w-full md:w-36 rounded-2xl border-2 border-rose-400 bg-white dark:bg-slate-900 p-3.5 text-center shadow-xs">
                    <span className="text-xs font-bold text-rose-600 dark:text-rose-400 block">1. Entrada (n)</span>
                    <span className="mt-1.5 inline-flex items-center justify-center rounded-xl bg-rose-600 text-white font-mono font-extrabold text-2xl px-4 py-1">
                      4
                    </span>
                  </div>

                  <ArrowRight className="w-6 h-6 text-emerald-600 dark:text-emerald-400 rotate-90 md:rotate-0 shrink-0" />

                  <div className="w-full md:flex-1 max-w-sm rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 text-center shadow-xs">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block">2. Sustituye el número rojo</span>
                    <p className="font-mono font-bold text-lg sm:text-xl text-slate-900 dark:text-white mt-1.5">
                      f(<span className="text-rose-600 dark:text-rose-400 font-extrabold">n</span>) = 2<span className="text-rose-600 dark:text-rose-400 font-extrabold">n</span> + 3
                    </p>
                    <p className="font-mono font-bold text-base sm:text-lg text-slate-800 dark:text-slate-100 mt-1.5 flex items-center justify-center">
                      <span>2(</span>
                      <span className="inline-flex items-center justify-center rounded-md bg-rose-600 text-white font-extrabold px-1.5 py-0.5 mx-0.5 text-sm leading-none">
                        4
                      </span>
                      <span>) + 3 = 8 + 3</span>
                    </p>
                  </div>

                  <ArrowRight className="w-6 h-6 text-emerald-600 dark:text-emerald-400 rotate-90 md:rotate-0 shrink-0" />

                  <div className="w-full md:w-36 rounded-2xl border-2 border-violet-400 bg-white dark:bg-slate-900 p-3.5 text-center shadow-xs">
                    <span className="text-xs font-bold text-violet-700 dark:text-violet-400 block">3. Salida f(n)</span>
                    <span className="mt-1.5 inline-flex items-center justify-center rounded-xl bg-violet-700 text-white font-mono font-extrabold text-2xl px-4 py-1">
                      11
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3">
                  <Play className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white">Prueba cualquier entero</h4>
                    <p className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      Escribe números positivos, cero o negativos y pulsa <strong>Calcular</strong>, o usa los botones rápidos debajo de la máquina.
                    </p>
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white">Botón Auto llenar</h4>
                    <p className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      Al iniciar, la tabla y la gráfica están <strong>vacías</strong>. Si presionas <strong>Auto llenar 0–5</strong> (o <strong>Auto llenar salteado</strong> en Experto), se llenan solas paso a paso.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 04 · Tabla y plano cartesiano (SVG Diagram!) */}
            <section id="manual-plano" className="scroll-mt-6 space-y-5">
              <div>
                <p className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                  Sección 04
                </p>
                <h3 className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-1">
                  Tabla de valores y plano cartesiano
                </h3>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-1">
                  Cada número que calculas forma un punto <strong>(x, y)</strong> que aparece inmediatamente en la gráfica.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Inline crisp vector illustration of the Cartesian plane */}
                <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs font-semibold mb-2">
                    <span className="text-slate-700 dark:text-slate-200">Ejemplo visual del plano</span>
                    <span className="text-amber-700 dark:text-amber-300 font-mono">m = alt / base = +2 / 1 = 2</span>
                  </div>
                  <svg
                    viewBox="0 0 360 220"
                    className="w-full h-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    role="img"
                    aria-label="Esquema del plano cartesiano con ejes de colores, puntos unidos por una recta y triángulo de pendiente"
                  >
                    {/* Light grid */}
                    {[60, 120, 180, 240, 300].map((x) => (
                      <line key={`vg-${x}`} x1={x} y1={16} x2={x} y2={204} className="stroke-slate-200 dark:stroke-slate-800" strokeWidth="1" />
                    ))}
                    {[40, 80, 120, 160].map((y) => (
                      <line key={`hg-${y}`} x1={20} y1={y} x2={340} y2={y} className="stroke-slate-200 dark:stroke-slate-800" strokeWidth="1" />
                    ))}
                    {/* Y axis (violet) */}
                    <line x1={60} y1={204} x2={60} y2={16} stroke="#7c3aed" strokeWidth="2.8" />
                    <polygon points="60,12 55,22 65,22" fill="#7c3aed" />
                    <text x={70} y={24} fill="#7c3aed" fontSize="12" fontWeight="800" fontFamily="Outfit, sans-serif">Eje Y</text>
                    {/* X axis (coral red) */}
                    <line x1={20} y1={180} x2={340} y2={180} stroke="#dc2626" strokeWidth="2.8" />
                    <polygon points="346,180 336,175 336,185" fill="#dc2626" />
                    <text x={306} y={198} fill="#dc2626" fontSize="12" fontWeight="800" fontFamily="Outfit, sans-serif">Eje X</text>

                    {/* Slope triangle between (1,2) -> (2,4) */}
                    <polygon points="120,140 180,140 180,100" fill="rgba(245,158,11,0.22)" stroke="#d97706" strokeWidth="1.8" strokeDasharray="4 3" />
                    <line x1={120} y1={140} x2={180} y2={140} stroke="#dc2626" strokeWidth="3" />
                    <line x1={180} y1={140} x2={180} y2={100} stroke="#7c3aed" strokeWidth="3" />
                    <rect x={125} y={145} width={52} height={19} rx="5" className="fill-white dark:fill-slate-900" stroke="#dc2626" strokeWidth="1.5" />
                    <text x={151} y={158} textAnchor="middle" fill="#dc2626" fontSize="10.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">base: 1</text>
                    <rect x={186} y={110} width={52} height={19} rx="5" className="fill-white dark:fill-slate-900" stroke="#7c3aed" strokeWidth="1.5" />
                    <text x={212} y={123} textAnchor="middle" fill="#7c3aed" fontSize="10.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">alt: +2</text>

                    {/* Connecting line */}
                    <polyline points="60,180 120,140 180,100 240,60 300,20" fill="none" stroke="#059669" strokeWidth="3" />

                    {/* Points */}
                    {[
                      { cx: 120, cy: 140, label: '(1, 5)' },
                      { cx: 180, cy: 100, label: '(2, 7)' },
                      { cx: 240, cy: 60, label: '(3, 9)' },
                    ].map((pt) => (
                      <g key={pt.label}>
                        <circle cx={pt.cx} cy={pt.cy} r={6} fill="#059669" stroke="#ffffff" strokeWidth="2" />
                        <rect x={pt.cx - 26} y={pt.cy - 28} width={48} height={19} rx="5" className="fill-white dark:fill-slate-900" stroke="#059669" strokeWidth="1.3" />
                        <text x={pt.cx - 2} y={pt.cy - 15} textAnchor="middle" className="fill-slate-900 dark:fill-white" fontSize="10" fontWeight="800" fontFamily="JetBrains Mono, monospace">{pt.label}</text>
                      </g>
                    ))}
                  </svg>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5 text-center">
                    Pasa el mouse o toca cualquier punto para resaltar su fila en la tabla.
                  </p>
                </div>

                {/* Controls summary */}
                <div className="lg:col-span-6 space-y-3 text-sm">
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3">
                    <Expand className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white">Zoom, mover y Pantalla completa</h4>
                      <p className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                        Arrastra para desplazarte y usa la rueda del ratón (o pellizca en celular/tablet) para hacer zoom. Pulsa <strong>Pantalla completa</strong> para ver la gráfica con números extra grandes.
                      </p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3">
                    <Triangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white">Botón Triángulo Δ (opcional)</h4>
                      <p className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                        En <em>Laboratorio</em> y <em>Misión</em> inicia oculto. Al activarlo verás la <strong>base</strong> y la <strong>altura</strong>; puedes moverlo entre los puntos que quieras con arrastre o con <strong>Desde / Hasta</strong>.
                      </p>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-start gap-3">
                    <Eye className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white">Botón Fórmula m (opcional)</h4>
                      <p className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                        Muestra u oculta el cálculo de la pendiente en una franja arriba del plano —así nunca tapa los puntos ni la recta—.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 05 · Los tres modos */}
            <section id="manual-modos" className="scroll-mt-6 space-y-5">
              <div>
                <p className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                  Sección 05
                </p>
                <h3 className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-1">
                  Los 3 modos de práctica
                </h3>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-1">
                  Te recomendamos avanzar en orden: primero explora en <strong>Laboratorio</strong>, luego practica en <strong>Misión</strong> y finalmente pon a prueba tu razonamiento en <strong>Experto</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border-2 border-emerald-200 dark:border-emerald-500/35 bg-white dark:bg-slate-900 p-5 space-y-3">
                  <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-400">
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center shrink-0">
                      <FlaskConical className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider opacity-80 block">Nivel 1</span>
                      <h4 className="font-display font-bold text-lg leading-none">Laboratorio</h4>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Para experimentar libremente y entender qué hacen <strong>a</strong> (pendiente) y <strong>b</strong> (valor inicial en n = 0).
                  </p>
                  <ul className="space-y-1.5 text-xs sm:text-sm">
                    <li>• Ves la regla completa y puedes editarla.</li>
                    <li>• Tabla de 4 columnas (incluye <strong>Cambio Δ</strong>).</li>
                    <li>• Puedes activar <strong>Triángulo Δ</strong> y <strong>Fórmula m</strong>.</li>
                  </ul>
                </div>

                <div className="rounded-2xl border-2 border-blue-200 dark:border-blue-500/35 bg-white dark:bg-slate-900 p-5 space-y-3">
                  <div className="flex items-center gap-2.5 text-blue-700 dark:text-blue-400">
                    <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center shrink-0">
                      <Compass className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider opacity-80 block">Nivel 2</span>
                      <h4 className="font-display font-bold text-lg leading-none">Misión</h4>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    La máquina esconde una regla secreta aleatoria. Tu reto es descubrirla y predecir nuevos valores.
                  </p>
                  <ul className="space-y-1.5 text-xs sm:text-sm">
                    <li>• Incluye pendientes positivas y negativas.</li>
                    <li>• Botón <strong>Nueva misión</strong> fijo arriba siempre.</li>
                    <li>• Tabla de 4 columnas y ayudas opcionales.</li>
                  </ul>
                </div>

                <div className="rounded-2xl border-2 border-amber-200 dark:border-amber-500/35 bg-white dark:bg-slate-900 p-5 space-y-3">
                  <div className="flex items-center gap-2.5 text-amber-700 dark:text-amber-400">
                    <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center shrink-0">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider opacity-80 block">Nivel 3</span>
                      <h4 className="font-display font-bold text-lg leading-none">Experto</h4>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    <strong>30 problemas reales ilustrados</strong> donde los valores de <strong>x</strong> vienen salteados para que razones por tu cuenta.
                  </p>
                  <ul className="space-y-1.5 text-xs sm:text-sm">
                    <li>• Tabla limpia de <strong>solo 2 columnas</strong> (x y y).</li>
                    <li>• Gráfica con puntos unidos, <strong>sin triángulo ni fórmula</strong>.</li>
                    <li>• Botón <strong>Ver los 30 problemas</strong> para cambiar cuando quieras.</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* 06 · Cómo resolver un reto paso a paso */}
            <section id="manual-pasos" className="scroll-mt-6 space-y-5">
              <div>
                <p className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                  Sección 06
                </p>
                <h3 className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-1">
                  Cómo resolver un reto en 4 pasos
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  {
                    n: '1',
                    title: 'Genera datos',
                    text: 'Al abrir el reto la tabla y la gráfica están vacías. Introduce números o usa Auto llenar para ver los puntos.',
                  },
                  {
                    n: '2',
                    title: 'Observa cuánto cambia',
                    text: 'Compara dos puntos para descubrir cuánto avanza y por cada 1 que avanza x. Ese valor es a.',
                  },
                  {
                    n: '3',
                    title: 'Encuentra el inicio (b)',
                    text: 'Averigua cuánto vale f(n) cuando n = 0 (o sustituye un punto conocido en an + b).',
                  },
                  {
                    n: '4',
                    title: 'Comprueba y predice',
                    text: 'Escribe tu fórmula y pulsa Comprobar regla. Después sustituye el valor pedido para terminar el reto.',
                  },
                ].map((step) => (
                  <div
                    key={step.n}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2"
                  >
                    <span className="w-8 h-8 rounded-xl bg-blue-600 text-white dark:bg-blue-500 dark:text-slate-950 font-mono font-extrabold text-sm flex items-center justify-center">
                      {step.n}
                    </span>
                    <h4 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      {step.title}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {step.text}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* 07 · Dudas frecuentes y atajos */}
            <section id="manual-dudas" className="scroll-mt-6 space-y-5 pb-2">
              <div>
                <p className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                  Sección 07
                </p>
                <h3 className="font-display font-bold text-2xl text-slate-900 dark:text-white mt-1">
                  Preguntas frecuentes y atajos rápidos
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-sm">
                {[
                  {
                    q: '¿Por qué la tabla y la gráfica empiezan vacías?',
                    a: 'Para que tú construyas la sucesión paso a paso. Puedes escribir valores o pulsar el botón de Auto llenar.',
                  },
                  {
                    q: '¿Por qué no aparece el triángulo en Experto?',
                    a: 'En Experto ya no se dan ayudas de pendiente para que puedas deducir la fórmula usando solo los puntos y tu razonamiento.',
                  },
                  {
                    q: '¿Qué hago si una Misión no me convence o quiero otra?',
                    a: 'Pulsa el botón Nueva misión en la barra superior en cualquier momento; se generará una regla distinta al instante.',
                  },
                  {
                    q: '¿Cómo cambio a otro problema en Experto?',
                    a: 'Usa Ver los 30 problemas, Cambiar problema, los botones ← Anterior / Siguiente →, o vuelve a tocar la pestaña Experto.',
                  },
                ].map((faq) => (
                  <div
                    key={faq.q}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4"
                  >
                    <p className="font-bold text-slate-900 dark:text-white">{faq.q}</p>
                    <p className="text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">{faq.a}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm bg-white dark:bg-slate-900">
                <div className="flex items-center gap-2">
                  <Keyboard className="w-4 h-4 text-slate-500 shrink-0" />
                  <kbd className="px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 font-mono text-xs font-bold">
                    Esc
                  </kbd>
                  <span>Cierra este instructivo o sale de Pantalla completa.</span>
                </div>
                <div className="flex items-center gap-2">
                  <MousePointerClick className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>Toca un punto para fijar sus coordenadas y su fila en la tabla.</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExecutiveManualModal;
