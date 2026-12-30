import React, { useState } from 'react';
import { ExpertProblem, ExpertVisualSvgKey } from '../types';
import { renderScenePart1 } from './expertSvgs/scenesPart1';
import { renderScenePart2 } from './expertSvgs/scenesPart2';

interface ExpertProblemVisualProps {
  problem: ExpertProblem;
  className?: string;
}

const renderCustomSvg = (key: ExpertVisualSvgKey): React.ReactNode => {
  switch (key) {
    case 'teatro':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Butacas de teatro escolar organizadas en filas crecientes">
          <defs>
            <linearGradient id="theaterBg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#theaterBg)" />
          <path d="M 110 42 Q 320 96 530 42 L 510 18 Q 320 62 130 18 Z" fill="#f59e0b" />
          <path d="M 110 42 Q 320 96 530 42 L 530 58 Q 320 112 110 58 Z" fill="#b45309" />
          <rect x="0" y="0" width="90" height="120" rx="18" fill="#be123c" opacity="0.88" />
          <rect x="550" y="0" width="90" height="120" rx="18" fill="#be123c" opacity="0.88" />
          {[
            { y: 125, count: 6, w: 36, spread: 44, fill: '#38bdf8' },
            { y: 176, count: 8, w: 34, spread: 41, fill: '#60a5fa' },
            { y: 230, count: 10, w: 32, spread: 39, fill: '#818cf8' },
            { y: 288, count: 12, w: 30, spread: 37, fill: '#a78bfa' },
          ].map((row, rIdx) => {
            const totalW = (row.count - 1) * row.spread;
            return (
              <g key={rIdx}>
                {Array.from({ length: row.count }).map((_, i) => {
                  const x = 320 - totalW / 2 + i * row.spread;
                  const curve = Math.abs(i - (row.count - 1) / 2) ** 2 * (rIdx * 0.4 + 0.5);
                  return (
                    <g key={i} transform={`translate(${x - row.w / 2}, ${row.y - curve * 0.35})`}>
                      <rect x="0" y="0" width={row.w} height="22" rx="6" fill={row.fill} />
                      <rect x="3" y="18" width={row.w - 6} height="10" rx="4" fill="#1e293b" opacity="0.4" />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      );

    case 'tinaco':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Tinaco de agua llenándose de manera constante">
          <defs>
            <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="100%" stopColor="#f0f9ff" />
            </linearGradient>
            <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#skyGrad)" />
          <rect x="0" y="305" width="640" height="55" fill="#cbd5e1" />
          <rect x="195" y="290" width="250" height="18" rx="4" fill="#64748b" />
          <rect x="210" y="96" width="220" height="196" rx="22" fill="#f8fafc" stroke="#334155" strokeWidth="5" />
          <rect x="214" y="160" width="212" height="128" rx="18" fill="url(#waterGrad)" opacity="0.92" />
          <path d="M 214 162 Q 268 150 320 162 T 426 162 L 426 180 L 214 180 Z" fill="#7dd3fc" opacity="0.7" />
          <rect x="275" y="76" width="90" height="24" rx="8" fill="#334155" />
          <path d="M 70 68 L 265 68 L 265 112" fill="none" stroke="#475569" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 265 114 L 265 162" stroke="#0ea5e9" strokeWidth="8" strokeDasharray="8 6" strokeLinecap="round" />
          {[120, 155, 190, 225, 260].map((y) => (
            <line key={y} x1="436" y1={y} x2="458" y2={y} stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
          ))}
          <circle cx="265" cy="176" r="5" fill="#bae6fd" />
          <circle cx="282" cy="188" r="4" fill="#bae6fd" />
          <ellipse cx="110" cy="150" rx="44" ry="18" fill="#ffffff" opacity="0.85" />
          <ellipse cx="540" cy="95" rx="52" ry="20" fill="#ffffff" opacity="0.85" />
        </svg>
      );

    case 'lectura':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Libro abierto y progreso diario de lectura">
          <defs>
            <linearGradient id="deskGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#deskGrad)" />
          <rect x="0" y="255" width="640" height="105" fill="#d97706" opacity="0.22" />
          <rect x="78" y="220" width="130" height="28" rx="6" fill="#0f766e" />
          <rect x="86" y="196" width="118" height="24" rx="6" fill="#2563eb" />
          <rect x="96" y="172" width="104" height="24" rx="6" fill="#e11d48" />
          <g transform="translate(220, 128)">
            <rect x="0" y="10" width="290" height="130" rx="14" fill="#1e293b" opacity="0.16" />
            <path d="M 8 10 Q 75 0 144 18 L 144 128 Q 75 112 8 122 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
            <path d="M 282 10 Q 215 0 146 18 L 146 128 Q 215 112 282 122 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
            {[36, 52, 68, 84, 100].map((y) => (
              <g key={y}>
                <line x1="28" y1={y} x2="124" y2={y + 2} stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
                <line x1="166" y1={y + 2} x2="262" y2={y} stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" opacity="0.55" />
              </g>
            ))}
            <path d="M 138 14 L 152 14 L 152 152 L 145 140 L 138 152 Z" fill="#f59e0b" />
          </g>
          <g transform="translate(465, 58)">
            <rect x="0" y="42" width="18" height="22" rx="4" fill="#f59e0b" />
            <rect x="24" y="30" width="18" height="34" rx="4" fill="#f59e0b" />
            <rect x="48" y="18" width="18" height="46" rx="4" fill="#ea580c" />
            <rect x="72" y="6" width="18" height="58" rx="4" fill="#dc2626" />
          </g>
        </svg>
      );

    case 'dron':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Dron volando con indicador de batería descargándose">
          <defs>
            <linearGradient id="dronSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#dronSky)" />
          {[60, 120, 180, 240, 300].map((y) => (
            <line key={y} x1="0" y1={y} x2="640" y2={y} stroke="#93c5fd" strokeOpacity="0.1" strokeWidth="1" />
          ))}
          {[80, 160, 240, 320, 400, 480, 560].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="360" stroke="#93c5fd" strokeOpacity="0.1" strokeWidth="1" />
          ))}
          <g transform="translate(215, 148)">
            <line x1="-70" y1="-22" x2="70" y2="-22" stroke="#94a3b8" strokeWidth="10" strokeLinecap="round" />
            <line x1="-70" y1="-22" x2="-70" y2="-46" stroke="#cbd5e1" strokeWidth="8" strokeLinecap="round" />
            <line x1="70" y1="-22" x2="70" y2="-46" stroke="#cbd5e1" strokeWidth="8" strokeLinecap="round" />
            <ellipse cx="-70" cy="-48" rx="54" ry="8" fill="#38bdf8" opacity="0.6" />
            <ellipse cx="70" cy="-48" rx="54" ry="8" fill="#38bdf8" opacity="0.6" />
            <rect x="-56" y="-26" width="112" height="44" rx="18" fill="#f8fafc" />
            <circle cx="0" cy="-4" r="14" fill="#0ea5e9" />
            <circle cx="0" cy="-4" r="6" fill="#0f172a" />
            <path d="M -32 18 L -42 46 L -12 46 M 32 18 L 42 46 L 12 46" fill="none" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
          </g>
          <g transform="translate(410, 108)">
            <rect x="0" y="0" width="166" height="82" rx="16" fill="#0f172a" fillOpacity="0.7" stroke="#94a3b8" strokeWidth="4" />
            <rect x="166" y="24" width="14" height="34" rx="5" fill="#94a3b8" />
            {[
              { x: 14, color: '#22c55e', op: 1 },
              { x: 43, color: '#22c55e', op: 1 },
              { x: 72, color: '#eab308', op: 1 },
              { x: 101, color: '#f97316', op: 0.4 },
              { x: 130, color: '#ef4444', op: 0.18 },
            ].map((bar, i) => (
              <rect key={i} x={bar.x} y="14" width="22" height="54" rx="6" fill={bar.color} opacity={bar.op} />
            ))}
          </g>
          <path d="M 65 250 Q 130 220 185 182" fill="none" stroke="#fbbf24" strokeWidth="4" strokeDasharray="6 10" strokeLinecap="round" />
        </svg>
      );

    default:
      return renderScenePart1(key) ?? renderScenePart2(key);
  }
};

const ExpertProblemVisual: React.FC<ExpertProblemVisualProps> = ({ problem, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (problem.imageSrc && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800 ${className}`}>
        <img
          src={problem.imageSrc}
          alt={problem.imageAlt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  if (problem.svgKey) {
    const svg = renderCustomSvg(problem.svgKey);
    if (svg) {
      return (
        <div className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800 ${className}`}>
          {svg}
        </div>
      );
    }
  }

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-950/60 dark:to-slate-900 flex items-center justify-center p-6 text-center ${className}`}>
      <span className="font-display font-bold text-amber-800 dark:text-amber-300 text-lg">
        {problem.title}
      </span>
    </div>
  );
};

export default ExpertProblemVisual;
