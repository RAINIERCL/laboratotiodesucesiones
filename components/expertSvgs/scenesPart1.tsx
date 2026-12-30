import React from 'react';

export const renderScenePart1 = (key: string): React.ReactNode => {
  switch (key) {
    case 'alcancia':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Colección de monedas antiguas en frasco y pilas crecientes">
          <defs>
            <linearGradient id="alc-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>
            <linearGradient id="alc-coin" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fcd34d" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
            <linearGradient id="alc-wood" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#b45309" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#alc-bg)" />
          {/* Soft window light */}
          <rect x="38" y="34" width="160" height="190" rx="14" fill="#fffbeb" opacity="0.65" />
          <line x1="118" y1="34" x2="118" y2="224" stroke="#f59e0b" strokeOpacity="0.25" strokeWidth="6" />
          <line x1="38" y1="129" x2="198" y2="129" stroke="#f59e0b" strokeOpacity="0.25" strokeWidth="6" />
          {/* Wooden shelf/table */}
          <rect x="0" y="270" width="640" height="90" fill="url(#alc-wood)" />
          <rect x="0" y="264" width="640" height="10" fill="#d97706" />
          {/* Collector velvet display box */}
          <g transform="translate(88, 178)">
            <rect x="0" y="0" width="176" height="92" rx="10" fill="#7c2d12" stroke="#451a03" strokeWidth="3" />
            <rect x="10" y="10" width="156" height="72" rx="6" fill="#991b1b" />
            {[36, 74, 112, 150].map((cx, idx) => (
              <g key={cx}>
                <circle cx={cx} cy="34" r="14" fill="url(#alc-coin)" stroke="#92400e" strokeWidth="2" />
                <circle cx={cx} cy="34" r="9" fill="none" stroke="#fef3c7" strokeWidth="1.2" opacity="0.8" />
                {idx < 3 && (
                  <>
                    <circle cx={cx} cy="64" r="14" fill="url(#alc-coin)" stroke="#92400e" strokeWidth="2" />
                    <circle cx={cx} cy="64" r="9" fill="none" stroke="#fef3c7" strokeWidth="1.2" opacity="0.8" />
                  </>
                )}
              </g>
            ))}
          </g>
          {/* Growing antique coin stacks */}
          {[
            { x: 315, count: 3 },
            { x: 375, count: 5 },
            { x: 435, count: 7 },
            { x: 495, count: 9 },
          ].map((stack) => (
            <g key={stack.x}>
              {Array.from({ length: stack.count }).map((_, i) => {
                const y = 256 - i * 16;
                return (
                  <g key={i}>
                    <rect x={stack.x - 24} y={y} width="48" height="14" rx="4" fill="#d97706" stroke="#92400e" strokeWidth="1.5" />
                    <ellipse cx={stack.x} cy={y} rx="24" ry="7" fill="url(#alc-coin)" stroke="#92400e" strokeWidth="1.5" />
                    <ellipse cx={stack.x} cy={y} rx="15" ry="3.8" fill="none" stroke="#fef3c7" strokeWidth="1" opacity="0.7" />
                  </g>
                );
              })}
            </g>
          ))}
          {/* Magnifying glass inspecting coin */}
          <g transform="translate(530, 88) rotate(-28)">
            <rect x="-6" y="42" width="12" height="58" rx="6" fill="#451a03" />
            <circle cx="0" cy="0" r="36" fill="#e0f2fe" fillOpacity="0.45" stroke="#475569" strokeWidth="8" />
            <path d="M -18 -14 Q -8 -24 6 -20" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
          </g>
          {/* Sparkles */}
          <circle cx="345" cy="145" r="5" fill="#f59e0b" />
          <circle cx="448" cy="108" r="4" fill="#fbbf24" />
          <circle cx="290" cy="112" r="4" fill="#ffffff" opacity="0.9" />
        </svg>
      );

    case 'elevador':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Elevador panorámico subiendo por un edificio de cristal">
          <defs>
            <linearGradient id="elv-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#bae6fd" />
              <stop offset="100%" stopColor="#e0f2fe" />
            </linearGradient>
            <linearGradient id="elv-glass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#elv-sky)" />
          {/* Background clouds */}
          <ellipse cx="110" cy="82" rx="52" ry="20" fill="#ffffff" opacity="0.85" />
          <ellipse cx="535" cy="105" rx="60" ry="22" fill="#ffffff" opacity="0.85" />
          {/* Ground */}
          <rect x="0" y="322" width="640" height="38" fill="#64748b" />
          {/* Side building wings */}
          <rect x="130" y="36" width="130" height="286" rx="8" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="3" />
          <rect x="380" y="36" width="130" height="286" rx="8" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="3" />
          {/* Floor slabs & windows */}
          {[76, 134, 192, 250].map((y, idx) => (
            <g key={y}>
              <rect x="148" y={y} width="94" height="38" rx="4" fill="#94a3b8" opacity="0.35" />
              <rect x="398" y={y} width="94" height="38" rx="4" fill="#94a3b8" opacity="0.35" />
              <line x1="130" y1={y + 46} x2="510" y2={y + 46} stroke="#94a3b8" strokeWidth="3" />
              <text x="415" y={y + 25} fill="#334155" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                P{4 - idx}
              </text>
            </g>
          ))}
          {/* Central glass elevator shaft */}
          <rect x="260" y="20" width="120" height="302" fill="#f0f9ff" stroke="#334155" strokeWidth="5" />
          {/* Steel cables */}
          <line x1="305" y1="20" x2="305" y2="140" stroke="#475569" strokeWidth="3" />
          <line x1="335" y1="20" x2="335" y2="140" stroke="#475569" strokeWidth="3" />
          {/* Elevator cabin */}
          <g transform="translate(274, 138)">
            <rect x="0" y="0" width="92" height="78" rx="10" fill="url(#elv-glass)" stroke="#0f172a" strokeWidth="4" />
            <rect x="10" y="10" width="72" height="44" rx="6" fill="#e0f2fe" opacity="0.88" />
            {/* Silhouette of passenger */}
            <circle cx="46" cy="27" r="9" fill="#1e3a8a" />
            <path d="M 32 54 Q 46 37 60 54 Z" fill="#1d4ed8" />
            {/* Cabin light */}
            <rect x="28" y="4" width="36" height="4" rx="2" fill="#fde047" />
          </g>
          {/* Upward motion indicator arrow */}
          <g transform="translate(546, 178)">
            <rect x="-26" y="-56" width="52" height="112" rx="14" fill="#0f172a" opacity="0.82" />
            <path d="M 0 -32 L -14 -12 L -5 -12 L -5 30 L 5 30 L 5 -12 L 14 -12 Z" fill="#38bdf8" />
          </g>
        </svg>
      );

    case 'piscina':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Alberca vaciándose con bomba de agua">
          <defs>
            <linearGradient id="pis-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="100%" stopColor="#bae6fd" />
            </linearGradient>
            <linearGradient id="pis-water" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0369a1" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#pis-sky)" />
          {/* Pool deck */}
          <rect x="0" y="138" width="640" height="222" fill="#cbd5e1" />
          <rect x="0" y="138" width="640" height="16" fill="#f1f5f9" />
          {/* Cutaway pool basin */}
          <rect x="76" y="150" width="410" height="170" rx="10" fill="#f8fafc" stroke="#475569" strokeWidth="6" />
          {/* Tile grid inside basin */}
          {[184, 218, 252, 286].map((y) => (
            <line key={y} x1="80" y1={y} x2="482" y2={y} stroke="#cbd5e1" strokeWidth="1.5" />
          ))}
          {[140, 200, 260, 320, 380, 440].map((x) => (
            <line key={x} x1={x} y1="154" x2={x} y2="316" stroke="#cbd5e1" strokeWidth="1.5" />
          ))}
          {/* Previous high waterline */}
          <line x1="80" y1="172" x2="482" y2="172" stroke="#0284c7" strokeWidth="3" strokeDasharray="8 6" opacity="0.55" />
          {/* Current water level */}
          <rect x="80" y="226" width="402" height="90" rx="4" fill="url(#pis-water)" opacity="0.92" />
          <path d="M 80 226 Q 148 216 216 226 T 352 226 T 482 226 L 482 240 L 80 240 Z" fill="#7dd3fc" opacity="0.7" />
          {/* Pool ladder */}
          <path d="M 118 118 L 118 228 M 146 118 L 146 228 M 118 180 L 146 180 M 118 206 L 146 206" stroke="#64748b" strokeWidth="6" strokeLinecap="round" />
          {/* Downward arrow on water level */}
          <path d="M 282 178 L 282 214 M 270 202 L 282 216 L 294 202" fill="none" stroke="#0284c7" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Drain pipe & maintenance pump */}
          <path d="M 484 282 L 542 282 L 542 200 L 585 200" fill="none" stroke="#475569" strokeWidth="16" strokeLinejoin="round" />
          <rect x="514" y="182" width="54" height="44" rx="10" fill="#f97316" stroke="#9a3412" strokeWidth="3" />
          <circle cx="541" cy="204" r="10" fill="#fed7aa" />
          {/* Outflow stream */}
          <path d="M 588 200 Q 610 204 614 260" fill="none" stroke="#0ea5e9" strokeWidth="10" strokeDasharray="8 6" strokeLinecap="round" />
          {/* Floating buoy */}
          <circle cx="350" cy="224" r="10" fill="#ef4444" stroke="#ffffff" strokeWidth="3" />
        </svg>
      );

    case 'cine':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Sala de cine con pantalla iluminada, boletos y palomitas">
          <defs>
            <linearGradient id="cin-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#4c0519" />
            </linearGradient>
            <linearGradient id="cin-screen" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="100%" stopColor="#bae6fd" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#cin-bg)" />
          {/* Curtains */}
          <rect x="0" y="0" width="90" height="270" rx="14" fill="#9f1239" />
          <rect x="550" y="0" width="90" height="270" rx="14" fill="#9f1239" />
          {/* Glowing movie screen */}
          <rect x="112" y="34" width="416" height="176" rx="12" fill="url(#cin-screen)" stroke="#fbbf24" strokeWidth="6" />
          {/* Minimal film clapper / star scene on screen */}
          <polygon points="320,76 334,110 370,113 342,136 351,172 320,152 289,172 298,136 270,113 306,110" fill="#f59e0b" opacity="0.88" />
          {/* Cinema seat silhouettes */}
          {[140, 200, 260, 320, 380, 440, 500].map((cx) => (
            <rect key={cx} x={cx - 22} y="254" width="44" height="58" rx="12" fill="#881337" stroke="#fb7185" strokeOpacity="0.35" strokeWidth="2" />
          ))}
          <rect x="0" y="294" width="640" height="66" fill="#0f172a" />
          {/* Golden cinema tickets in foreground */}
          <g transform="translate(86, 224) rotate(-14)">
            <rect x="0" y="0" width="142" height="64" rx="8" fill="#fbbf24" stroke="#92400e" strokeWidth="3" />
            <circle cx="0" cy="32" r="10" fill="#4c0519" />
            <circle cx="142" cy="32" r="10" fill="#4c0519" />
            <line x1="98" y1="8" x2="98" y2="56" stroke="#92400e" strokeWidth="2" strokeDasharray="5 4" />
            <text x="50" y="38" textAnchor="middle" fill="#78350f" fontSize="18" fontWeight="800" fontFamily="Outfit, sans-serif">
              CINE
            </text>
          </g>
          {/* Popcorn bucket */}
          <g transform="translate(468, 212)">
            <circle cx="18" cy="14" r="14" fill="#fef08a" />
            <circle cx="42" cy="6" r="15" fill="#fef9c3" />
            <circle cx="64" cy="16" r="14" fill="#fef08a" />
            <polygon points="8,24 74,24 64,104 18,104" fill="#e11d48" stroke="#881337" strokeWidth="3" />
            <line x1="28" y1="24" x2="32" y2="104" stroke="#ffffff" strokeWidth="8" />
            <line x1="52" y1="24" x2="48" y2="104" stroke="#ffffff" strokeWidth="8" />
          </g>
        </svg>
      );

    case 'escalera':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Escalera arquitectónica subiendo entre pisos de un edificio">
          <defs>
            <linearGradient id="esc-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f1f5f9" />
              <stop offset="100%" stopColor="#e2e8f0" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#esc-bg)" />
          {/* Blueprint grid subtle */}
          {[60, 120, 180, 240, 300].map((y) => (
            <line key={y} x1="0" y1={y} x2="640" y2={y} stroke="#94a3b8" strokeOpacity="0.2" strokeWidth="1" />
          ))}
          {/* Floor slabs */}
          <rect x="0" y="302" width="175" height="22" fill="#475569" />
          <rect x="275" y="198" width="140" height="18" fill="#475569" />
          <rect x="495" y="96" width="145" height="18" fill="#475569" />
          {/* Entry lobby steps */}
          <path d="M 35 302 L 35 284 L 70 284 L 70 266 L 105 266 L 105 248 L 140 248 L 140 230 L 175 230 L 175 212 L 210 212 L 210 198 L 275 198 L 275 302 Z" fill="#10b981" stroke="#065f46" strokeWidth="3" />
          {/* Second flight */}
          <path d="M 325 198 L 325 178 L 360 178 L 360 158 L 395 158 L 395 138 L 430 138 L 430 118 L 465 118 L 465 96 L 495 96 L 495 198 Z" fill="#059669" stroke="#065f46" strokeWidth="3" />
          {/* Handrails */}
          <line x1="35" y1="242" x2="210" y2="152" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" />
          <line x1="325" y1="138" x2="465" y2="56" stroke="#0f172a" strokeWidth="6" strokeLinecap="round" />
          {/* Floor labels */}
          <rect x="520" y="54" width="90" height="32" rx="8" fill="#0f172a" />
          <text x="565" y="75" textAnchor="middle" fill="#34d399" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            PISO 2
          </text>
          <rect x="520" y="156" width="90" height="32" rx="8" fill="#0f172a" />
          <text x="565" y="177" textAnchor="middle" fill="#34d399" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            PISO 1
          </text>
          {/* Person icon climbing */}
          <circle cx="152" cy="198" r="11" fill="#f59e0b" />
          <path d="M 152 210 L 146 232 L 160 232 M 148 218 L 166 226" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'bici':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Bicicleta urbana estacionada en módulo de préstamo municipal">
          <defs>
            <linearGradient id="bic-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ccfbf1" />
              <stop offset="100%" stopColor="#f0fdfa" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#bic-sky)" />
          {/* Park trees */}
          <circle cx="105" cy="168" r="56" fill="#34d399" opacity="0.7" />
          <rect x="97" y="210" width="16" height="72" fill="#78350f" />
          <circle cx="535" cy="150" r="64" fill="#10b981" opacity="0.55" />
          <rect x="526" y="200" width="18" height="82" fill="#78350f" />
          {/* Bike lane sidewalk */}
          <rect x="0" y="268" width="640" height="92" fill="#cbd5e1" />
          <rect x="0" y="290" width="640" height="44" fill="#0d9488" opacity="0.22" />
          <line x1="0" y1="312" x2="640" y2="312" stroke="#0f766e" strokeWidth="3" strokeDasharray="16 14" opacity="0.5" />
          {/* Rental kiosk */}
          <g transform="translate(86, 134)">
            <rect x="0" y="0" width="76" height="140" rx="12" fill="#0f172a" />
            <rect x="10" y="16" width="56" height="44" rx="6" fill="#2dd4bf" />
            <circle cx="38" cy="96" r="14" fill="#f59e0b" />
          </g>
          {/* Docking rail */}
          <rect x="162" y="256" width="356" height="14" rx="6" fill="#475569" />
          {/* Featured City Bike */}
          <g transform="translate(220, 128)">
            {/* Wheels */}
            <circle cx="48" cy="108" r="46" fill="none" stroke="#0f172a" strokeWidth="10" />
            <circle cx="196" cy="108" r="46" fill="none" stroke="#0f172a" strokeWidth="10" />
            <circle cx="48" cy="108" r="8" fill="#475569" />
            <circle cx="196" cy="108" r="8" fill="#475569" />
            {/* Frame */}
            <path d="M 48 108 L 108 108 L 166 56 L 78 56 Z M 108 108 L 78 56 M 196 108 L 162 28 L 146 28" fill="none" stroke="#0d9488" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
            {/* Seat & handlebars */}
            <rect x="60" y="40" width="34" height="10" rx="5" fill="#0f172a" />
            <rect x="148" y="20" width="28" height="9" rx="4" fill="#0f172a" />
            {/* Front basket */}
            <rect x="174" y="34" width="34" height="28" rx="5" fill="#f59e0b" stroke="#92400e" strokeWidth="3" />
          </g>
          {/* Clock badge */}
          <g transform="translate(510, 74)">
            <circle cx="0" cy="0" r="34" fill="#ffffff" stroke="#0d9488" strokeWidth="5" />
            <line x1="0" y1="0" x2="0" y2="-18" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
            <line x1="0" y1="0" x2="14" y2="8" stroke="#0d9488" strokeWidth="4" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'tren':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Tren eléctrico avanzando por rieles con postes de distancia">
          <defs>
            <linearGradient id="trn-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#c7d2fe" />
              <stop offset="100%" stopColor="#e0e7ff" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#trn-sky)" />
          {/* Rolling mountains */}
          <path d="M 0 230 Q 120 120 260 215 T 520 175 L 640 230 Z" fill="#818cf8" opacity="0.45" />
          <path d="M 0 250 Q 180 170 360 245 T 640 205 L 640 280 L 0 280 Z" fill="#6366f1" opacity="0.3" />
          {/* Ground & rails */}
          <rect x="0" y="256" width="640" height="104" fill="#64748b" />
          <rect x="0" y="256" width="640" height="14" fill="#4ade80" opacity="0.7" />
          <line x1="0" y1="292" x2="640" y2="292" stroke="#cbd5e1" strokeWidth="6" />
          {[30, 80, 130, 180, 230, 280, 330, 380, 430, 480, 530, 580].map((x) => (
            <rect key={x} x={x} y="294" width="14" height="12" fill="#334155" />
          ))}
          {/* Overhead electric catenary line */}
          <line x1="0" y1="118" x2="640" y2="118" stroke="#334155" strokeWidth="3" />
          {[120, 360, 580].map((x) => (
            <line key={x} x1={x} y1="118" x2={x} y2="262" stroke="#475569" strokeWidth="5" />
          ))}
          {/* Sleek electric train */}
          <g transform="translate(88, 174)">
            {/* Pantograph */}
            <path d="M 160 0 L 185 -38 L 210 -56 M 176 -56 L 234 -56" fill="none" stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
            {/* Car 2 */}
            <rect x="0" y="16" width="176" height="84" rx="14" fill="#f8fafc" stroke="#1e3a8a" strokeWidth="4" />
            <rect x="0" y="64" width="176" height="18" fill="#4f46e5" />
            {/* Lead engine */}
            <path d="M 188 16 L 352 16 Q 418 18 446 68 Q 456 88 440 100 L 188 100 Z" fill="#f8fafc" stroke="#1e3a8a" strokeWidth="4" />
            <path d="M 188 64 L 444 64 L 448 82 L 188 82 Z" fill="#4f46e5" />
            {/* Windows */}
            {[20, 68, 116].map((wx) => (
              <rect key={wx} x={wx} y="30" width="36" height="24" rx="6" fill="#38bdf8" />
            ))}
            {[208, 258, 308].map((wx) => (
              <rect key={wx} x={wx} y="30" width="36" height="24" rx="6" fill="#38bdf8" />
            ))}
            <path d="M 358 28 L 404 34 L 424 58 L 358 58 Z" fill="#0f172a" />
            {/* Headlight */}
            <circle cx="436" cy="80" r="6" fill="#fde047" />
          </g>
          {/* Kilometer markers */}
          {[140, 320, 500].map((x) => (
            <g key={x} transform={`translate(${x}, 318)`}>
              <rect x="-24" y="0" width="48" height="26" rx="6" fill="#0f172a" />
              <text x="0" y="18" textAnchor="middle" fill="#a5b4fc" fontSize="13" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                KM
              </text>
            </g>
          ))}
        </svg>
      );

    case 'solar':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Paneles solares escolares generando energía bajo el sol">
          <defs>
            <linearGradient id="sol-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#e0f2fe" />
            </linearGradient>
            <linearGradient id="sol-panel" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e3a8a" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#sol-sky)" />
          {/* Radiant Sun */}
          <g transform="translate(520, 86)">
            <circle cx="0" cy="0" r="56" fill="#fde047" opacity="0.35" />
            <circle cx="0" cy="0" r="36" fill="#facc15" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="0"
                y1="-46"
                x2="0"
                y2="-60"
                stroke="#f59e0b"
                strokeWidth="5"
                strokeLinecap="round"
                transform={`rotate(${deg})`}
              />
            ))}
          </g>
          {/* Sun rays toward panels */}
          <line x1="485" y1="115" x2="365" y2="178" stroke="#fde047" strokeWidth="4" strokeDasharray="10 8" opacity="0.85" />
          <line x1="472" y1="100" x2="215" y2="188" stroke="#fde047" strokeWidth="4" strokeDasharray="10 8" opacity="0.7" />
          {/* School roof */}
          <rect x="0" y="274" width="640" height="86" fill="#94a3b8" />
          <rect x="0" y="268" width="640" height="12" fill="#64748b" />
          {/* Solar panel array 1 */}
          <g transform="translate(68, 178)">
            <line x1="40" y1="90" x2="40" y2="54" stroke="#334155" strokeWidth="8" />
            <line x1="145" y1="90" x2="145" y2="54" stroke="#334155" strokeWidth="8" />
            <polygon points="0,70 46,0 202,0 156,70" fill="url(#sol-panel)" stroke="#e2e8f0" strokeWidth="4" />
            <line x1="52" y1="0" x2="26" y2="70" stroke="#60a5fa" strokeWidth="2" opacity="0.7" />
            <line x1="104" y1="0" x2="78" y2="70" stroke="#60a5fa" strokeWidth="2" opacity="0.7" />
            <line x1="154" y1="0" x2="128" y2="70" stroke="#60a5fa" strokeWidth="2" opacity="0.7" />
            <line x1="23" y1="35" x2="179" y2="35" stroke="#60a5fa" strokeWidth="2" opacity="0.7" />
          </g>
          {/* Solar panel array 2 */}
          <g transform="translate(278, 178)">
            <line x1="40" y1="90" x2="40" y2="54" stroke="#334155" strokeWidth="8" />
            <line x1="145" y1="90" x2="145" y2="54" stroke="#334155" strokeWidth="8" />
            <polygon points="0,70 46,0 202,0 156,70" fill="url(#sol-panel)" stroke="#e2e8f0" strokeWidth="4" />
            <line x1="52" y1="0" x2="26" y2="70" stroke="#60a5fa" strokeWidth="2" opacity="0.7" />
            <line x1="104" y1="0" x2="78" y2="70" stroke="#60a5fa" strokeWidth="2" opacity="0.7" />
            <line x1="154" y1="0" x2="128" y2="70" stroke="#60a5fa" strokeWidth="2" opacity="0.7" />
            <line x1="23" y1="35" x2="179" y2="35" stroke="#60a5fa" strokeWidth="2" opacity="0.7" />
          </g>
          {/* Battery energy storage */}
          <g transform="translate(520, 200)">
            <rect x="0" y="0" width="70" height="106" rx="12" fill="#0f172a" stroke="#e2e8f0" strokeWidth="4" />
            <rect x="22" y="-10" width="26" height="10" rx="3" fill="#e2e8f0" />
            <rect x="10" y="68" width="50" height="24" rx="4" fill="#22c55e" />
            <rect x="10" y="38" width="50" height="24" rx="4" fill="#4ade80" />
            <rect x="10" y="10" width="50" height="22" rx="4" fill="#facc15" opacity="0.85" />
          </g>
        </svg>
      );

    case 'plantas':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Planta de frijol creciendo junto a una regla graduada en centímetros">
          <defs>
            <linearGradient id="plt-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ecfccb" />
              <stop offset="100%" stopColor="#d9f99d" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#plt-bg)" />
          {/* Wooden workbench */}
          <rect x="0" y="286" width="640" height="74" fill="#a16207" opacity="0.4" />
          <line x1="0" y1="286" x2="640" y2="286" stroke="#713f12" strokeWidth="4" opacity="0.4" />
          {/* Tall yellow wooden ruler */}
          <g transform="translate(382, 42)">
            <rect x="0" y="0" width="76" height="252" rx="8" fill="#fbbf24" stroke="#92400e" strokeWidth="4" />
            {[20, 44, 68, 92, 116, 140, 164, 188, 212, 236].map((y, idx) => (
              <g key={y}>
                <line x1="0" y1={y} x2={idx % 2 === 0 ? 30 : 18} y2={y} stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
                {idx % 2 === 0 && (
                  <text x="38" y={y + 5} fill="#78350f" fontSize="14" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    {(5 - idx / 2) * 5}
                  </text>
                )}
              </g>
            ))}
          </g>
          {/* Terracotta pot */}
          <g transform="translate(200, 214)">
            <polygon points="10,20 126,20 110,92 26,92" fill="#ea580c" stroke="#9a3412" strokeWidth="4" />
            <rect x="0" y="0" width="136" height="24" rx="6" fill="#f97316" stroke="#9a3412" strokeWidth="4" />
            {/* Bean plant stem */}
            <path d="M 68 0 Q 60 -62 72 -118 Q 78 -148 64 -168" fill="none" stroke="#15803d" strokeWidth="10" strokeLinecap="round" />
            {/* Leaves */}
            <path d="M 65 -42 Q 16 -54 14 -88 Q 52 -84 68 -48 Z" fill="#22c55e" stroke="#14532d" strokeWidth="3" />
            <path d="M 69 -74 Q 118 -86 120 -120 Q 82 -116 68 -80 Z" fill="#16a34a" stroke="#14532d" strokeWidth="3" />
            <path d="M 67 -124 Q 20 -138 22 -168 Q 58 -164 70 -128 Z" fill="#4ade80" stroke="#14532d" strokeWidth="3" />
            <path d="M 66 -144 Q 108 -162 110 -190 Q 74 -182 64 -150 Z" fill="#22c55e" stroke="#14532d" strokeWidth="3" />
          </g>
          {/* Dashed height guide to ruler */}
          <line x1="274" y1="68" x2="380" y2="68" stroke="#15803d" strokeWidth="3" strokeDasharray="7 6" />
          <circle cx="274" cy="68" r="5" fill="#15803d" />
          {/* Watering droplets */}
          <path d="M 102 108 Q 112 128 102 138 Q 92 128 102 108 Z" fill="#0ea5e9" />
          <path d="M 134 144 Q 142 160 134 168 Q 126 160 134 144 Z" fill="#38bdf8" />
        </svg>
      );

    case 'reciclaje':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Contenedor de reciclaje escolar con latas de aluminio apiladas">
          <defs>
            <linearGradient id="rec-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dcfce7" />
              <stop offset="100%" stopColor="#bbf7d0" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#rec-bg)" />
          <rect x="0" y="294" width="640" height="66" fill="#166534" opacity="0.22" />
          {/* Green Recycling Bin */}
          <g transform="translate(106, 98)">
            <rect x="-8" y="0" width="196" height="34" rx="10" fill="#15803d" stroke="#14532d" strokeWidth="4" />
            <rect x="44" y="-12" width="92" height="14" rx="6" fill="#14532d" />
            <polygon points="6,34 174,34 156,214 24,214" fill="#16a34a" stroke="#14532d" strokeWidth="4" />
            {/* Recycling triangle icon */}
            <g transform="translate(90, 126)">
              <polygon points="0,-38 34,20 -34,20" fill="none" stroke="#ffffff" strokeWidth="10" strokeLinejoin="round" />
              <circle cx="0" cy="-38" r="5" fill="#16a34a" />
              <circle cx="34" cy="20" r="5" fill="#16a34a" />
              <circle cx="-34" cy="20" r="5" fill="#16a34a" />
            </g>
          </g>
          {/* Neatly stacked aluminum cans pyramid */}
          <g transform="translate(362, 168)">
            {/* Bottom row of 4 cans */}
            {[0, 44, 88, 132].map((cx) => (
              <g key={`b-${cx}`} transform={`translate(${cx}, 82)`}>
                <rect x="0" y="0" width="38" height="58" rx="6" fill="#e2e8f0" stroke="#475569" strokeWidth="3" />
                <rect x="0" y="18" width="38" height="20" fill="#3b82f6" />
                <ellipse cx="19" cy="4" rx="19" ry="5" fill="#f8fafc" stroke="#475569" strokeWidth="2" />
              </g>
            ))}
            {/* Middle row of 3 cans */}
            {[22, 66, 110].map((cx) => (
              <g key={`m-${cx}`} transform={`translate(${cx}, 24)`}>
                <rect x="0" y="0" width="38" height="58" rx="6" fill="#e2e8f0" stroke="#475569" strokeWidth="3" />
                <rect x="0" y="18" width="38" height="20" fill="#ef4444" />
                <ellipse cx="19" cy="4" rx="19" ry="5" fill="#f8fafc" stroke="#475569" strokeWidth="2" />
              </g>
            ))}
            {/* Top row of 2 cans */}
            {[44, 88].map((cx) => (
              <g key={`t-${cx}`} transform={`translate(${cx}, -34)`}>
                <rect x="0" y="0" width="38" height="58" rx="6" fill="#e2e8f0" stroke="#475569" strokeWidth="3" />
                <rect x="0" y="18" width="38" height="20" fill="#10b981" />
                <ellipse cx="19" cy="4" rx="19" ry="5" fill="#f8fafc" stroke="#475569" strokeWidth="2" />
              </g>
            ))}
          </g>
          {/* Floating leaf accent */}
          <path d="M 480 62 Q 520 52 530 92 Q 492 100 480 62 Z" fill="#16a34a" />
          <path d="M 486 68 L 520 86" stroke="#bbf7d0" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    default:
      return null;
  }
};
