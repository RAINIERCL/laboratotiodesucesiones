import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { ZoomIn, ZoomOut, Maximize, LocateFixed, Move, TrendingUp, Triangle, Expand, Minimize2, Eye, EyeOff, X } from 'lucide-react';
import { SequenceData } from '../types';

interface SequenceChartProps {
  data: SequenceData[];
  color?: string;
  isDark?: boolean;
  isProjecting?: boolean;
  showSlopeHint?: boolean;
  slope?: number;
  intercept?: number;
  xLabel?: string;
  yLabel?: string;
  xUnit?: string;
  yUnit?: string;
  highlightedN?: number | null;
  onHighlightN?: (n: number | null) => void;
  fitTrigger?: number;
  hideSlopeTools?: boolean;
}

interface ViewState {
  cx: number;
  cy: number;
  sx: number; // pixels per 1 unit in X
  sy: number; // pixels per 1 unit in Y
}

function niceStep(range: number, targetTicks: number): number {
  if (!Number.isFinite(range) || range <= 0) return 1;
  const rough = range / Math.max(2, targetTicks);
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / mag;
  if (norm <= 1.2) return 1 * mag;
  if (norm <= 2.4) return 2 * mag;
  if (norm <= 5.5) return 5 * mag;
  return 10 * mag;
}

function formatTick(val: number): string {
  if (Math.abs(val) < 1e-9) return '0';
  if (Math.abs(val) >= 10000 || (Math.abs(val) < 0.01 && val !== 0)) {
    return val.toExponential(1);
  }
  const rounded = Math.round(val * 100) / 100;
  return Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(1);
}

function formatSigned(val: number): string {
  const rounded = Math.round(val * 100) / 100;
  if (rounded > 0) return `+${rounded}`;
  if (rounded < 0) return `−${Math.abs(rounded)}`;
  return '0';
}

function formatMathNum(val: number): string {
  const rounded = Math.round(val * 100) / 100;
  if (rounded < 0) return `−${Math.abs(rounded)}`;
  return `${rounded}`;
}

function formatSubArg(val: number): string {
  const rounded = Math.round(val * 100) / 100;
  if (rounded < 0) return `(−${Math.abs(rounded)})`;
  return `${rounded}`;
}

const SequenceChart: React.FC<SequenceChartProps> = ({
  data,
  color = '#059669',
  isDark = false,
  isProjecting = false,
  showSlopeHint = false,
  slope,
  intercept,
  xLabel = 'n',
  yLabel = 'f(n)',
  xUnit = '',
  yUnit = '',
  highlightedN = null,
  onHighlightN,
  fitTrigger = 0,
  hideSlopeTools = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 680, h: 360 });
  const [view, setView] = useState<ViewState>({ cx: 2, cy: 10, sx: 48, sy: 16 });
  const [showFullLine, setShowFullLine] = useState<boolean>(true);
  const [showTriangle, setShowTriangle] = useState<boolean>(false);
  const [trianglePts, setTrianglePts] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragTriMode, setDragTriMode] = useState<'move' | 'start' | 'end' | null>(null);
  const [cursorCoord, setCursorCoord] = useState<{ x: number; y: number } | null>(null);
  const [pinnedN, setPinnedN] = useState<number | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showSlopeFormula, setShowSlopeFormula] = useState<boolean>(false);

  const isDraggingTri = dragTriMode !== null;
  const isLarge = isProjecting || isFullscreen;

  const hasAutoFittedRef = useRef<boolean>(false);
  const dragModeRef = useRef<'pan' | 'triangle-move' | 'triangle-start' | 'triangle-end' | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startCx: number;
    startCy: number;
    startPts: { x1: number; y1: number; x2: number; y2: number };
    moved: boolean;
  } | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchDistRef = useRef<number | null>(null);

  // Axis distinct colors
  const xAxisColor = isDark ? '#fb7185' : '#dc2626'; // Rojo coral
  const yAxisColor = isDark ? '#a78bfa' : '#7c3aed'; // Violeta
  const triFill = isDark ? 'rgba(251, 191, 36, 0.14)' : 'rgba(217, 119, 6, 0.11)';
  const triBorder = isDark ? '#fbbf24' : '#d97706';
  const gridMajorColor = isDark ? '#263244' : '#cbd5e1';
  const gridMinorColor = isDark ? '#162032' : '#eef2f6';
  const bgFill = isDark ? '#0b1220' : '#ffffff';
  const tickTextColor = isDark ? '#cbd5e1' : '#334155';

  // Resize observer for crisp vector dimensions
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Lock page scroll & allow exiting fullscreen with Escape
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  // Default pair for the resizable slope triangle when data first loads or resets
  const defaultTrianglePts = useMemo(() => {
    if (data.length < 2) return null;
    const p1 = data[0];
    const p2 = data[1];
    if (p2.n - p1.n === 0) return null;
    return { x1: p1.n, y1: p1.result, x2: p2.n, y2: p2.result };
  }, [data]);

  // Keep triangle initialized and ALWAYS anchored to valid plotted points
  const prevFitRef = useRef<number>(fitTrigger);
  useEffect(() => {
    const fitChanged = prevFitRef.current !== fitTrigger;
    if (fitChanged) {
      setShowTriangle(false);
      setShowSlopeFormula(false);
    }
    if (!defaultTrianglePts) {
      setTrianglePts(null);
      prevFitRef.current = fitTrigger;
      return;
    }
    const startExists =
      trianglePts !== null &&
      data.some((p) => Math.abs(p.n - trianglePts.x1) < 1e-3 && Math.abs(p.result - trianglePts.y1) < 1e-3);
    const endExists =
      trianglePts !== null &&
      data.some((p) => Math.abs(p.n - trianglePts.x2) < 1e-3 && Math.abs(p.result - trianglePts.y2) < 1e-3);
    const isDistinct =
      trianglePts !== null && Math.abs(trianglePts.x1 - trianglePts.x2) > 1e-3;

    if (trianglePts === null || fitChanged || !startExists || !endExists || !isDistinct) {
      setTrianglePts(defaultTrianglePts);
    }
    prevFitRef.current = fitTrigger;
  }, [defaultTrianglePts, trianglePts, fitTrigger, data]);

  // Active triangle metrics derived directly from the user-adjustable vertices
  const slopeTriangle = useMemo(() => {
    if (!trianglePts) return null;
    const pLeft = trianglePts.x1 <= trianglePts.x2
      ? { x: trianglePts.x1, y: trianglePts.y1 }
      : { x: trianglePts.x2, y: trianglePts.y2 };
    const pRight = trianglePts.x1 <= trianglePts.x2
      ? { x: trianglePts.x2, y: trianglePts.y2 }
      : { x: trianglePts.x1, y: trianglePts.y1 };
    const base = pRight.x - pLeft.x;
    const height = pRight.y - pLeft.y;
    const slopeVal = Math.abs(base) > 1e-9 ? height / base : null;
    return {
      left: pLeft,
      right: pRight,
      base: Math.round(base * 100) / 100,
      height: Math.round(height * 100) / 100,
      slopeVal,
    };
  }, [trianglePts]);

  const matchedStartN = useMemo(() => {
    if (!slopeTriangle) return '';
    const match = data.find(
      (p) => Math.abs(p.n - slopeTriangle.left.x) < 1e-3 && Math.abs(p.result - slopeTriangle.left.y) < 1e-3
    );
    return match ? String(match.n) : '';
  }, [data, slopeTriangle]);

  const matchedEndN = useMemo(() => {
    if (!slopeTriangle) return '';
    const match = data.find(
      (p) => Math.abs(p.n - slopeTriangle.right.x) < 1e-3 && Math.abs(p.result - slopeTriangle.right.y) < 1e-3
    );
    return match ? String(match.n) : '';
  }, [data, slopeTriangle]);

  const setTriangleVertexByN = useCallback(
    (which: 'start' | 'end', nValue: number) => {
      const target = data.find((p) => p.n === nValue);
      if (!target || !slopeTriangle) return;
      if (which === 'start') {
        if (Math.abs(target.n - slopeTriangle.right.x) < 1e-6) {
          // Swap neatly with current left so base stays > 0
          setTrianglePts({
            x1: target.n,
            y1: target.result,
            x2: slopeTriangle.left.x,
            y2: slopeTriangle.left.y,
          });
        } else {
          setTrianglePts({
            x1: target.n,
            y1: target.result,
            x2: slopeTriangle.right.x,
            y2: slopeTriangle.right.y,
          });
        }
      } else {
        if (Math.abs(target.n - slopeTriangle.left.x) < 1e-6) {
          setTrianglePts({
            x1: slopeTriangle.right.x,
            y1: slopeTriangle.right.y,
            x2: target.n,
            y2: target.result,
          });
        } else {
          setTrianglePts({
            x1: slopeTriangle.left.x,
            y1: slopeTriangle.left.y,
            x2: target.n,
            y2: target.result,
          });
        }
      }
      onHighlightN?.(target.n);
    },
    [data, slopeTriangle, onHighlightN]
  );

  const fitToData = useCallback(
    (points: SequenceData[], dims: { w: number; h: number }) => {
      const padX = isLarge ? 96 : 82;
      const padY = isLarge ? 74 : 64;
      const innerW = Math.max(120, dims.w - padX * 2);
      const innerH = Math.max(120, dims.h - padY * 2);

      if (points.length === 0) {
        setView({
          cx: 2,
          cy: 6,
          sx: innerW / 12,
          sy: innerH / 16,
        });
        return;
      }

      const xs = points.map((p) => p.n);
      const ys = points.map((p) => p.result);
      // Include origin so both colored axes stay clearly in frame
      const minX = Math.min(0, ...xs);
      const maxX = Math.max(0, ...xs);
      const minY = Math.min(0, ...ys);
      const maxY = Math.max(0, ...ys);

      const rawSpanX = Math.max(4, maxX - minX);
      const rawSpanY = Math.max(4, maxY - minY);
      const spanX = rawSpanX * 1.38;
      const spanY = rawSpanY * 1.44;

      setView({
        cx: (minX + maxX) / 2,
        cy: (minY + maxY) / 2,
        sx: innerW / spanX,
        sy: innerH / spanY,
      });
    },
    [isLarge]
  );

  // Auto-center when explicit trigger changes (switching modes, changing rule, opening a problem)
  useEffect(() => {
    hasAutoFittedRef.current = true;
    fitToData(data, size);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitTrigger]);

  // Auto-center automatically every time a new point is added/calculated!
  const prevPointsKeyRef = useRef<string>('');
  useEffect(() => {
    const key = data.map((p) => `${p.n}:${p.result}`).join('|');
    if (key !== prevPointsKeyRef.current) {
      if (data.length > 0 || !hasAutoFittedRef.current) {
        fitToData(data, size);
        hasAutoFittedRef.current = true;
      }
      prevPointsKeyRef.current = key;
    }
  }, [data, size, fitToData]);

  // Refit the plane once when entering or exiting fullscreen so points stay nicely centered
  const pendingRefitRef = useRef<boolean>(false);
  const prevFullscreenRef = useRef<boolean>(isFullscreen);
  useEffect(() => {
    if (prevFullscreenRef.current !== isFullscreen) {
      pendingRefitRef.current = true;
      prevFullscreenRef.current = isFullscreen;
    }
  }, [isFullscreen]);

  useEffect(() => {
    if (!pendingRefitRef.current) return;
    const id = requestAnimationFrame(() => {
      fitToData(data, size);
      pendingRefitRef.current = false;
    });
    return () => cancelAnimationFrame(id);
  }, [size.w, size.h, data, fitToData]);

  // Reset pinned highlight if point no longer exists
  useEffect(() => {
    if (pinnedN !== null && !data.some((p) => p.n === pinnedN)) {
      setPinnedN(null);
    }
  }, [data, pinnedN]);

  const toScreenX = useCallback((x: number) => size.w / 2 + (x - view.cx) * view.sx, [size.w, view.cx, view.sx]);
  const toScreenY = useCallback((y: number) => size.h / 2 - (y - view.cy) * view.sy, [size.h, view.cy, view.sy]);
  const toWorldX = useCallback((px: number) => view.cx + (px - size.w / 2) / view.sx, [size.w, view.cx, view.sx]);
  const toWorldY = useCallback((py: number) => view.cy - (py - size.h / 2) / view.sy, [size.h, view.cy, view.sy]);

  const zoomAt = useCallback((factor: number, anchorPx?: number, anchorPy?: number) => {
    const px = anchorPx ?? size.w / 2;
    const py = anchorPy ?? size.h / 2;
    setView((prev) => {
      const worldX = prev.cx + (px - size.w / 2) / prev.sx;
      const worldY = prev.cy - (py - size.h / 2) / prev.sy;
      const nextSx = Math.max(0.05, Math.min(260, prev.sx * factor));
      const nextSy = Math.max(0.05, Math.min(260, prev.sy * factor));
      return {
        cx: worldX - (px - size.w / 2) / nextSx,
        cy: worldY + (py - size.h / 2) / nextSy,
        sx: nextSx,
        sy: nextSy,
      };
    });
  }, [size.w, size.h]);

  // Non-passive wheel listener for cursor-centered GeoGebra zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.16 : 1 / 1.16;
      zoomAt(factor, px, py);
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [zoomAt]);

  const findNearestPoint = useCallback(
    (px: number, py: number, maxDist = 22): SequenceData | null => {
      let best: SequenceData | null = null;
      let bestDist = maxDist;
      for (const pt of data) {
        const sx = toScreenX(pt.n);
        const sy = toScreenY(pt.result);
        const d = Math.hypot(sx - px, sy - py);
        if (d < bestDist) {
          bestDist = d;
          best = pt;
        }
      }
      return best;
    },
    [data, toScreenX, toScreenY]
  );

  // Always returns the closest actual plotted point (no distance cutoff) so triangle vertices never float freely
  const findClosestSequencePoint = useCallback(
    (px: number, py: number, excludeN?: number): SequenceData | null => {
      let best: SequenceData | null = null;
      let bestDist = Infinity;
      for (const pt of data) {
        if (excludeN !== undefined && Math.abs(pt.n - excludeN) < 1e-6) continue;
        const d = Math.hypot(toScreenX(pt.n) - px, toScreenY(pt.result) - py);
        if (d < bestDist) {
          bestDist = d;
          best = pt;
        }
      }
      return best;
    },
    [data, toScreenX, toScreenY]
  );

  // Hit-test the two resizable vertices (start/end) before the triangle body
  const getTriangleDragTarget = useCallback(
    (px: number, py: number): 'triangle-start' | 'triangle-end' | 'triangle-move' | null => {
      if (hideSlopeTools || !showTriangle || !trianglePts) return null;
      const sx1 = toScreenX(trianglePts.x1);
      const sy1 = toScreenY(trianglePts.y1);
      const sx2 = toScreenX(trianglePts.x2);
      const sy2 = toScreenY(trianglePts.y2);

      const d1 = Math.hypot(px - sx1, py - sy1);
      const d2 = Math.hypot(px - sx2, py - sy2);
      const handleRadius = 20;
      if (d1 <= handleRadius && d1 <= d2) return 'triangle-start';
      if (d2 <= handleRadius) return 'triangle-end';

      const minX = Math.min(sx1, sx2) - 8;
      const maxX = Math.max(sx1, sx2) + 8;
      const minY = Math.min(sy1, sy2) - 10;
      const maxY = Math.max(sy1, sy2) + 10;
      if (px >= minX && px <= maxX && py >= minY && py <= maxY) return 'triangle-move';
      return null;
    },
    [hideSlopeTools, showTriangle, trianglePts, toScreenX, toScreenY]
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    activePointersRef.current.set(e.pointerId, { x: px, y: py });

    if (activePointersRef.current.size === 2) {
      const pts: Array<{ x: number; y: number }> = Array.from(activePointersRef.current.values());
      pinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      dragRef.current = null;
      dragModeRef.current = null;
      setDragTriMode(null);
      return;
    }

    const triTarget = getTriangleDragTarget(px, py);
    if (triTarget && trianglePts) {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragModeRef.current = triTarget;
      setDragTriMode(triTarget === 'triangle-start' ? 'start' : triTarget === 'triangle-end' ? 'end' : 'move');
      dragRef.current = {
        pointerId: e.pointerId,
        startX: px,
        startY: py,
        startCx: view.cx,
        startCy: view.cy,
        startPts: { ...trianglePts },
        moved: false,
      };
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    dragModeRef.current = 'pan';
    setIsDragging(true);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: px,
      startY: py,
      startCx: view.cx,
      startCy: view.cy,
      startPts: trianglePts ? { ...trianglePts } : { x1: 0, y1: 0, x2: 0, y2: 0 },
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: px, y: py });
    }

    // Two-finger pinch zoom
    if (activePointersRef.current.size === 2) {
      const pts: Array<{ x: number; y: number }> = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      if (pinchDistRef.current && dist > 10) {
        const factor = dist / pinchDistRef.current;
        if (Math.abs(factor - 1) > 0.01) {
          zoomAt(factor, midX, midY);
        }
      }
      pinchDistRef.current = dist;
      return;
    }

    // Resizing either vertex of the slope triangle: ALWAYS auto-adjusts strictly onto real plotted points!
    if (
      dragRef.current &&
      (dragModeRef.current === 'triangle-start' || dragModeRef.current === 'triangle-end') &&
      dragRef.current.pointerId === e.pointerId
    ) {
      const dx = px - dragRef.current.startX;
      const dy = py - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 2) dragRef.current.moved = true;

      if (dragModeRef.current === 'triangle-start') {
        const snapped = findClosestSequencePoint(px, py, dragRef.current.startPts.x2);
        if (snapped) {
          onHighlightN?.(snapped.n);
          setTrianglePts({ ...dragRef.current.startPts, x1: snapped.n, y1: snapped.result });
        }
      } else {
        const snapped = findClosestSequencePoint(px, py, dragRef.current.startPts.x1);
        if (snapped) {
          onHighlightN?.(snapped.n);
          setTrianglePts({ ...dragRef.current.startPts, x2: snapped.n, y2: snapped.result });
        }
      }
      return;
    }

    // Translating the triangle body: ALWAYS auto-adjusts both vertices cleanly onto actual plotted points!
    if (dragRef.current && dragModeRef.current === 'triangle-move' && dragRef.current.pointerId === e.pointerId) {
      const dx = px - dragRef.current.startX;
      const dy = py - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 2) dragRef.current.moved = true;

      const deltaWX = dx / view.sx;
      const spanX = Math.abs(dragRef.current.startPts.x2 - dragRef.current.startPts.x1);
      const desiredStartX = Math.min(dragRef.current.startPts.x1, dragRef.current.startPts.x2) + deltaWX;

      // Pick plotted point nearest to the desired left anchor (leaving at least 1 other point)
      let bestStart = data[0];
      let bestStartDist = Infinity;
      for (const pt of data) {
        const d = Math.abs(pt.n - desiredStartX);
        if (d < bestStartDist) {
          bestStartDist = d;
          bestStart = pt;
        }
      }

      if (!bestStart) return;

      // Pick distinct plotted point closest to desired end span (prefers same spanX when possible)
      const desiredEndX = bestStart.n + spanX;
      let bestEnd: SequenceData | null = null;
      let bestEndDist = Infinity;
      for (const pt of data) {
        if (Math.abs(pt.n - bestStart.n) < 1e-6) continue;
        const d = Math.abs(pt.n - desiredEndX);
        if (d < bestEndDist) {
          bestEndDist = d;
          bestEnd = pt;
        }
      }

      if (bestStart && bestEnd) {
        onHighlightN?.(bestStart.n);
        setTrianglePts({
          x1: bestStart.n,
          y1: bestStart.result,
          x2: bestEnd.n,
          y2: bestEnd.result,
        });
      }
      return;
    }

    // Panning the Cartesian plane
    if (dragRef.current && dragModeRef.current === 'pan' && dragRef.current.pointerId === e.pointerId) {
      const { startX, startY, startCx, startCy } = dragRef.current;
      const dx = px - startX;
      const dy = py - startY;
      if (Math.hypot(dx, dy) > 3) {
        dragRef.current.moved = true;
      }
      setView((prev) => ({
        ...prev,
        cx: startCx - dx / prev.sx,
        cy: startCy + dy / prev.sy,
      }));
      return;
    }

    setCursorCoord({ x: toWorldX(px), y: toWorldY(py) });
    const nearest = findNearestPoint(px, py);
    if (onHighlightN) {
      onHighlightN(nearest ? nearest.n : pinnedN);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchDistRef.current = null;
    }

    if (dragRef.current && dragRef.current.pointerId === e.pointerId) {
      const wasClick = !dragRef.current.moved && dragModeRef.current === 'pan';
      dragRef.current = null;
      dragModeRef.current = null;
      setIsDragging(false);
      setDragTriMode(null);
      if (wasClick) {
        const nearest = findNearestPoint(px, py, 26);
        if (nearest) {
          setPinnedN((prev) => (prev === nearest.n ? null : nearest.n));
          onHighlightN?.(nearest.n);
        } else {
          setPinnedN(null);
          onHighlightN?.(null);
        }
      }
    }
  };

  const handlePointerLeave = () => {
    setCursorCoord(null);
    if (!dragRef.current) {
      onHighlightN?.(pinnedN);
    }
  };

  const resetOrigin = () => {
    const padX = 62;
    const padY = 56;
    const innerW = Math.max(120, size.w - padX * 2);
    const innerH = Math.max(120, size.h - padY * 2);
    setView({
      cx: 0,
      cy: 0,
      sx: innerW / 16,
      sy: innerH / 16,
    });
  };

  // World bounds currently visible
  const minWorldX = toWorldX(0);
  const maxWorldX = toWorldX(size.w);
  const minWorldY = toWorldY(size.h);
  const maxWorldY = toWorldY(0);

  const stepX = niceStep(maxWorldX - minWorldX, Math.min(10, Math.floor(size.w / (isLarge ? 94 : 78))));
  const stepY = niceStep(maxWorldY - minWorldY, Math.min(8, Math.floor(size.h / (isLarge ? 70 : 58))));

  const xTicks = useMemo(() => {
    const arr: number[] = [];
    const start = Math.floor(minWorldX / stepX) * stepX;
    let safety = 0;
    for (let x = start; x <= maxWorldX + stepX && safety < 60; x += stepX, safety++) {
      arr.push(Math.round(x * 1e6) / 1e6);
    }
    return arr;
  }, [minWorldX, maxWorldX, stepX]);

  const yTicks = useMemo(() => {
    const arr: number[] = [];
    const start = Math.floor(minWorldY / stepY) * stepY;
    let safety = 0;
    for (let y = start; y <= maxWorldY + stepY && safety < 60; y += stepY, safety++) {
      arr.push(Math.round(y * 1e6) / 1e6);
    }
    return arr;
  }, [minWorldY, maxWorldY, stepY]);

  const tickFontSize = isLarge ? 21 : 15.5;
  const maxYTickChars = useMemo(
    () => yTicks.reduce((max, ty) => Math.max(max, formatTick(ty).length), 2),
    [yTicks]
  );
  const yLabelPadLeft = Math.max(58, maxYTickChars * (tickFontSize * 0.68) + 20);

  const originX = toScreenX(0);
  const originY = toScreenY(0);
  const xAxisVisible = originY >= -2 && originY <= size.h + 2;
  const yAxisVisible = originX >= -2 && originX <= size.w + 2;
  const xLabelBaselineY = Math.max(tickFontSize + 12, Math.min(size.h - 12, originY + tickFontSize + 11));
  const yLabelPosX = Math.max(yLabelPadLeft, Math.min(size.w - 10, originX - 10));

  const activePoint = useMemo(() => {
    const targetN = highlightedN ?? pinnedN;
    if (targetN === null) return null;
    return data.find((p) => p.n === targetN) ?? null;
  }, [data, highlightedN, pinnedN]);

  const extendedLineCoords = useMemo(() => {
    if (!showFullLine || !showSlopeHint || slope === undefined || intercept === undefined) return null;
    const x1 = minWorldX - stepX;
    const x2 = maxWorldX + stepX;
    return {
      sx1: toScreenX(x1),
      sy1: toScreenY(slope * x1 + intercept),
      sx2: toScreenX(x2),
      sy2: toScreenY(slope * x2 + intercept),
    };
  }, [showFullLine, showSlopeHint, slope, intercept, minWorldX, maxWorldX, stepX, toScreenX, toScreenY]);

  const polylinePoints = useMemo(
    () => data.map((p) => `${toScreenX(p.n)},${toScreenY(p.result)}`).join(' '),
    [data, toScreenX, toScreenY]
  );

  const tooltipPos = useMemo(() => {
    if (!activePoint) return null;
    const px = toScreenX(activePoint.n);
    const py = toScreenY(activePoint.result);
    const cardW = isLarge ? 236 : 196;
    const cardH = isLarge ? 86 : 72;
    let left = px + 20;
    let top = py - cardH - 14;
    if (left + cardW > size.w - 10) left = px - cardW - 20;
    if (left < 10) left = 10;
    if (top < 10) top = py + 20;
    if (top + cardH > size.h - 10) top = size.h - cardH - 10;
    return { left, top, px, py };
  }, [activePoint, toScreenX, toScreenY, size.w, size.h, isLarge]);

  // Compute screen coordinates for the SINGLE RESIZABLE slope triangle
  const triGeometry = useMemo(() => {
    if (hideSlopeTools || !showTriangle || !slopeTriangle || !trianglePts) return null;
    const x1 = toScreenX(slopeTriangle.left.x);
    const y1 = toScreenY(slopeTriangle.left.y);
    const x2 = toScreenX(slopeTriangle.right.x);
    const y2 = toScreenY(slopeTriangle.right.y);
    const cornerX = x2;
    const cornerY = y1;

    const isPositiveSlope = slopeTriangle.height >= 0;
    const rightAngleSize = Math.min(12, Math.abs(x2 - x1) * 0.35, Math.abs(y2 - y1) * 0.35);
    const sqPath =
      rightAngleSize >= 5
        ? `M ${cornerX - rightAngleSize} ${cornerY} L ${cornerX - rightAngleSize} ${
            cornerY + (isPositiveSlope ? -rightAngleSize : rightAngleSize)
          } L ${cornerX} ${cornerY + (isPositiveSlope ? -rightAngleSize : rightAngleSize)}`
        : null;

    const startMatched = data.some(
      (p) => Math.abs(p.n - slopeTriangle.left.x) < 1e-3 && Math.abs(p.result - slopeTriangle.left.y) < 1e-3
    );
    const endMatched = data.some(
      (p) => Math.abs(p.n - slopeTriangle.right.x) < 1e-3 && Math.abs(p.result - slopeTriangle.right.y) < 1e-3
    );

    const triFont = isLarge ? 23 : 17;
    const baseText = `base: ${slopeTriangle.base}`;
    const heightText = `alt: ${formatSigned(slopeTriangle.height)}`;
    const baseW = Math.max(isLarge ? 124 : 100, baseText.length * (triFont * 0.66) + (isLarge ? 30 : 24));
    const heightW = Math.max(isLarge ? 124 : 100, heightText.length * (triFont * 0.66) + (isLarge ? 30 : 24));
    const badgeH = isLarge ? 44 : 34;

    const baseLabelX = Math.max(baseW / 2 + 12, Math.min(size.w - baseW / 2 - 12, (x1 + cornerX) / 2));
    const baseLabelY = Math.max(badgeH / 2 + 10, Math.min(size.h - badgeH / 2 - 10, isPositiveSlope ? cornerY + badgeH / 2 + 14 : cornerY - badgeH / 2 - 14));

    const placeHeightLeft = cornerX + 16 + heightW > size.w - 12;
    const heightLabelX = placeHeightLeft ? Math.max(10, cornerX - heightW - 14) : cornerX + 14;
    const heightLabelY = Math.max(badgeH / 2 + 10, Math.min(size.h - badgeH / 2 - 10, (cornerY + y2) / 2));

    // Also compute raw handle screen positions so A and B stay attached to the user's dragged endpoints
    const h1x = toScreenX(trianglePts.x1);
    const h1y = toScreenY(trianglePts.y1);
    const h2x = toScreenX(trianglePts.x2);
    const h2y = toScreenY(trianglePts.y2);

    return {
      x1,
      y1,
      x2,
      y2,
      cornerX,
      cornerY,
      h1x,
      h1y,
      h2x,
      h2y,
      sqPath,
      baseLabelX,
      baseLabelY,
      baseW,
      heightLabelX,
      heightLabelY,
      heightW,
      isMatched: startMatched && endMatched,
      baseText,
      heightText,
    };
  }, [hideSlopeTools, showTriangle, slopeTriangle, trianglePts, toScreenX, toScreenY, data, size.w, size.h, isLarge]);

  const chartHeightClass = isFullscreen
    ? 'flex-1 min-h-0'
    : isProjecting
    ? 'h-[400px] lg:h-[470px]'
    : 'h-[320px] lg:h-[390px]';

  return (
    <section
      aria-label="Plano cartesiano interactivo"
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 w-screen h-screen bg-white dark:bg-slate-950 p-4 sm:p-6 flex flex-col'
          : `bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm transition-colors flex flex-col ${isProjecting ? 'p-4 sm:p-5' : 'p-4 sm:p-5'}`
      }
    >
      {/* Header + Distinct Axis Color Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <h2 className={`font-display font-bold tracking-tight text-slate-900 dark:text-white ${isLarge ? 'text-2xl' : 'text-lg'}`}>
            Plano cartesiano
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap" style={{ color: xAxisColor }}>
              <span className="w-4 h-0.5 rounded-full inline-block" style={{ backgroundColor: xAxisColor }} />
              Eje X ({xLabel})
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap" style={{ color: yAxisColor }}>
              <span className="w-4 h-0.5 rounded-full inline-block" style={{ backgroundColor: yAxisColor }} />
              Eje Y ({yLabel})
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap" style={{ color }}>
              <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: color }} />
              Sucesión
            </span>
          </div>
        </div>

        {/* GeoGebra-style zoom/pan/triangle controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {!hideSlopeTools && slopeTriangle && (
            <button
              type="button"
              onClick={() => setShowTriangle((prev) => !prev)}
              title="Mostrar u ocultar el triángulo de pendiente desplazable"
              className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap ${
                showTriangle
                  ? 'border-amber-400/80 dark:border-amber-500/60 bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Triangle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Triángulo Δ</span>
            </button>
          )}
          {!hideSlopeTools && slopeTriangle && showTriangle && (
            <button
              type="button"
              onClick={() => setShowSlopeFormula((prev) => !prev)}
              aria-pressed={showSlopeFormula}
              title={showSlopeFormula ? 'Ocultar el cálculo de la pendiente' : 'Mostrar el cálculo de la pendiente'}
              className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                showSlopeFormula
                  ? 'border-amber-500 bg-amber-500 text-white hover:bg-amber-600 dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300'
                  : 'border-amber-300 dark:border-amber-500/50 bg-white dark:bg-slate-800 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/15'
              }`}
            >
              {showSlopeFormula ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>Fórmula m</span>
            </button>
          )}
          {showSlopeHint && slope !== undefined && (
            <button
              type="button"
              onClick={() => setShowFullLine((prev) => !prev)}
              title="Mostrar u ocultar la recta completa"
              className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap ${
                showFullLine
                  ? 'border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Recta</span>
            </button>
          )}
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-0.5">
            <button
              type="button"
              onClick={() => zoomAt(1.3)}
              aria-label="Acercar zoom"
              title="Acercar (+)"
              className="w-7 h-7 rounded-md flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 transition-colors"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => zoomAt(1 / 1.3)}
              aria-label="Alejar zoom"
              title="Alejar (−)"
              className="w-7 h-7 rounded-md flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 transition-colors"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => fitToData(data, size)}
              aria-label="Encuadrar puntos"
              title="Centrar todos los puntos"
              className="h-7 px-2 rounded-md flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              <Maximize className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ajustar</span>
            </button>
            <button
              type="button"
              onClick={resetOrigin}
              aria-label="Centrar en el origen (0,0)"
              title="Ir al origen (0, 0)"
              className="w-7 h-7 rounded-md flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 transition-colors"
            >
              <LocateFixed className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Ver gráfica en pantalla completa'}
            title={isFullscreen ? 'Salir de pantalla completa (Esc)' : 'Ver en pantalla completa'}
            className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              isFullscreen
                ? 'border-blue-600 bg-blue-600 hover:bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-500 dark:hover:bg-blue-400 dark:text-slate-950'
                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Expand className="w-3.5 h-3.5" />}
            <span>{isFullscreen ? 'Salir' : 'Pantalla completa'}</span>
          </button>
        </div>
      </div>

      {/* Collapsible LaTeX-style slope formula strip (outside SVG so it never blocks the graph) */}
      {!hideSlopeTools && slopeTriangle && showTriangle && showSlopeFormula && (
        <div
          aria-label="Cálculo de la pendiente"
          className={`mb-3 rounded-2xl border-2 border-amber-500 dark:border-amber-400 bg-amber-50/80 dark:bg-slate-900 shadow-md px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 text-slate-900 dark:text-white ${
            isLarge ? 'text-2xl sm:text-3xl lg:text-[2rem]' : 'text-lg sm:text-2xl'
          }`}
        >
          <div className="flex flex-wrap items-center justify-center flex-1 gap-x-3 sm:gap-x-4 gap-y-2.5 leading-none">
            <span className="font-serif italic font-extrabold text-[1.18em] text-slate-900 dark:text-white">m</span>
            <span className="font-extrabold text-slate-800 dark:text-slate-100">=</span>
            {/* Generic formula fraction */}
            <span className="inline-flex flex-col items-center px-1 align-middle font-serif">
              <span
                className="border-b-[3px] border-slate-900 dark:border-slate-100 px-2 pb-1.5 text-[0.95em] font-extrabold whitespace-nowrap"
                style={{ color: yAxisColor }}
              >
                <span className="italic">y</span><sub className="text-[0.72em] font-extrabold">2</sub> − <span className="italic">y</span><sub className="text-[0.72em] font-extrabold">1</sub>
              </span>
              <span
                className="pt-1.5 text-[0.95em] font-extrabold whitespace-nowrap"
                style={{ color: xAxisColor }}
              >
                <span className="italic">x</span><sub className="text-[0.72em] font-extrabold">2</sub> − <span className="italic">x</span><sub className="text-[0.72em] font-extrabold">1</sub>
              </span>
            </span>
            <span className="font-extrabold text-slate-800 dark:text-slate-100">=</span>
            {/* Substituted points fraction */}
            <span className="inline-flex flex-col items-center px-1 align-middle font-mono tabular-nums">
              <span
                className="border-b-[3px] border-slate-900 dark:border-slate-100 px-2 pb-1.5 text-[1.04em] font-extrabold whitespace-nowrap"
                style={{ color: yAxisColor }}
              >
                {formatMathNum(slopeTriangle.right.y)} − {formatSubArg(slopeTriangle.left.y)}
              </span>
              <span
                className="pt-1.5 text-[1.04em] font-extrabold whitespace-nowrap"
                style={{ color: xAxisColor }}
              >
                {formatMathNum(slopeTriangle.right.x)} − {formatSubArg(slopeTriangle.left.x)}
              </span>
            </span>
            <span className="font-extrabold text-slate-800 dark:text-slate-100">=</span>
            {/* Delta fraction */}
            <span className="inline-flex flex-col items-center px-1 align-middle font-mono tabular-nums">
              <span
                className="border-b-[3px] border-slate-900 dark:border-slate-100 px-2.5 pb-1.5 text-[1.08em] font-extrabold whitespace-nowrap"
                style={{ color: yAxisColor }}
              >
                {formatMathNum(slopeTriangle.height)}
              </span>
              <span
                className="pt-1.5 text-[1.08em] font-extrabold whitespace-nowrap"
                style={{ color: xAxisColor }}
              >
                {formatMathNum(slopeTriangle.base)}
              </span>
            </span>
            <span className="font-extrabold text-slate-800 dark:text-slate-100">=</span>
            <span className="font-mono font-extrabold text-[1.22em] text-amber-950 dark:text-amber-100 bg-amber-200/80 dark:bg-amber-500/35 border-[3px] border-amber-500 dark:border-amber-400 rounded-2xl px-3.5 py-1.5 tabular-nums whitespace-nowrap shadow-sm">
              {slopeTriangle.slopeVal !== null ? formatMathNum(slopeTriangle.slopeVal) : 'indef.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowSlopeFormula(false)}
            aria-label="Ocultar fórmula de la pendiente"
            title="Ocultar fórmula"
            className="shrink-0 w-9 h-9 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-amber-200/80 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Interactive SVG Canvas */}
      <div
        ref={containerRef}
        className={`relative w-full ${chartHeightClass} rounded-xl border border-slate-200 dark:border-slate-700/80 overflow-hidden select-none touch-none`}
        style={{ backgroundColor: bgFill }}
      >
        <svg
          width={size.w}
          height={size.h}
          className={`block w-full h-full ${isDragging || isDraggingTri ? 'cursor-grabbing' : 'cursor-grab'}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerLeave}
        >
          <defs>
            <marker id="arrow-x-pos" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill={xAxisColor} />
            </marker>
            <marker id="arrow-y-pos" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill={yAxisColor} />
            </marker>
          </defs>

          {/* Subtle half-step minor gridlines */}
          {xTicks.map((tx) => (
            <line key={`mx-${tx}`} x1={toScreenX(tx + stepX / 2)} y1={0} x2={toScreenX(tx + stepX / 2)} y2={size.h} stroke={gridMinorColor} strokeWidth="1" />
          ))}
          {yTicks.map((ty) => (
            <line key={`my-${ty}`} x1={0} y1={toScreenY(ty + stepY / 2)} x2={size.w} y2={toScreenY(ty + stepY / 2)} stroke={gridMinorColor} strokeWidth="1" />
          ))}

          {/* Major gridlines */}
          {xTicks.map((tx) => {
            if (Math.abs(tx) < 1e-9) return null;
            return <line key={`gx-${tx}`} x1={toScreenX(tx)} y1={0} x2={toScreenX(tx)} y2={size.h} stroke={gridMajorColor} strokeWidth="1" />;
          })}
          {yTicks.map((ty) => {
            if (Math.abs(ty) < 1e-9) return null;
            return <line key={`gy-${ty}`} x1={0} y1={toScreenY(ty)} x2={size.w} y2={toScreenY(ty)} stroke={gridMajorColor} strokeWidth="1" />;
          })}

          {/* Distinctly Colored X Axis (Rojo coral) */}
          {xAxisVisible && (
            <g>
              <line x1={0} y1={originY} x2={size.w - 4} y2={originY} stroke={xAxisColor} strokeWidth="2.8" markerEnd="url(#arrow-x-pos)" />
              <text
                x={size.w - 14}
                y={originY > 32 ? originY - 12 : originY + (isLarge ? 26 : 22)}
                textAnchor="end"
                fill={xAxisColor}
                fontSize={isLarge ? 20 : 15.5}
                fontWeight="800"
                fontFamily="Outfit, sans-serif"
              >
                X ({xLabel})
              </text>
            </g>
          )}

          {/* Distinctly Colored Y Axis (Violeta) */}
          {yAxisVisible && (
            <g>
              <line x1={originX} y1={size.h} x2={originX} y2={6} stroke={yAxisColor} strokeWidth="3.2" markerEnd="url(#arrow-y-pos)" />
              <text
                x={originX < size.w - 125 ? originX + 14 : originX - 14}
                y={isLarge ? 28 : 24}
                textAnchor={originX < size.w - 125 ? 'start' : 'end'}
                fill={yAxisColor}
                fontSize={isLarge ? 20 : 15.5}
                fontWeight="800"
                fontFamily="Outfit, sans-serif"
              >
                Y ({yLabel})
              </text>
            </g>
          )}

          {/* Subtle pinned edge strips when axes scroll off-screen so numbers stay super sharp */}
          {!xAxisVisible && (
            <rect x={0} y={Math.max(0, xLabelBaselineY - tickFontSize - 4)} width={size.w} height={tickFontSize + 10} fill={bgFill} fillOpacity="0.92" />
          )}
          {!yAxisVisible && (
            <rect x={0} y={0} width={yLabelPadLeft + 6} height={size.h} fill={bgFill} fillOpacity="0.92" />
          )}

          {/* Tick marks & crisp haloed numeric labels for X axis */}
          {xTicks.map((tx) => {
            if (Math.abs(tx) < 1e-9) return null;
            const sx = toScreenX(tx);
            if (sx < yLabelPadLeft * 0.45 + 10 || sx > size.w - 28) return null;
            const label = formatTick(tx);
            const pillW = Math.max(22, label.length * (tickFontSize * 0.64) + 10);
            const pillH = tickFontSize + 6;
            return (
              <g key={`tx-${tx}`}>
                {xAxisVisible && <line x1={sx} y1={originY - 5} x2={sx} y2={originY + 5} stroke={xAxisColor} strokeWidth="2.2" />}
                <rect
                  x={sx - pillW / 2}
                  y={xLabelBaselineY - tickFontSize - 1}
                  width={pillW}
                  height={pillH}
                  rx="4"
                  fill={bgFill}
                  fillOpacity="0.9"
                />
                <text
                  x={sx}
                  y={xLabelBaselineY}
                  textAnchor="middle"
                  fill={xAxisVisible ? xAxisColor : tickTextColor}
                  fontSize={tickFontSize}
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* Tick marks & crisp haloed numeric labels for Y axis */}
          {yTicks.map((ty) => {
            if (Math.abs(ty) < 1e-9) return null;
            const sy = toScreenY(ty);
            if (sy < tickFontSize + 8 || sy > size.h - 24) return null;
            const label = formatTick(ty);
            const pillW = Math.max(24, label.length * (tickFontSize * 0.64) + 10);
            const pillH = tickFontSize + 6;
            return (
              <g key={`ty-${ty}`}>
                {yAxisVisible && <line x1={originX - 5} y1={sy} x2={originX + 5} y2={sy} stroke={yAxisColor} strokeWidth="2.2" />}
                <rect
                  x={yLabelPosX - pillW + 4}
                  y={sy - pillH / 2 + 1}
                  width={pillW}
                  height={pillH}
                  rx="4"
                  fill={bgFill}
                  fillOpacity="0.9"
                />
                <text
                  x={yLabelPosX}
                  y={sy + tickFontSize * 0.35}
                  textAnchor="end"
                  fill={yAxisVisible ? yAxisColor : tickTextColor}
                  fontSize={tickFontSize}
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* Origin label 0 */}
          {xAxisVisible && yAxisVisible && originX > 26 && originX < size.w - 18 && originY > 18 && originY < size.h - 24 && (() => {
            const zeroW = tickFontSize * 0.8 + 10;
            const zeroH = tickFontSize + 8;
            return (
              <g>
                <rect
                  x={originX - zeroW - 4}
                  y={originY + 6}
                  width={zeroW}
                  height={zeroH}
                  rx="5"
                  fill={bgFill}
                  fillOpacity="0.94"
                />
                <text
                  x={originX - 9}
                  y={originY + tickFontSize + 8}
                  textAnchor="end"
                  fill={tickTextColor}
                  fontSize={tickFontSize}
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  0
                </text>
              </g>
            );
          })()}

          {/* Optional extended trend line */}
          {extendedLineCoords && (
            <line
              x1={extendedLineCoords.sx1}
              y1={extendedLineCoords.sy1}
              x2={extendedLineCoords.sx2}
              y2={extendedLineCoords.sy2}
              stroke={color}
              strokeWidth="2"
              strokeDasharray="6 6"
              opacity="0.4"
            />
          )}

          {/* Connected sequence polyline */}
          {data.length > 1 && (
            <polyline
              points={polylinePoints}
              fill="none"
              stroke={color}
              strokeWidth={isLarge ? 3.5 : 2.75}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          )}

          {/* SINGLE RESIZABLE & DRAGGABLE SLOPE TRIANGLE (Triángulo de pendiente) */}
          {triGeometry && slopeTriangle && (
            <g className="transition-opacity">
              {/* Shaded triangle body (drag to translate rigidly) */}
              <polygon
                points={`${triGeometry.x1},${triGeometry.y1} ${triGeometry.cornerX},${triGeometry.cornerY} ${triGeometry.x2},${triGeometry.y2}`}
                fill={triFill}
                stroke={triBorder}
                strokeWidth="1.5"
                strokeDasharray={triGeometry.isMatched ? 'none' : '4 3'}
                style={{ cursor: dragTriMode === 'move' ? 'grabbing' : 'grab' }}
              />

              {/* Base leg (horizontal Δx) in X-axis color */}
              <line
                x1={triGeometry.x1}
                y1={triGeometry.y1}
                x2={triGeometry.cornerX}
                y2={triGeometry.cornerY}
                stroke={xAxisColor}
                strokeWidth={isLarge ? 4.5 : 3.5}
                strokeLinecap="round"
              />

              {/* Height leg (vertical Δy) in Y-axis color */}
              <line
                x1={triGeometry.cornerX}
                y1={triGeometry.cornerY}
                x2={triGeometry.x2}
                y2={triGeometry.y2}
                stroke={yAxisColor}
                strokeWidth={isLarge ? 4.5 : 3.5}
                strokeLinecap="round"
              />

              {/* Right-angle marker ∟ */}
              {triGeometry.sqPath && (
                <path d={triGeometry.sqPath} fill="none" stroke={triBorder} strokeWidth={isLarge ? 2.8 : 2.2} />
              )}

              {/* Base measurement badge (width) */}
              <g transform={`translate(${triGeometry.baseLabelX}, ${triGeometry.baseLabelY})`} style={{ pointerEvents: 'none' }}>
                <rect
                  x={-triGeometry.baseW / 2}
                  y={isLarge ? -22 : -17}
                  width={triGeometry.baseW}
                  height={isLarge ? 44 : 34}
                  rx="10"
                  fill={isDark ? '#0f172a' : '#ffffff'}
                  stroke={xAxisColor}
                  strokeWidth={isLarge ? 3 : 2.5}
                />
                <text
                  x="0"
                  y={isLarge ? 8 : 6}
                  textAnchor="middle"
                  fill={xAxisColor}
                  fontSize={isLarge ? 23 : 17}
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {triGeometry.baseText}
                </text>
              </g>

              {/* Height measurement badge (altura) */}
              <g transform={`translate(${triGeometry.heightLabelX}, ${triGeometry.heightLabelY})`} style={{ pointerEvents: 'none' }}>
                <rect
                  x="0"
                  y={isLarge ? -22 : -17}
                  width={triGeometry.heightW}
                  height={isLarge ? 44 : 34}
                  rx="10"
                  fill={isDark ? '#0f172a' : '#ffffff'}
                  stroke={yAxisColor}
                  strokeWidth={isLarge ? 3 : 2.5}
                />
                <text
                  x={triGeometry.heightW / 2}
                  y={isLarge ? 8 : 6}
                  textAnchor="middle"
                  fill={yAxisColor}
                  fontSize={isLarge ? 23 : 17}
                  fontWeight="800"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {triGeometry.heightText}
                </text>
              </g>

              {/* Right-angle corner dot */}
              <circle
                cx={triGeometry.cornerX}
                cy={triGeometry.cornerY}
                r="4"
                fill={isDark ? '#0f172a' : '#ffffff'}
                stroke={triBorder}
                strokeWidth="2"
              />

              {/* Resizable vertex handle A (start) */}
              <g style={{ cursor: 'crosshair' }}>
                <circle
                  cx={triGeometry.h1x}
                  cy={triGeometry.h1y}
                  r="13"
                  fill={triBorder}
                  fillOpacity={dragTriMode === 'start' ? 0.38 : 0.18}
                  stroke={triBorder}
                  strokeWidth="2"
                  strokeDasharray="3 2"
                />
                <circle
                  cx={triGeometry.h1x}
                  cy={triGeometry.h1y}
                  r="6"
                  fill={isDark ? '#0f172a' : '#ffffff'}
                  stroke={triBorder}
                  strokeWidth="2.5"
                />
              </g>

              {/* Resizable vertex handle B (end) */}
              <g style={{ cursor: 'crosshair' }}>
                <circle
                  cx={triGeometry.h2x}
                  cy={triGeometry.h2y}
                  r="13"
                  fill={triBorder}
                  fillOpacity={dragTriMode === 'end' ? 0.38 : 0.18}
                  stroke={triBorder}
                  strokeWidth="2"
                  strokeDasharray="3 2"
                />
                <circle
                  cx={triGeometry.h2x}
                  cy={triGeometry.h2y}
                  r="6"
                  fill={isDark ? '#0f172a' : '#ffffff'}
                  stroke={triBorder}
                  strokeWidth="2.5"
                />
              </g>
            </g>
          )}

          {/* Dashed projection lines to X and Y axes when hovering / selecting a point */}
          {activePoint && tooltipPos && (
            <g>
              <line
                x1={tooltipPos.px}
                y1={tooltipPos.py}
                x2={tooltipPos.px}
                y2={Math.max(0, Math.min(size.h, originY))}
                stroke={xAxisColor}
                strokeWidth="2"
                strokeDasharray="5 4"
                opacity="0.85"
              />
              <line
                x1={tooltipPos.px}
                y1={tooltipPos.py}
                x2={Math.max(0, Math.min(size.w, originX))}
                y2={tooltipPos.py}
                stroke={yAxisColor}
                strokeWidth="2"
                strokeDasharray="5 4"
                opacity="0.85"
              />
              {xAxisVisible && (() => {
                const projFont = isLarge ? 19 : 15;
                const xText = String(activePoint.n);
                const xW = Math.max(projFont * 1.9, xText.length * (projFont * 0.68) + 18);
                const xH = projFont + 12;
                return (
                  <g transform={`translate(${tooltipPos.px}, ${originY})`}>
                    <rect x={-xW / 2} y="8" width={xW} height={xH} rx="8" fill={xAxisColor} />
                    <text x="0" y={8 + xH * 0.68} textAnchor="middle" fill="#ffffff" fontSize={projFont} fontWeight="800" fontFamily="JetBrains Mono, monospace">
                      {xText}
                    </text>
                  </g>
                );
              })()}
              {yAxisVisible && (() => {
                const projFont = isLarge ? 19 : 15;
                const yText = String(activePoint.result);
                const yW = Math.max(projFont * 2.1, yText.length * (projFont * 0.68) + 18);
                const yH = projFont + 12;
                return (
                  <g transform={`translate(${Math.max(yW + 10, originX)}, ${tooltipPos.py})`}>
                    <rect x={-yW - 8} y={-yH / 2} width={yW} height={yH} rx="8" fill={yAxisColor} />
                    <text x={-yW / 2 - 8} y={projFont * 0.35} textAnchor="middle" fill="#ffffff" fontSize={projFont} fontWeight="800" fontFamily="JetBrains Mono, monospace">
                      {yText}
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* Data Points + Always-clear enlarged coordinate pills */}
          {(() => {
            const placedLabels: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
            const labelFont = isLarge ? 20 : 15.5;
            return data.map((pt) => {
              const sx = toScreenX(pt.n);
              const sy = toScreenY(pt.result);
              const isActive = activePoint?.n === pt.n;
              const coordText = `(${pt.n}, ${pt.result})`;
              const pillW = coordText.length * (labelFont * 0.65) + 20;
              const pillH = labelFont + 12;
              const lx = Math.max(pillW / 2 + 8, Math.min(size.w - pillW / 2 - 8, sx));
              const preferBelow = sy < pillH + 26;
              const ly = preferBelow ? sy + 22 + pillH / 2 : sy - 18 - pillH / 2;
              const rect = {
                x1: lx - pillW / 2 - 4,
                y1: ly - pillH / 2 - 3,
                x2: lx + pillW / 2 + 4,
                y2: ly + pillH / 2 + 3,
              };
              const inBounds = sx >= -12 && sx <= size.w + 12 && sy >= -12 && sy <= size.h + 12;
              const overlaps = placedLabels.some(
                (r) => !(rect.x2 < r.x1 || rect.x1 > r.x2 || rect.y2 < r.y1 || rect.y1 > r.y2)
              );
              const showCoordPill = inBounds && !isActive && !overlaps;
              if (showCoordPill) {
                placedLabels.push(rect);
              }
              return (
                <g key={pt.n}>
                  {isActive && <circle cx={sx} cy={sy} r={isLarge ? 22 : 16} fill={color} opacity="0.22" />}
                  <circle
                    cx={sx}
                    cy={sy}
                    r={isActive ? (isLarge ? 11.5 : 9) : (isLarge ? 9.5 : 7.5)}
                    fill={color}
                    stroke={isDark ? '#0f172a' : '#ffffff'}
                    strokeWidth={isActive ? 3.5 : 2.5}
                    style={{ cursor: 'pointer' }}
                  />
                  {showCoordPill && (
                    <g transform={`translate(${lx}, ${ly})`} style={{ pointerEvents: 'none' }}>
                      <rect
                        x={-pillW / 2}
                        y={-pillH / 2}
                        width={pillW}
                        height={pillH}
                        rx="8"
                        fill={isDark ? '#0f172a' : '#ffffff'}
                        fillOpacity="0.97"
                        stroke={color}
                        strokeOpacity="0.82"
                        strokeWidth="2"
                      />
                      <text
                        x="0"
                        y={labelFont * 0.35}
                        textAnchor="middle"
                        fill={isDark ? '#f8fafc' : '#0f172a'}
                        fontSize={labelFont}
                        fontWeight="800"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {coordText}
                      </text>
                    </g>
                  )}
                </g>
              );
            });
          })()}
        </svg>

        {/* Floating crisp coordinate tooltip */}
        {activePoint && tooltipPos && !isDraggingTri && (
          <div
            className="pointer-events-none absolute rounded-2xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 py-2.5 shadow-2xl"
            style={{ left: tooltipPos.left, top: tooltipPos.top }}
          >
            <div className={`font-mono font-extrabold tabular-nums flex items-center gap-1 ${isLarge ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'}`} style={{ color }}>
              <span>(</span>
              <span style={{ color: xAxisColor }}>{activePoint.n}</span>
              <span>,</span>
              <span style={{ color: yAxisColor }}>{activePoint.result}</span>
              <span>)</span>
            </div>
            <div className={`font-mono font-bold tabular-nums text-slate-700 dark:text-slate-200 mt-0.5 whitespace-nowrap ${isLarge ? 'text-base' : 'text-sm'}`}>
              <span style={{ color: xAxisColor }}>{xLabel}={activePoint.n}{xUnit ? ` ${xUnit}` : ''}</span>
              {' → '}
              <span style={{ color: yAxisColor }}>{yUnit === '$' ? `$${activePoint.result}` : `${activePoint.result}${yUnit ? ` ${yUnit}` : ''}`}</span>
            </div>
          </div>
        )}

        {/* Empty state hint */}
        {data.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-end justify-center pb-5 px-4">
            <div className="rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 shadow-sm text-center">
              Introduce valores de <span className="font-mono font-bold" style={{ color: xAxisColor }}>n</span> en la máquina para graficar los puntos.
            </div>
          </div>
        )}

        {/* Live cursor coordinates */}
        {cursorCoord && !isDragging && !isDraggingTri && (
          <div className="pointer-events-none absolute bottom-2 right-2 rounded-md bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 px-2 py-0.5 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
            <span style={{ color: xAxisColor }}>{formatTick(cursorCoord.x)}</span>
            {', '}
            <span style={{ color: yAxisColor }}>{formatTick(cursorCoord.y)}</span>
          </div>
        )}
      </div>

      {/* Bottom concise helper strip + interactive Desde/Hasta triangle point selectors */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        {!hideSlopeTools && slopeTriangle && showTriangle && data.length >= 2 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap">
              Triángulo:
            </span>
            <label className="inline-flex items-center gap-1 whitespace-nowrap">
              <span>Desde</span>
              <select
                value={matchedStartN}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (!Number.isNaN(val)) setTriangleVertexByN('start', val);
                }}
                aria-label="Punto inicial del triángulo"
                className={`rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400 ${isLarge ? 'h-9 text-base' : 'h-8 text-sm'}`}
              >
                {data.map((pt) => (
                  <option key={`s-${pt.n}`} value={pt.n}>
                    ({pt.n}, {pt.result})
                  </option>
                ))}
              </select>
            </label>
            <label className={`inline-flex items-center gap-1.5 whitespace-nowrap ${isLarge ? 'text-sm' : 'text-xs'}`}>
              <span>Hasta</span>
              <select
                value={matchedEndN}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  if (!Number.isNaN(val)) setTriangleVertexByN('end', val);
                }}
                aria-label="Punto final del triángulo"
                className={`rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400 ${isLarge ? 'h-9 text-base' : 'h-8 text-sm'}`}
              >
                {data.map((pt) => (
                  <option key={`e-${pt.n}`} value={pt.n}>
                    ({pt.n}, {pt.result})
                  </option>
                ))}
              </select>
            </label>
            <span className="hidden xl:inline text-slate-400 dark:text-slate-500">
              · Siempre se ajusta a los puntos
            </span>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5">
            <Move className="w-3.5 h-3.5 shrink-0" />
            Arrastra para mover · Rueda para zoom · Pasa sobre un punto para resaltarlo en la tabla
          </span>
        )}
        {!hideSlopeTools && slopeTriangle && showTriangle && (
          <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Arrastra para mover · Rueda para zoom
          </span>
        )}
      </div>
    </section>
  );
};

export default SequenceChart;
