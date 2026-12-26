import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  Grid3X3,
  Magnet,
  MousePointer2,
  PenTool,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AreaUnit, Owner, Plot } from '../types/landRecords';
import { downloadTextFile, formatArea } from '../utils/cryptoAndExport';

export interface BoundaryPoint {
  x: number; // 0..640 SVG logical space
  y: number; // 0..420 SVG logical space
}

type EditorMode = 'select' | 'draw';

interface PlotBoundaryCanvasProps {
  plot: Plot;
  owner?: Owner;
  savedPoints?: BoundaryPoint[];
  onSavePoints: (plotId: number, points: BoundaryPoint[]) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message: string) => void;
}

const VIEW_W = 640;
const VIEW_H = 420;
const GRID_STEP = 32;
const SNAP_STEP = 16;
const MIN_VERTICES = 3;
const MAX_VERTICES = 14;

function toSquareMeters(area: number, unit: AreaUnit): number {
  switch (unit) {
    case 'Sq. Meters':
      return area;
    case 'Sq. Ft.':
      return area * 0.092903;
    case 'Acres':
      return area * 4046.8564;
    case 'Hectares':
      return area * 10000;
    case 'Guntas':
      return area * 101.1714;
    default:
      return area;
  }
}

function polygonAreaPx(points: BoundaryPoint[]): number {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    sum += points[i].x * points[j].y - points[j].x * points[i].y;
  }
  return Math.abs(sum) / 2;
}

function centroid(points: BoundaryPoint[]): BoundaryPoint {
  if (points.length === 0) return { x: VIEW_W / 2, y: VIEW_H / 2 };
  const total = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: total.x / points.length, y: total.y / points.length };
}

function seededOffset(seed: number, idx: number, magnitude: number): number {
  const val = Math.sin(seed * 12.9898 + idx * 78.233) * 43758.5453;
  const frac = val - Math.floor(val);
  return (frac - 0.5) * 2 * magnitude;
}

function defaultPolygonForPlot(plot: Plot): BoundaryPoint[] {
  const cx = VIEW_W / 2;
  const cy = VIEW_H / 2;
  const seed = plot.plotId;

  if (plot.landType === 'Agricultural') {
    return [
      { x: Math.round(150 + seededOffset(seed, 1, 20)), y: Math.round(108 + seededOffset(seed, 2, 16)) },
      { x: Math.round(470 + seededOffset(seed, 3, 24)), y: Math.round(92 + seededOffset(seed, 4, 18)) },
      { x: Math.round(522 + seededOffset(seed, 5, 18)), y: Math.round(238 + seededOffset(seed, 6, 20)) },
      { x: Math.round(426 + seededOffset(seed, 7, 26)), y: Math.round(332 + seededOffset(seed, 8, 16)) },
      { x: Math.round(164 + seededOffset(seed, 9, 20)), y: Math.round(308 + seededOffset(seed, 10, 18)) },
    ];
  }

  if (plot.landType === 'Commercial' || plot.landType === 'Industrial') {
    return [
      { x: 165, y: 112 },
      { x: 485, y: 100 },
      { x: 505, y: 318 },
      { x: 145, y: 318 },
    ];
  }

  if (plot.landType === 'Institutional') {
    return [
      { x: cx - 190, y: cy - 115 },
      { x: cx + 185, y: cy - 115 },
      { x: cx + 205, y: cy + 20 },
      { x: cx + 150, y: cy + 120 },
      { x: cx - 195, y: cy + 115 },
    ];
  }

  const skew = Math.round(seededOffset(seed, 1, 14));
  return [
    { x: 176, y: 112 },
    { x: 468 + skew, y: 112 },
    { x: 468, y: 312 },
    { x: 176 - skew, y: 312 },
  ];
}

function getStatusPalette(status: Plot['status']) {
  switch (status) {
    case 'Under Dispute':
      return { stroke: '#B45309', fill: 'rgba(217, 119, 6, 0.14)', vertex: '#B45309' };
    case 'Restricted':
      return { stroke: '#B91C1C', fill: 'rgba(220, 38, 38, 0.12)', vertex: '#B91C1C' };
    case 'Archived':
      return { stroke: '#64748B', fill: 'rgba(100, 116, 139, 0.12)', vertex: '#475569' };
    default:
      return { stroke: '#0F2744', fill: 'rgba(21, 128, 61, 0.13)', vertex: '#15803D' };
  }
}

export function PlotBoundaryCanvas({
  plot,
  owner,
  savedPoints,
  onSavePoints,
  onNotify,
}: PlotBoundaryCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [points, setPoints] = useState<BoundaryPoint[]>(() =>
    savedPoints && savedPoints.length >= MIN_VERTICES ? savedPoints : defaultPolygonForPlot(plot)
  );
  const [historyStack, setHistoryStack] = useState<BoundaryPoint[][]>([]);
  const [baseAreaPx, setBaseAreaPx] = useState<number>(() =>
    Math.max(1, polygonAreaPx(defaultPolygonForPlot(plot)))
  );
  const [mode, setMode] = useState<EditorMode>('select');
  const [draftPoints, setDraftPoints] = useState<BoundaryPoint[]>([]);
  const [cursorPoint, setCursorPoint] = useState<BoundaryPoint | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragStartSnapshot, setDragStartSnapshot] = useState<BoundaryPoint[] | null>(null);
  const [selectedVertex, setSelectedVertex] = useState<number | null>(null);
  const [hoveredVertex, setHoveredVertex] = useState<number | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [showGrid, setShowGrid] = useState(true);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [showDimensions, setShowDimensions] = useState(true);
  const [showRoad, setShowRoad] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [exportFormat, setExportFormat] = useState<'json' | 'sql'>('json');
  const [copiedFormat, setCopiedFormat] = useState<'json' | 'sql' | null>(null);

  // Sync polygon when selected plot changes
  useEffect(() => {
    const def = defaultPolygonForPlot(plot);
    const nextPts = savedPoints && savedPoints.length >= MIN_VERTICES ? savedPoints : def;
    setPoints(nextPts);
    setHistoryStack([]);
    setBaseAreaPx(Math.max(1, polygonAreaPx(def)));
    setMode('select');
    setDraftPoints([]);
    setCursorPoint(null);
    setDraggingIdx(null);
    setDragStartSnapshot(null);
    setSelectedVertex(null);
    setHoveredVertex(null);
    setZoom(1);
    setDirty(false);
  }, [plot.plotId]);

  const pushHistory = (snapshot: BoundaryPoint[]) => {
    setHistoryStack((prev) => [...prev.slice(-19), snapshot.map((p) => ({ ...p }))]);
  };

  const handleUndo = () => {
    if (mode === 'draw') {
      setDraftPoints((prev) => prev.slice(0, -1));
      return;
    }
    if (historyStack.length === 0) return;
    const previous = historyStack[historyStack.length - 1];
    setHistoryStack((prev) => prev.slice(0, -1));
    setPoints(previous);
    setSelectedVertex(null);
    setDirty(true);
  };

  const palette = getStatusPalette(plot.status);
  const plotSqMeters = Math.max(1, toSquareMeters(plot.landArea, plot.areaUnit));
  const metersPerPx = Math.sqrt(plotSqMeters / Math.max(1, baseAreaPx));

  const activePoints = mode === 'draw' && draftPoints.length >= 3 ? draftPoints : points;

  const metrics = useMemo(() => {
    const currentAreaPx = polygonAreaPx(activePoints);
    const computedSqMeters = currentAreaPx * metersPerPx * metersPerPx;
    const areaScaleFactor = plot.landArea / Math.max(1, plotSqMeters);
    const computedDisplayArea = computedSqMeters * areaScaleFactor;

    let perimeterMeters = 0;
    const edges = activePoints.map((p1, i) => {
      const p2 = activePoints[(i + 1) % activePoints.length];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const lenPx = Math.hypot(dx, dy);
      const lenMeters = lenPx * metersPerPx;
      perimeterMeters += lenMeters;
      return {
        index: i,
        midX: (p1.x + p2.x) / 2,
        midY: (p1.y + p2.y) / 2,
        lengthMeters: lenMeters,
        lengthPx: lenPx,
      };
    });

    return {
      computedDisplayArea,
      perimeterMeters,
      edges,
      center: centroid(activePoints),
    };
  }, [activePoints, metersPerPx, plot.landArea, plotSqMeters]);

  const useFeet = plot.areaUnit === 'Sq. Ft.';
  const formatEdgeLength = (meters: number) =>
    useFeet ? `${(meters * 3.28084).toFixed(1)} ft` : `${meters.toFixed(1)} m`;

  const clientToSvgCoords = (clientX: number, clientY: number): BoundaryPoint => {
    const svg = svgRef.current;
    if (!svg) return { x: VIEW_W / 2, y: VIEW_H / 2 };
    const rect = svg.getBoundingClientRect();
    const vbW = VIEW_W / zoom;
    const vbH = VIEW_H / zoom;
    const vbX = (VIEW_W - vbW) / 2;
    const vbY = (VIEW_H - vbH) / 2;

    let rawX = vbX + ((clientX - rect.left) / rect.width) * vbW;
    let rawY = vbY + ((clientY - rect.top) / rect.height) * vbH;

    if (snapToGrid) {
      rawX = Math.round(rawX / SNAP_STEP) * SNAP_STEP;
      rawY = Math.round(rawY / SNAP_STEP) * SNAP_STEP;
    }

    return {
      x: Math.round(Math.max(24, Math.min(VIEW_W - 24, rawX))),
      y: Math.round(Math.max(24, Math.min(VIEW_H - 24, rawY))),
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = clientToSvgCoords(e.clientX, e.clientY);
    setCursorPoint(pt);

    if (mode === 'select' && draggingIdx !== null) {
      setPoints((prev) => prev.map((p, idx) => (idx === draggingIdx ? pt : p)));
      setDirty(true);
    }
  };

  const handleCanvasPointerUp = () => {
    if (draggingIdx !== null) {
      if (dragStartSnapshot) {
        const changed = dragStartSnapshot.some(
          (p, i) => p.x !== points[i]?.x || p.y !== points[i]?.y
        );
        if (changed) {
          pushHistory(dragStartSnapshot);
        }
      }
      setDraggingIdx(null);
      setDragStartSnapshot(null);
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (mode === 'select') {
      // Clicking empty canvas clears vertex selection
      if (e.target === svgRef.current || (e.target as Element).getAttribute('data-canvas-bg') === 'true') {
        setSelectedVertex(null);
      }
      return;
    }

    // Draw mode: place a new corner point
    const pt = clientToSvgCoords(e.clientX, e.clientY);

    // If clicking close to first draft vertex and >= 3 points exist, close polygon
    if (draftPoints.length >= MIN_VERTICES) {
      const first = draftPoints[0];
      if (Math.hypot(pt.x - first.x, pt.y - first.y) <= 16) {
        finishDrawing();
        return;
      }
    }

    if (draftPoints.length >= MAX_VERTICES) {
      onNotify('info', 'Vertex Limit', `Maximum of ${MAX_VERTICES} vertices allowed per parcel polygon.`);
      return;
    }

    setDraftPoints((prev) => [...prev, pt]);
  };

  const startDrawing = () => {
    setMode('draw');
    setDraftPoints([]);
    setSelectedVertex(null);
    setDraggingIdx(null);
    onNotify('info', 'Draw Mode Active', 'Click on the canvas to place corner stones. Click C1 or "Finish Polygon" to close.');
  };

  const finishDrawing = () => {
    if (draftPoints.length < MIN_VERTICES) {
      onNotify('error', 'More Points Needed', `Place at least ${MIN_VERTICES} corner points to form a valid parcel.`);
      return;
    }
    pushHistory(points);
    setPoints(draftPoints);
    setDraftPoints([]);
    setMode('select');
    setSelectedVertex(null);
    setDirty(true);
    onNotify('success', 'Polygon Updated', `Applied custom ${draftPoints.length}-corner boundary. Click Save Boundary to persist.`);
  };

  const cancelDrawing = () => {
    setDraftPoints([]);
    setMode('select');
  };

  const insertVertexAtEdge = (edgeIdx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (points.length >= MAX_VERTICES) {
      onNotify('info', 'Vertex Limit', `Maximum of ${MAX_VERTICES} corner stones supported.`);
      return;
    }
    const p1 = points[edgeIdx];
    const p2 = points[(edgeIdx + 1) % points.length];
    const mid: BoundaryPoint = {
      x: Math.round((p1.x + p2.x) / 2),
      y: Math.round((p1.y + p2.y) / 2),
    };
    pushHistory(points);
    const next = [...points];
    next.splice(edgeIdx + 1, 0, mid);
    setPoints(next);
    setSelectedVertex(edgeIdx + 1);
    setDirty(true);
  };

  const deleteVertexAt = (idx: number) => {
    if (points.length <= MIN_VERTICES) {
      onNotify('error', 'Minimum Vertices', `A land boundary polygon requires at least ${MIN_VERTICES} corners.`);
      return;
    }
    pushHistory(points);
    setPoints((prev) => prev.filter((_, i) => i !== idx));
    setSelectedVertex((prev) => {
      if (prev === null) return null;
      if (prev === idx) return null;
      return prev > idx ? prev - 1 : prev;
    });
    setDirty(true);
  };

  const updateVertexCoord = (idx: number, axis: 'x' | 'y', rawValue: string) => {
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    const min = 24;
    const max = axis === 'x' ? VIEW_W - 24 : VIEW_H - 24;
    const clamped = Math.round(Math.max(min, Math.min(max, parsed)));
    pushHistory(points);
    setPoints((prev) => prev.map((p, i) => (i === idx ? { ...p, [axis]: clamped } : p)));
    setDirty(true);
  };

  const applyPreset = (preset: 'rect' | 'trapezoid' | 'l-shape') => {
    pushHistory(points);
    let next: BoundaryPoint[];
    if (preset === 'rect') {
      next = [
        { x: 170, y: 112 },
        { x: 470, y: 112 },
        { x: 470, y: 312 },
        { x: 170, y: 312 },
      ];
    } else if (preset === 'trapezoid') {
      next = [
        { x: 195, y: 108 },
        { x: 455, y: 108 },
        { x: 515, y: 316 },
        { x: 135, y: 316 },
      ];
    } else {
      next = [
        { x: 165, y: 100 },
        { x: 380, y: 100 },
        { x: 380, y: 198 },
        { x: 495, y: 198 },
        { x: 495, y: 320 },
        { x: 165, y: 320 },
      ];
    }
    setMode('select');
    setDraftPoints([]);
    setPoints(next);
    setSelectedVertex(null);
    setDirty(true);
  };

  const handleReset = () => {
    const def = defaultPolygonForPlot(plot);
    pushHistory(points);
    setPoints(def);
    setBaseAreaPx(Math.max(1, polygonAreaPx(def)));
    setMode('select');
    setDraftPoints([]);
    setSelectedVertex(null);
    setZoom(1);
    setDirty(false);
    onNotify('info', 'Boundary Reset', `Restored default survey sketch for ${plot.surveyNumber}.`);
  };

  const handleSave = () => {
    onSavePoints(plot.plotId, points);
    setDirty(false);
    onNotify('success', 'Boundary Saved', `Saved ${points.length}-vertex parcel boundary for ${plot.surveyNumber}.`);
  };

  const handleExportSvg = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const serialized = new XMLSerializer().serializeToString(svgEl);
    const filename = `boundary_${plot.surveyNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.svg`;
    downloadTextFile(filename, serialized, 'image/svg+xml;charset=utf-8');
    onNotify('success', 'SVG Sketch Exported', `Downloaded ${filename}.`);
  };

  const jsonOutput = useMemo(
    () =>
      JSON.stringify(
        points.map((p, idx) => ({ vertex: `C${idx + 1}`, x: p.x, y: p.y })),
        null,
        2
      ),
    [points]
  );

  const sqlWktString = useMemo(() => {
    if (points.length < MIN_VERTICES) return '';
    const closedRing = [...points, points[0]].map((p) => `${p.x} ${p.y}`).join(', ');
    return `ST_GeomFromText('POLYGON((${closedRing}))')`;
  }, [points]);

  const sqlStatementOutput = useMemo(
    () =>
      `-- MySQL 8 Spatial Boundary for Plot #${plot.plotId} (${plot.surveyNumber})\nUPDATE plots\nSET boundary = ${sqlWktString}\nWHERE plot_id = ${plot.plotId};`,
    [plot.plotId, plot.surveyNumber, sqlWktString]
  );

  const handleCopyCoords = async (format: 'json' | 'sql') => {
    const text = format === 'json' ? jsonOutput : sqlWktString;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFormat(format);
      onNotify(
        'success',
        format === 'json' ? 'JSON Coordinates Copied' : 'SQL Geometry Copied',
        format === 'json'
          ? `Copied ${points.length} vertex coordinates as JSON array.`
          : 'Copied MySQL ST_GeomFromText POLYGON string.'
      );
      window.setTimeout(() => setCopiedFormat(null), 1800);
    } catch {
      onNotify('error', 'Copy Failed', 'Select and copy the coordinates directly from the preview box.');
    }
  };

  const handleDownloadCoords = (format: 'json' | 'sql') => {
    const safeSurvey = plot.surveyNumber.replace(/[^a-zA-Z0-9_-]/g, '_');
    if (format === 'json') {
      const filename = `boundary_${safeSurvey}.json`;
      downloadTextFile(filename, jsonOutput, 'application/json;charset=utf-8');
      onNotify('success', 'JSON Exported', `Downloaded ${filename}.`);
    } else {
      const filename = `boundary_${safeSurvey}.sql`;
      downloadTextFile(filename, sqlStatementOutput, 'application/sql;charset=utf-8');
      onNotify('success', 'SQL Exported', `Downloaded ${filename}.`);
    }
  };

  const vbW = VIEW_W / zoom;
  const vbH = VIEW_H / zoom;
  const vbX = (VIEW_W - vbW) / 2;
  const vbY = (VIEW_H - vbH) / 2;
  const polygonAttr = points.map((p) => `${p.x},${p.y}`).join(' ');
  const draftPolylineAttr = draftPoints.map((p) => `${p.x},${p.y}`).join(' ');

  const isNearFirstDraft =
    mode === 'draw' &&
    draftPoints.length >= MIN_VERTICES &&
    cursorPoint !== null &&
    Math.hypot(cursorPoint.x - draftPoints[0].x, cursorPoint.y - draftPoints[0].y) <= 16;

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono font-semibold text-[#0F2744]">{plot.surveyNumber}</span>
            <span aria-hidden="true">·</span>
            <span>Plot #{plot.plotId}</span>
            <span aria-hidden="true">·</span>
            <span>{plot.landType}</span>
            <span aria-hidden="true">·</span>
            <span>{plot.status}</span>
          </div>
          <h3 className="mt-1 text-base font-semibold text-slate-900">
            {plot.village}, {plot.taluk}, {plot.district}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Owner: {owner?.fullName ?? `Owner #${plot.ownerId}`} ·{' '}
            {mode === 'draw'
              ? 'Click anywhere on the grid to place vertices. Click C1 to close polygon.'
              : 'Drag corner stones, click any edge (+) to add a vertex, or edit coordinates below.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || mode === 'draw'}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[#15803D] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Save className="h-3.5 w-3.5" />
            {dirty ? 'Save Boundary' : 'Saved'}
          </button>
          <button
            type="button"
            onClick={handleExportSvg}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export SVG
          </button>
        </div>
      </div>

      {/* Interactive Mode & Shape Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Edit Mode Switch */}
          <div className="flex items-center gap-0.5 rounded-md border border-slate-300 bg-white p-0.5">
            <button
              type="button"
              onClick={() => {
                if (mode === 'draw') cancelDrawing();
              }}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded px-2 py-1 text-xs font-medium transition-colors ${
                mode === 'select'
                  ? 'bg-[#0F2744] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <MousePointer2 className="h-3 w-3" />
              Edit Vertices
            </button>
            <button
              type="button"
              onClick={startDrawing}
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded px-2 py-1 text-xs font-medium transition-colors ${
                mode === 'draw'
                  ? 'bg-[#15803D] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <PenTool className="h-3 w-3" />
              Draw Polygon
            </button>
          </div>

          {mode === 'draw' ? (
            <>
              <button
                type="button"
                onClick={finishDrawing}
                disabled={draftPoints.length < MIN_VERTICES}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded bg-[#15803D] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#166534] disabled:opacity-45"
              >
                <Check className="h-3 w-3" />
                Finish ({draftPoints.length})
              </button>
              <button
                type="button"
                onClick={handleUndo}
                disabled={draftPoints.length === 0}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-45"
              >
                <Undo2 className="h-3 w-3" />
                Undo Point
              </button>
              <button
                type="button"
                onClick={cancelDrawing}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <X className="h-3 w-3" />
                Cancel
              </button>
            </>
          ) : (
            <>
              <span className="mx-0.5 h-4 w-px bg-slate-300" aria-hidden="true" />
              <button
                type="button"
                onClick={() => applyPreset('rect')}
                className="whitespace-nowrap rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Rect
              </button>
              <button
                type="button"
                onClick={() => applyPreset('trapezoid')}
                className="whitespace-nowrap rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Trap
              </button>
              <button
                type="button"
                onClick={() => applyPreset('l-shape')}
                className="whitespace-nowrap rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                L-Shape
              </button>
              <button
                type="button"
                onClick={handleUndo}
                disabled={historyStack.length === 0}
                title="Undo last boundary edit"
                className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-45"
              >
                <Undo2 className="h-3 w-3" />
                Undo
              </button>
              <button
                type="button"
                onClick={handleReset}
                title="Reset to default shape"
                className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </>
          )}
        </div>

        {/* Display & Zoom Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSnapToGrid((s) => !s)}
            title="Snap vertices to 16px survey grid"
            className={`inline-flex items-center gap-1 whitespace-nowrap rounded border px-2 py-1 text-xs font-medium ${
              snapToGrid
                ? 'border-[#15803D] bg-[#15803D] text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Magnet className="h-3 w-3" />
            Snap
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className={`inline-flex items-center gap-1 whitespace-nowrap rounded border px-2 py-1 text-xs font-medium ${
              showGrid
                ? 'border-[#0F2744] bg-[#0F2744] text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Grid3X3 className="h-3 w-3" />
            Grid
          </button>
          <button
            type="button"
            onClick={() => setShowDimensions((d) => !d)}
            className={`whitespace-nowrap rounded border px-2 py-1 text-xs font-medium ${
              showDimensions
                ? 'border-[#0F2744] bg-[#0F2744] text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            Lengths
          </button>
          <button
            type="button"
            onClick={() => setShowRoad((r) => !r)}
            className={`whitespace-nowrap rounded border px-2 py-1 text-xs font-medium ${
              showRoad
                ? 'border-[#0F2744] bg-[#0F2744] text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            Road
          </button>
          <span className="mx-0.5 h-4 w-px bg-slate-300" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out"
            className="rounded border border-slate-300 bg-white p-1 text-slate-700 hover:bg-slate-100"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[38px] text-center font-mono text-xs text-slate-700 tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in"
            className="rounded border border-slate-300 bg-white p-1 text-slate-700 hover:bg-slate-100"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* SVG Cadastral Canvas */}
      <div className="relative bg-[#F8FAFC] p-3">
        <svg
          ref={svgRef}
          xmlns="http://www.w3.org/2000/svg"
          viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerLeave={() => {
            handleCanvasPointerUp();
            setCursorPoint(null);
          }}
          onClick={handleCanvasClick}
          className={`block h-[380px] w-full rounded border border-slate-200 bg-white select-none ${
            mode === 'draw'
              ? 'cursor-crosshair'
              : draggingIdx !== null
                ? 'cursor-grabbing'
                : 'cursor-default'
          }`}
          role="img"
          aria-label={`Interactive boundary sketch for plot ${plot.surveyNumber}`}
        >
          <defs>
            <pattern id="cadastralGrid" width={GRID_STEP} height={GRID_STEP} patternUnits="userSpaceOnUse">
              <path
                d={`M ${GRID_STEP} 0 L 0 0 0 ${GRID_STEP}`}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="0.8"
              />
            </pattern>
            <pattern id="parcelHatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="12" stroke={palette.stroke} strokeOpacity="0.09" strokeWidth="1.5" />
            </pattern>
          </defs>

          {/* Grid background */}
          <rect
            x="0"
            y="0"
            width={VIEW_W}
            height={VIEW_H}
            fill={showGrid ? 'url(#cadastralGrid)' : '#FFFFFF'}
            data-canvas-bg="true"
          />

          {/* Approach Road */}
          {showRoad && (
            <g pointerEvents="none">
              <rect x="0" y={VIEW_H - 42} width={VIEW_W} height="34" fill="#E2E8F0" />
              <line
                x1="0"
                y1={VIEW_H - 25}
                x2={VIEW_W}
                y2={VIEW_H - 25}
                stroke="#94A3B8"
                strokeWidth="1.2"
                strokeDasharray="10 8"
              />
              <text
                x={VIEW_W / 2}
                y={VIEW_H - 47}
                textAnchor="middle"
                fill="#475569"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
              >
                APPROACH ROAD / SOUTH FRONTAGE
              </text>
            </g>
          )}

          {/* Existing Polygon (dimmed while drawing a replacement) */}
          <polygon
            points={polygonAttr}
            fill={palette.fill}
            fillOpacity={mode === 'draw' ? 0.35 : 1}
            stroke={palette.stroke}
            strokeOpacity={mode === 'draw' ? 0.3 : 1}
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeDasharray={mode === 'draw' ? '6 5' : undefined}
            pointerEvents="none"
          />
          {mode === 'select' && (
            <polygon points={polygonAttr} fill="url(#parcelHatch)" pointerEvents="none" />
          )}

          {/* Draw Mode Draft Geometry & Rubber-band Line */}
          {mode === 'draw' && (
            <g pointerEvents="none">
              {draftPoints.length >= 3 && (
                <polygon
                  points={draftPolylineAttr}
                  fill="rgba(21, 128, 61, 0.14)"
                  stroke="none"
                />
              )}
              {draftPoints.length >= 2 && (
                <polyline
                  points={draftPolylineAttr}
                  fill="none"
                  stroke="#15803D"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
              )}
              {draftPoints.length >= 1 && cursorPoint && (
                <>
                  <line
                    x1={draftPoints[draftPoints.length - 1].x}
                    y1={draftPoints[draftPoints.length - 1].y}
                    x2={isNearFirstDraft ? draftPoints[0].x : cursorPoint.x}
                    y2={isNearFirstDraft ? draftPoints[0].y : cursorPoint.y}
                    stroke="#15803D"
                    strokeWidth="1.6"
                    strokeDasharray="5 4"
                  />
                  {draftPoints.length >= 2 && !isNearFirstDraft && (
                    <line
                      x1={cursorPoint.x}
                      y1={cursorPoint.y}
                      x2={draftPoints[0].x}
                      y2={draftPoints[0].y}
                      stroke="#64748B"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                    />
                  )}
                </>
              )}
              {draftPoints.map((pt, i) => (
                <g key={`draft-${i}`}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={i === 0 && isNearFirstDraft ? 12 : 7}
                    fill={i === 0 && isNearFirstDraft ? '#15803D' : '#FFFFFF'}
                    stroke="#15803D"
                    strokeWidth="2.2"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 11}
                    textAnchor="middle"
                    fill="#0F2744"
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    C{i + 1}
                  </text>
                </g>
              ))}
              {cursorPoint && !isNearFirstDraft && (
                <g>
                  <circle cx={cursorPoint.x} cy={cursorPoint.y} r="4" fill="#15803D" fillOpacity="0.6" />
                  <text
                    x={cursorPoint.x + 10}
                    y={cursorPoint.y - 8}
                    fill="#0F2744"
                    fontSize="9"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    ({cursorPoint.x}, {cursorPoint.y})
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Edge Dimension Labels */}
          {showDimensions &&
            mode === 'select' &&
            metrics.edges.map((edge) => {
              const p1 = points[edge.index];
              const p2 = points[(edge.index + 1) % points.length];
              const len = Math.max(1, Math.hypot(p2.x - p1.x, p2.y - p1.y));
              const nx = -(p2.y - p1.y) / len;
              const ny = (p2.x - p1.x) / len;
              const lx = edge.midX + nx * -17;
              const ly = edge.midY + ny * -17;
              return (
                <g key={`dim-${edge.index}`} pointerEvents="none">
                  <rect
                    x={lx - 26}
                    y={ly - 9}
                    width="52"
                    height="17"
                    rx="3"
                    fill="#FFFFFF"
                    fillOpacity="0.94"
                    stroke="#CBD5E1"
                    strokeWidth="0.7"
                  />
                  <text
                    x={lx}
                    y={ly + 3}
                    textAnchor="middle"
                    fill="#0F2744"
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {formatEdgeLength(edge.lengthMeters)}
                  </text>
                </g>
              );
            })}

          {/* Centroid Survey Label */}
          {mode === 'select' && (
            <g pointerEvents="none">
              <text
                x={metrics.center.x}
                y={metrics.center.y - 6}
                textAnchor="middle"
                fill="#0F2744"
                fontSize="13"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {plot.surveyNumber}
              </text>
              <text
                x={metrics.center.x}
                y={metrics.center.y + 12}
                textAnchor="middle"
                fill="#334155"
                fontSize="10.5"
                fontFamily="IBM Plex Mono, monospace"
              >
                {formatArea(Number(metrics.computedDisplayArea.toFixed(2)), plot.areaUnit)}
              </text>
            </g>
          )}

          {/* Edge Midpoint Insert (+) Handles */}
          {mode === 'select' &&
            points.length < MAX_VERTICES &&
            metrics.edges.map((edge) =>
              edge.lengthPx >= 48 ? (
                <g
                  key={`mid-${edge.index}`}
                  onClick={(e) => insertVertexAtEdge(edge.index, e)}
                  className="cursor-pointer opacity-70 transition-opacity hover:opacity-100"
                >
                  <title>Click to insert new corner stone on this edge</title>
                  <circle
                    cx={edge.midX}
                    cy={edge.midY}
                    r="6.5"
                    fill="#FFFFFF"
                    stroke="#0F2744"
                    strokeWidth="1.2"
                  />
                  <line x1={edge.midX - 3} y1={edge.midY} x2={edge.midX + 3} y2={edge.midY} stroke="#0F2744" strokeWidth="1.2" />
                  <line x1={edge.midX} y1={edge.midY - 3} x2={edge.midX} y2={edge.midY + 3} stroke="#0F2744" strokeWidth="1.2" />
                </g>
              ) : null
            )}

          {/* Draggable Corner Stones */}
          {mode === 'select' &&
            points.map((pt, idx) => {
              const isSelected = selectedVertex === idx;
              const isActive = hoveredVertex === idx || draggingIdx === idx || isSelected;
              return (
                <g
                  key={`vtx-${idx}`}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    (e.target as Element).setPointerCapture?.(e.pointerId);
                    setSelectedVertex(idx);
                    setDragStartSnapshot(points.map((p) => ({ ...p })));
                    setDraggingIdx(idx);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedVertex(idx);
                  }}
                  onPointerEnter={() => setHoveredVertex(idx)}
                  onPointerLeave={() => setHoveredVertex(null)}
                  className="cursor-grab active:cursor-grabbing"
                >
                  {isSelected && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="14"
                      fill="none"
                      stroke="#0F2744"
                      strokeWidth="1.2"
                      strokeDasharray="3 2"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isActive ? 10.5 : 8.5}
                    fill="#FFFFFF"
                    stroke={isSelected ? '#0F2744' : palette.vertex}
                    strokeWidth={isActive ? 2.5 : 2}
                  />
                  <circle cx={pt.x} cy={pt.y} r="3" fill={isSelected ? '#0F2744' : palette.vertex} />
                  <text
                    x={pt.x}
                    y={pt.y - 14}
                    textAnchor="middle"
                    fill="#0F2744"
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="IBM Plex Mono, monospace"
                    pointerEvents="none"
                  >
                    C{idx + 1}
                  </text>
                </g>
              );
            })}

          {/* North Arrow Compass */}
          <g transform={`translate(${VIEW_W - 44}, 42)`} pointerEvents="none">
            <circle cx="0" cy="0" r="18" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
            <polygon points="0,-12 4,3 0,0 -4,3" fill="#0F2744" />
            <polygon points="0,12 4,3 0,0 -4,3" fill="#CBD5E1" />
            <text
              x="0"
              y="-14"
              textAnchor="middle"
              fill="#0F2744"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
            >
              N
            </text>
          </g>

          {/* Scale Bar */}
          <g transform="translate(22, 26)" pointerEvents="none">
            <line x1="0" y1="8" x2="64" y2="8" stroke="#0F2744" strokeWidth="2" />
            <line x1="0" y1="3" x2="0" y2="11" stroke="#0F2744" strokeWidth="1.5" />
            <line x1="64" y1="3" x2="64" y2="11" stroke="#0F2744" strokeWidth="1.5" />
            <text
              x="32"
              y="2"
              textAnchor="middle"
              fill="#475569"
              fontSize="9"
              fontFamily="IBM Plex Mono, monospace"
            >
              {formatEdgeLength(64 * metersPerPx)}
            </text>
          </g>
        </svg>
      </div>

      {/* Computed Geometry Readout */}
      <div className="grid grid-cols-2 divide-x divide-slate-200 border-t border-slate-200 bg-white sm:grid-cols-4">
        <div className="px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500">Registered Area</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-[#0F2744] tabular-nums">
            {formatArea(plot.landArea, plot.areaUnit)}
          </p>
        </div>
        <div className="px-4 py-3">
          <p className="text-[11px] font-medium text-slate-500">Sketch Area</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-[#15803D] tabular-nums">
            {formatArea(Number(metrics.computedDisplayArea.toFixed(2)), plot.areaUnit)}
          </p>
        </div>
        <div className="border-t border-slate-200 px-4 py-3 sm:border-t-0">
          <p className="text-[11px] font-medium text-slate-500">Perimeter</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
            {formatEdgeLength(metrics.perimeterMeters)}
          </p>
        </div>
        <div className="border-t border-slate-200 px-4 py-3 sm:border-t-0">
          <p className="text-[11px] font-medium text-slate-500">Selected / Cursor</p>
          <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900 tabular-nums">
            {mode === 'draw'
              ? cursorPoint
                ? `(${cursorPoint.x}, ${cursorPoint.y})`
                : `${draftPoints.length} placed`
              : selectedVertex !== null && points[selectedVertex]
                ? `C${selectedVertex + 1} (${points[selectedVertex].x}, ${points[selectedVertex].y})`
                : `${points.length} vertices`}
          </p>
        </div>
      </div>

      {/* Vertex Coordinates Editor Table */}
      <div className="border-t border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
          <p className="text-xs font-semibold text-slate-700">
            Parcel Corner Coordinates ({points.length} vertices)
          </p>
          <button
            type="button"
            onClick={() => {
              if (mode === 'draw') return;
              const edgeIdx = selectedVertex ?? 0;
              if (points.length >= MAX_VERTICES) {
                onNotify('info', 'Vertex Limit', `Maximum of ${MAX_VERTICES} vertices allowed.`);
                return;
              }
              const p1 = points[edgeIdx];
              const p2 = points[(edgeIdx + 1) % points.length];
              pushHistory(points);
              const next = [...points];
              next.splice(edgeIdx + 1, 0, {
                x: Math.round((p1.x + p2.x) / 2),
                y: Math.round((p1.y + p2.y) / 2),
              });
              setPoints(next);
              setSelectedVertex(edgeIdx + 1);
              setDirty(true);
            }}
            disabled={mode === 'draw' || points.length >= MAX_VERTICES}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45"
          >
            <Plus className="h-3 w-3" />
            Add Corner
          </button>
        </div>

        <div className="max-h-44 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 text-slate-600">
              <tr className="border-b border-slate-200">
                <th className="px-4 py-2 font-medium">Corner</th>
                <th className="px-3 py-2 font-medium">X (Easting)</th>
                <th className="px-3 py-2 font-medium">Y (Northing)</th>
                <th className="px-3 py-2 text-right font-medium">Edge Length</th>
                <th className="px-4 py-2 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {points.map((pt, idx) => {
                const isSelected = selectedVertex === idx;
                const edge = metrics.edges[idx];
                return (
                  <tr
                    key={idx}
                    onClick={() => setSelectedVertex(idx)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#0F2744]/6' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-4 py-1.5 font-mono font-semibold text-[#0F2744]">C{idx + 1}</td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        min={24}
                        max={VIEW_W - 24}
                        value={pt.x}
                        aria-label={`Corner C${idx + 1} X coordinate`}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => updateVertexCoord(idx, 'x', e.target.value)}
                        className="w-20 rounded border border-slate-300 px-2 py-1 font-mono text-xs text-slate-900 tabular-nums focus:border-[#0F2744] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        min={24}
                        max={VIEW_H - 24}
                        value={pt.y}
                        aria-label={`Corner C${idx + 1} Y coordinate`}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => updateVertexCoord(idx, 'y', e.target.value)}
                        className="w-20 rounded border border-slate-300 px-2 py-1 font-mono text-xs text-slate-900 tabular-nums focus:border-[#0F2744] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono text-slate-600 tabular-nums">
                      {edge ? formatEdgeLength(edge.lengthMeters) : '—'}
                    </td>
                    <td className="px-4 py-1.5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteVertexAt(idx);
                        }}
                        disabled={points.length <= MIN_VERTICES}
                        aria-label={`Remove corner C${idx + 1}`}
                        className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Export / Copy Coordinates as JSON or SQL Geometry */}
      <div className="border-t border-slate-200 bg-slate-50/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-[#0F2744]" />
            <span className="text-xs font-semibold text-slate-800">Export Coordinates</span>
            <div className="ml-1 flex items-center gap-0.5 rounded-md border border-slate-300 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setExportFormat('json')}
                className={`whitespace-nowrap rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  exportFormat === 'json'
                    ? 'bg-[#0F2744] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                JSON Array
              </button>
              <button
                type="button"
                onClick={() => setExportFormat('sql')}
                className={`whitespace-nowrap rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  exportFormat === 'sql'
                    ? 'bg-[#0F2744] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                SQL Geometry
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopyCoords(exportFormat)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100"
            >
              {copiedFormat === exportFormat ? (
                <Check className="h-3.5 w-3.5 text-[#15803D]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedFormat === exportFormat
                ? 'Copied'
                : exportFormat === 'json'
                  ? 'Copy JSON'
                  : 'Copy SQL WKT'}
            </button>
            <button
              type="button"
              onClick={() => handleDownloadCoords(exportFormat)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[#0F2744] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1B365D]"
            >
              <Download className="h-3.5 w-3.5" />
              {exportFormat === 'json' ? 'Download .json' : 'Download .sql'}
            </button>
          </div>
        </div>

        <pre className="mt-3 max-h-40 overflow-auto rounded-md border border-slate-200 bg-[#0B192C] p-3 font-mono text-[11px] leading-relaxed text-slate-100">
          <code>{exportFormat === 'json' ? jsonOutput : sqlStatementOutput}</code>
        </pre>
      </div>
    </div>
  );
}
