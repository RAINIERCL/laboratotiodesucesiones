import React from 'react';

export const renderScenePart2 = (key: string): React.ReactNode => {
  switch (key) {
    case 'videojuego':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Control de videojuego educativo con barra de puntaje y estrellas">
          <defs>
            <linearGradient id="vid-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#4c1d95" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#vid-bg)" />
          {/* Arcade subtle grid */}
          {[72, 144, 216, 288].map((y) => (
            <line key={y} x1="0" y1={y} x2="640" y2={y} stroke="#c4b5fd" strokeOpacity="0.12" strokeWidth="2" />
          ))}
          {[80, 160, 240, 320, 400, 480, 560].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="360" stroke="#c4b5fd" strokeOpacity="0.12" strokeWidth="2" />
          ))}
          {/* Level screen HUD */}
          <rect x="136" y="42" width="368" height="106" rx="18" fill="#0f172a" stroke="#a78bfa" strokeWidth="4" />
          {/* Progress / XP bar */}
          <rect x="172" y="96" width="296" height="24" rx="12" fill="#1e293b" />
          <rect x="176" y="100" width="214" height="16" rx="8" fill="#22d3ee" />
          {/* Stars */}
          {[220, 320, 420].map((sx, idx) => (
            <polygon
              key={sx}
              points={`${sx},56 ${sx + 7},70 ${sx + 22},72 ${sx + 11},82 ${sx + 14},97 ${sx},89 ${sx - 14},97 ${sx - 11},82 ${sx - 22},72 ${sx - 7},70`}
              fill={idx < 2 ? '#facc15' : '#475569'}
            />
          ))}
          {/* Game Controller */}
          <g transform="translate(174, 178)">
            <path d="M 60 12 L 232 12 Q 282 12 292 78 L 296 112 Q 298 142 268 142 Q 246 142 222 108 L 70 108 Q 46 142 24 142 Q -6 142 -4 112 L 0 78 Q 10 12 60 12 Z" fill="#f8fafc" stroke="#0f172a" strokeWidth="5" />
            {/* D-pad */}
            <rect x="52" y="46" width="54" height="18" rx="4" fill="#1e293b" />
            <rect x="70" y="28" width="18" height="54" rx="4" fill="#1e293b" />
            {/* Action buttons */}
            <circle cx="212" cy="40" r="10" fill="#22c55e" />
            <circle cx="236" cy="58" r="10" fill="#ef4444" />
            <circle cx="192" cy="60" r="10" fill="#3b82f6" />
            <circle cx="214" cy="76" r="10" fill="#facc15" />
            {/* Center buttons */}
            <rect x="128" y="56" width="16" height="8" rx="4" fill="#64748b" />
            <rect x="152" y="56" width="16" height="8" rx="4" fill="#64748b" />
          </g>
        </svg>
      );

    case 'helado':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Puesto de paletas de hielo de colores en el festival escolar">
          <defs>
            <linearGradient id="hel-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffe4e6" />
              <stop offset="100%" stopColor="#fef3c7" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#hel-bg)" />
          {/* Festival bunting flags */}
          <path d="M 0 38 Q 320 96 640 38" fill="none" stroke="#9f1239" strokeWidth="3" />
          {[70, 150, 230, 310, 390, 470, 550].map((x, idx) => (
            <polygon
              key={x}
              points={`${x - 20},${52 + Math.sin(idx) * 8} ${x + 20},${52 + Math.sin(idx) * 8} ${x},${88 + Math.sin(idx) * 8}`}
              fill={['#f43f5e', '#f59e0b', '#06b6d4', '#10b981'][idx % 4]}
            />
          ))}
          {/* Striped popsicle cart */}
          <g transform="translate(110, 108)">
            {/* Awning */}
            <rect x="-16" y="0" width="452" height="44" rx="12" fill="#e11d48" stroke="#881337" strokeWidth="4" />
            {[24, 104, 184, 264, 344].map((x) => (
              <rect key={x} x={x} y="0" width="40" height="44" fill="#ffffff" />
            ))}
            {/* Support poles */}
            <rect x="8" y="44" width="12" height="106" fill="#78350f" />
            <rect x="400" y="44" width="12" height="106" fill="#78350f" />
            {/* Counter */}
            <rect x="0" y="148" width="420" height="82" rx="10" fill="#ffffff" stroke="#be123c" strokeWidth="4" />
            <rect x="18" y="166" width="384" height="46" rx="8" fill="#fecdd3" />
            {/* Colorful popsicles */}
            {[
              { x: 64, color: '#f43f5e', top: '#fb7185' },
              { x: 152, color: '#f59e0b', top: '#fcd34d' },
              { x: 240, color: '#10b981', top: '#6ee7b7' },
              { x: 328, color: '#3b82f6', top: '#93c5fd' },
            ].map((p) => (
              <g key={p.x} transform={`translate(${p.x}, 78)`}>
                <rect x="12" y="56" width="14" height="40" rx="5" fill="#d97706" />
                <rect x="-6" y="-8" width="50" height="70" rx="22" fill={p.color} stroke="#0f172a" strokeWidth="3" />
                <rect x="4" y="6" width="12" height="38" rx="6" fill={p.top} opacity="0.65" />
              </g>
            ))}
          </g>
        </svg>
      );

    case 'impresora':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Impresora 3D escolar con carrete de filamento fabricando una pirámide">
          <defs>
            <linearGradient id="imp-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#imp-bg)" />
          {/* Desk */}
          <rect x="0" y="308" width="640" height="52" fill="#475569" />
          {/* Filament spool holder on left */}
          <g transform="translate(116, 152)">
            <circle cx="0" cy="0" r="64" fill="#1e293b" stroke="#0f172a" strokeWidth="5" />
            <circle cx="0" cy="0" r="46" fill="none" stroke="#3b82f6" strokeWidth="18" />
            <circle cx="0" cy="0" r="20" fill="#cbd5e1" />
            {/* Filament strand going to extruder */}
            <path d="M 42 -48 Q 112 -96 206 -52" fill="none" stroke="#2563eb" strokeWidth="5" strokeLinecap="round" />
          </g>
          {/* 3D printer gantry frame */}
          <g transform="translate(216, 48)">
            <rect x="0" y="0" width="290" height="260" rx="14" fill="#f8fafc" stroke="#1e293b" strokeWidth="10" />
            <rect x="18" y="218" width="254" height="18" rx="4" fill="#334155" />
            {/* X-axis rail */}
            <rect x="10" y="74" width="270" height="14" fill="#64748b" />
            {/* Print head / extruder */}
            <rect x="116" y="60" width="58" height="44" rx="8" fill="#0f172a" />
            <polygon points="134,104 156,104 145,128" fill="#f59e0b" />
            {/* Printed layered pyramid */}
            {[
              { y: 202, w: 120 },
              { y: 186, w: 100 },
              { y: 170, w: 80 },
              { y: 154, w: 60 },
              { y: 138, w: 40 },
            ].map((layer, idx) => (
              <rect
                key={idx}
                x={145 - layer.w / 2}
                y={layer.y}
                width={layer.w}
                height="14"
                rx="3"
                fill="#3b82f6"
                stroke="#1d4ed8"
                strokeWidth="2"
              />
            ))}
          </g>
          {/* Glowing indicator */}
          <circle cx="480" cy="284" r="6" fill="#22c55e" />
        </svg>
      );

    case 'estadio':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Gradas deportivas escalonadas junto a una cancha verde">
          <defs>
            <linearGradient id="est-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffedd5" />
              <stop offset="100%" stopColor="#fed7aa" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#est-sky)" />
          {/* Stadium spotlight pole */}
          <rect x="526" y="42" width="12" height="232" fill="#475569" />
          <rect x="492" y="28" width="80" height="32" rx="8" fill="#1e293b" />
          {[508, 532, 556].map((cx) => (
            <circle key={cx} cx={cx} cy="44" r="8" fill="#fef08a" />
          ))}
          {/* Green sports court */}
          <rect x="0" y="272" width="640" height="88" fill="#16a34a" />
          <line x1="0" y1="296" x2="640" y2="296" stroke="#ffffff" strokeWidth="4" />
          <circle cx="480" cy="318" r="24" fill="none" stroke="#ffffff" strokeWidth="4" />
          {/* Stepped Bleachers / Gradas */}
          {[
            { y: 230, w: 460, fill: '#ea580c', seats: 10 },
            { y: 186, w: 410, fill: '#f97316', seats: 9 },
            { y: 142, w: 360, fill: '#fb923c', seats: 8 },
            { y: 98, w: 310, fill: '#fdba74', seats: 7 },
          ].map((tier, rIdx) => (
            <g key={rIdx}>
              <rect x="42" y={tier.y} width={tier.w} height="44" fill="#cbd5e1" stroke="#475569" strokeWidth="3" />
              {Array.from({ length: tier.seats }).map((_, i) => (
                <rect
                  key={i}
                  x={56 + i * 42}
                  y={tier.y + 8}
                  width="28"
                  height="20"
                  rx="5"
                  fill={tier.fill}
                  stroke="#9a3412"
                  strokeWidth="2"
                />
              ))}
            </g>
          ))}
        </svg>
      );

    case 'horno':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Horno de cerámica calentándose con indicador digital de temperatura">
          <defs>
            <linearGradient id="hor-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fee2e2" />
              <stop offset="100%" stopColor="#ffedd5" />
            </linearGradient>
            <linearGradient id="hor-fire" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#ea580c" />
              <stop offset="60%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#fde047" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#hor-bg)" />
          {/* Countertop */}
          <rect x="0" y="302" width="640" height="58" fill="#78716c" />
          {/* Kiln / Oven body */}
          <g transform="translate(152, 58)">
            <rect x="0" y="0" width="336" height="244" rx="22" fill="#334155" stroke="#0f172a" strokeWidth="6" />
            {/* Control panel */}
            <rect x="24" y="20" width="288" height="44" rx="10" fill="#0f172a" />
            {/* Digital readout bars */}
            <rect x="44" y="32" width="112" height="20" rx="4" fill="#dc2626" opacity="0.25" />
            <text x="100" y="47" textAnchor="middle" fill="#fca5a5" fontSize="15" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              °C ▲
            </text>
            <circle cx="222" cy="42" r="10" fill="#f97316" />
            <circle cx="256" cy="42" r="10" fill="#64748b" />
            <circle cx="290" cy="42" r="10" fill="#22c55e" />
            {/* Warm glowing window */}
            <rect x="32" y="82" width="272" height="136" rx="16" fill="url(#hor-fire)" stroke="#0f172a" strokeWidth="5" />
            {/* Ceramic vase inside kiln */}
            <path d="M 148 206 L 136 168 Q 134 142 152 132 L 152 116 L 184 116 L 184 132 Q 202 142 200 168 L 188 206 Z" fill="#fef3c7" stroke="#9a3412" strokeWidth="3" />
            {/* Heat waves */}
            <path d="M 86 196 Q 74 166 86 136 Q 98 110 86 96" fill="none" stroke="#fef08a" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
            <path d="M 248 196 Q 236 166 248 136 Q 260 110 248 96" fill="none" stroke="#fef08a" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
          </g>
          {/* Side Thermometer */}
          <g transform="translate(534, 92)">
            <rect x="-12" y="0" width="24" height="138" rx="12" fill="#f8fafc" stroke="#334155" strokeWidth="4" />
            <rect x="-5" y="48" width="10" height="90" rx="5" fill="#dc2626" />
            <circle cx="0" cy="148" r="24" fill="#dc2626" stroke="#334155" strokeWidth="4" />
          </g>
        </svg>
      );

    case 'descarga':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Laptop mostrando barra de descarga de archivo avanzando">
          <defs>
            <linearGradient id="des-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#des-bg)" />
          {/* Cloud icon */}
          <path d="M 228 116 Q 204 116 204 94 Q 204 72 228 72 Q 238 42 276 42 Q 312 42 322 68 Q 354 68 354 94 Q 354 116 328 116 Z" fill="#ffffff" opacity="0.95" />
          {/* Laptop screen */}
          <rect x="116" y="138" width="408" height="170" rx="16" fill="#0f172a" stroke="#e2e8f0" strokeWidth="6" />
          <path d="M 80 308 L 560 308 L 538 332 L 102 332 Z" fill="#cbd5e1" />
          {/* Download arrow */}
          <path d="M 320 96 L 320 186 M 292 158 L 320 188 L 348 158" fill="none" stroke="#38bdf8" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          {/* Segmented progress bar */}
          <rect x="166" y="218" width="308" height="38" rx="12" fill="#1e293b" stroke="#38bdf8" strokeWidth="3" />
          {[176, 224, 272, 320, 368].map((bx, i) => (
            <rect key={bx} x={bx} y="226" width="40" height="22" rx="6" fill={i < 4 ? '#38bdf8' : '#0284c7'} opacity={i < 4 ? 1 : 0.4} />
          ))}
          {/* Label inside laptop */}
          <text x="320" y="286" textAnchor="middle" fill="#93c5fd" fontSize="16" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            MB / s
          </text>
        </svg>
      );

    case 'biblioteca':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Estanterías de madera en biblioteca escolar llenas de libros catalogados">
          <defs>
            <linearGradient id="lib-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="100%" stopColor="#fed7aa" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#lib-bg)" />
          {/* Large Wooden Bookcase */}
          <rect x="74" y="34" width="492" height="292" rx="12" fill="#78350f" stroke="#451a03" strokeWidth="6" />
          {/* Shelf bays */}
          {[56, 148, 240].map((y, sIdx) => (
            <g key={y}>
              <rect x="96" y={y} width="448" height="72" fill="#451a03" opacity="0.45" />
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((bIdx) => {
                const bx = 108 + bIdx * 35;
                const bh = 52 + ((bIdx + sIdx) % 3) * 8;
                const colors = ['#dc2626', '#2563eb', '#059669', '#d97706', '#7c3aed', '#0891b2'];
                if (sIdx === 2 && bIdx > 8) return null; // Space being filled
                return (
                  <g key={bIdx}>
                    <rect x={bx} y={y + 72 - bh} width="27" height={bh} rx="4" fill={colors[(bIdx + sIdx * 2) % colors.length]} stroke="#1e293b" strokeWidth="1.5" />
                    <rect x={bx + 4} y={y + 72 - 18} width="19" height="8" rx="2" fill="#fef3c7" opacity="0.9" />
                  </g>
                );
              })}
              {/* Wooden shelf plank */}
              <rect x="86" y={y + 72} width="468" height="14" rx="4" fill="#b45309" />
            </g>
          ))}
          {/* Floor */}
          <rect x="0" y="326" width="640" height="34" fill="#92400e" opacity="0.5" />
        </svg>
      );

    case 'globo':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Globo aerostático descendiendo entre nubes sobre colinas">
          <defs>
            <linearGradient id="glo-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#e0f2fe" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#glo-sky)" />
          {/* Clouds */}
          <ellipse cx="122" cy="96" rx="56" ry="22" fill="#ffffff" opacity="0.88" />
          <ellipse cx="520" cy="148" rx="64" ry="24" fill="#ffffff" opacity="0.85" />
          <ellipse cx="164" cy="216" rx="46" ry="18" fill="#ffffff" opacity="0.7" />
          {/* Distant hills */}
          <path d="M 0 286 Q 160 220 340 278 T 640 248 L 640 360 L 0 360 Z" fill="#16a34a" opacity="0.55" />
          <path d="M 0 310 Q 220 264 460 314 T 640 286 L 640 360 L 0 360 Z" fill="#15803d" opacity="0.8" />
          {/* Hot Air Balloon */}
          <g transform="translate(320, 128)">
            {/* Ropes */}
            <line x1="-18" y1="54" x2="-12" y2="86" stroke="#78350f" strokeWidth="3" />
            <line x1="18" y1="54" x2="12" y2="86" stroke="#78350f" strokeWidth="3" />
            {/* Envelope */}
            <path d="M 0 -92 C -76 -92 -84 -10 -30 56 L 30 56 C 84 -10 76 -92 0 -92 Z" fill="#e11d48" stroke="#881337" strokeWidth="4" />
            {/* Stripes */}
            <path d="M 0 -92 C -40 -92 -42 -10 -14 56 L 14 56 C 42 -10 40 -92 0 -92 Z" fill="#fbbf24" />
            <path d="M 0 -92 C -14 -92 -14 -10 -4 56 L 4 56 C 14 -10 14 -92 0 -92 Z" fill="#ffffff" opacity="0.85" />
            {/* Wicker basket */}
            <rect x="-20" y="86" width="40" height="32" rx="6" fill="#b45309" stroke="#78350f" strokeWidth="3" />
          </g>
          {/* Downward altitude descent arrow */}
          <g transform="translate(466, 152)">
            <line x1="0" y1="-44" x2="0" y2="44" stroke="#0f172a" strokeWidth="5" strokeDasharray="8 6" strokeLinecap="round" />
            <path d="M -14 28 L 0 48 L 14 28" fill="none" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case 'musica':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Audífonos y lista de canciones con ondas de sonido">
          <defs>
            <linearGradient id="mus-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fdf4ff" />
              <stop offset="100%" stopColor="#e0e7ff" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#mus-bg)" />
          {/* Playlist equalizer bars */}
          <g transform="translate(324, 92)">
            {[0, 34, 68, 102, 136, 170, 204].map((x, idx) => {
              const heights = [64, 118, 86, 152, 102, 134, 72];
              const colors = ['#d946ef', '#a855f7', '#6366f1', '#ec4899'];
              return (
                <rect
                  key={x}
                  x={x}
                  y={160 - heights[idx]}
                  width="22"
                  height={heights[idx]}
                  rx="11"
                  fill={colors[idx % colors.length]}
                />
              );
            })}
          </g>
          {/* Stylish Headphones */}
          <g transform="translate(182, 184)">
            <path d="M -86 14 A 86 86 0 0 1 86 14" fill="none" stroke="#312e81" strokeWidth="20" strokeLinecap="round" />
            <rect x="-102" y="-4" width="38" height="82" rx="18" fill="#c026d3" stroke="#312e81" strokeWidth="5" />
            <rect x="64" y="-4" width="38" height="82" rx="18" fill="#c026d3" stroke="#312e81" strokeWidth="5" />
          </g>
          {/* Musical notes floating */}
          <g transform="translate(466, 62)" fill="#7c3aed">
            <ellipse cx="0" cy="36" rx="12" ry="9" />
            <ellipse cx="38" cy="24" rx="12" ry="9" />
            <path d="M 10 34 L 10 -6 L 48 -18 L 48 22" fill="none" stroke="#7c3aed" strokeWidth="7" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case 'carpinteria':
      return (
        <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" className="w-full h-full" role="img" aria-label="Repisas modulares de madera con tornillos en taller de carpintería">
          <defs>
            <linearGradient id="car-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="100%" stopColor="#e7e5e4" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#car-bg)" />
          {/* Workbench top */}
          <rect x="0" y="294" width="640" height="66" fill="#78350f" opacity="0.35" />
          {/* Modular wooden shelving unit */}
          <g transform="translate(86, 62)">
            {/* Back panel */}
            <rect x="0" y="0" width="340" height="232" rx="8" fill="#fde68a" stroke="#78350f" strokeWidth="8" />
            {/* Vertical dividers forming modules */}
            <line x1="113" y1="0" x2="113" y2="232" stroke="#92400e" strokeWidth="14" />
            <line x1="226" y1="0" x2="226" y2="232" stroke="#92400e" strokeWidth="14" />
            {/* Horizontal shelf */}
            <line x1="0" y1="116" x2="340" y2="116" stroke="#92400e" strokeWidth="14" />
            {/* Visible metallic screw heads at joints */}
            {[0, 113, 226, 340].map((sx) => (
              <g key={sx}>
                <circle cx={sx} cy="16" r="5" fill="#475569" stroke="#f8fafc" strokeWidth="1.5" />
                <circle cx={sx} cy="116" r="5" fill="#475569" stroke="#f8fafc" strokeWidth="1.5" />
                <circle cx={sx} cy="216" r="5" fill="#475569" stroke="#f8fafc" strokeWidth="1.5" />
              </g>
            ))}
          </g>
          {/* Large Hammer & Screws accent on right */}
          <g transform="translate(514, 152) rotate(24)">
            <rect x="-8" y="-10" width="16" height="122" rx="6" fill="#d97706" stroke="#78350f" strokeWidth="3" />
            <rect x="-38" y="-44" width="76" height="36" rx="8" fill="#475569" stroke="#0f172a" strokeWidth="4" />
          </g>
          {/* Spare wood screws */}
          {[478, 514, 550].map((x) => (
            <g key={x} transform={`translate(${x}, 274)`}>
              <rect x="-10" y="0" width="20" height="8" rx="3" fill="#475569" />
              <rect x="-4" y="8" width="8" height="28" rx="2" fill="#94a3b8" />
            </g>
          ))}
        </svg>
      );

    default:
      return null;
  }
};
