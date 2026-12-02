import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ImagePlus,
  Maximize2,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MatrixMetrics, SAMPLE_SCENES, ViewMode } from '../types/filter';
import { getSampleSceneCanvas } from '../engine/sampleGenerator';

interface ViewportStageProps {
  filteredCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  sourceElement: HTMLImageElement | HTMLCanvasElement | null;
  sourceLabel: string;
  activeSampleId: string | null;
  metrics: MatrixMetrics;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onSelectSample: (sampleId: string) => void;
  onUploadClick: () => void;
  onFileDrop: (file: File) => void;
  renderVersion: number;
}

export const ViewportStage: React.FC<ViewportStageProps> = ({
  filteredCanvasRef,
  sourceElement,
  sourceLabel,
  activeSampleId,
  metrics,
  viewMode,
  onViewModeChange,
  onSelectSample,
  onUploadClick,
  onFileDrop,
  renderVersion,
}) => {
  const [splitPercent, setSplitPercent] = useState(50);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [zoom, setZoom] = useState<number>(1); // 1 = Fit, >1 = Zoomed multiplier
  const [showReferenceModal, setShowReferenceModal] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement>(null);
  const thumbRefs = useRef<Record<string, HTMLCanvasElement | null>>({});

  // Draw miniature thumbnails for the 4 sample scenes once
  useEffect(() => {
    for (const scene of SAMPLE_SCENES) {
      const thumbCanvas = thumbRefs.current[scene.id];
      if (!thumbCanvas) continue;
      const src = getSampleSceneCanvas(scene.id);
      const ctx = thumbCanvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, thumbCanvas.width, thumbCanvas.height);
        ctx.drawImage(src, 0, 0, thumbCanvas.width, thumbCanvas.height);
      }
    }
  }, []);

  // Keep original overlay canvas synced with source image & output dimensions
  useEffect(() => {
    const origCanvas = originalCanvasRef.current;
    if (!origCanvas || !sourceElement) return;
    const w = metrics.renderWidth || 1280;
    const h = metrics.renderHeight || 720;
    if (origCanvas.width !== w || origCanvas.height !== h) {
      origCanvas.width = w;
      origCanvas.height = h;
    }
    const ctx = origCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(sourceElement, 0, 0, w, h);
    }
  }, [sourceElement, metrics.renderWidth, metrics.renderHeight, renderVersion]);

  // Split handle pointer drag
  const updateSplitFromClientX = useCallback((clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.max(2, Math.min(98, pct)));
  }, []);

  useEffect(() => {
    if (!isDraggingSplit) return;
    const handleMove = (e: PointerEvent) => {
      updateSplitFromClientX(e.clientX);
    };
    const handleUp = () => setIsDraggingSplit(false);
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [isDraggingSplit, updateSplitFromClientX]);

  // Close reference modal on Escape
  useEffect(() => {
    if (!showReferenceModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowReferenceModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showReferenceModal]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDraggingFile) setIsDraggingFile(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onFileDrop(file);
    }
  };

  const aspectRatio =
    metrics.renderWidth > 0 && metrics.renderHeight > 0
      ? metrics.renderWidth / metrics.renderHeight
      : 16 / 9;

  return (
    <div
      className="flex-1 min-w-0 flex flex-col bg-[#060608] lg:h-full overflow-hidden"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Top Viewport Strip: Unboxed metrics + View Mode & Zoom */}
      <div className="shrink-0 min-h-12 px-4 lg:px-6 py-2 border-b border-zinc-800/80 bg-[#09090B] flex flex-wrap items-center justify-between gap-3">
        {/* Unboxed tabular metadata */}
        <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono-tabular truncate">
          <span className="text-zinc-200 font-medium truncate max-w-[160px] sm:max-w-xs font-sans">
            {sourceLabel}
          </span>
          <span aria-hidden="true" className="text-zinc-600">·</span>
          <span>
            {metrics.columns} × {metrics.rows} LEDs
          </span>
          <span aria-hidden="true" className="text-zinc-600 hidden sm:inline">·</span>
          <span className="hidden sm:inline">{metrics.litPercentage.toFixed(1)}% lit</span>
          <span aria-hidden="true" className="text-zinc-600 hidden md:inline">·</span>
          <span className="hidden md:inline">
            {metrics.renderWidth} × {metrics.renderHeight} px
          </span>
        </div>

        {/* View Mode + Zoom Controls */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            role="group"
            aria-label="View mode"
            className="flex items-center p-0.5 bg-zinc-900 border border-zinc-800 rounded-md"
          >
            {(['filtered', 'split', 'original'] as ViewMode[]).map((mode) => {
              const active = viewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onViewModeChange(mode)}
                  className={`px-2.5 py-1 text-xs font-medium rounded capitalize transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>

          <div className="hidden sm:flex items-center border border-zinc-800 rounded-md bg-zinc-900">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)))}
              className="p-1.5 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer disabled:opacity-40"
              disabled={zoom <= 1}
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="px-2 text-xs font-mono-tabular text-zinc-300 hover:text-white cursor-pointer whitespace-nowrap"
              title="Reset zoom to fit"
            >
              {zoom === 1 ? 'Fit' : `${Math.round(zoom * 100)}%`}
            </button>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
              className="p-1.5 text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer disabled:opacity-40"
              disabled={zoom >= 3}
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowReferenceModal(true)}
            className="px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            Target Reference
          </button>
        </div>
      </div>

      {/* Main Canvas Viewport */}
      <div className="relative flex-1 min-h-[340px] overflow-auto studio-scroll flex items-center justify-center p-4 sm:p-8">
        <div
          ref={stageRef}
          className="relative select-none shadow-2xl shadow-black/80 ring-1 ring-zinc-800/90 bg-[#050507] overflow-hidden"
          style={{
            aspectRatio: `${aspectRatio}`,
            width: zoom === 1 ? 'min(100%, 1040px)' : `${Math.round(zoom * 100)}%`,
            maxHeight: zoom === 1 ? '100%' : 'none',
          }}
        >
          {/* Filtered LED Matrix Canvas */}
          <canvas
            ref={filteredCanvasRef}
            className={`block w-full h-full object-fill ${
              viewMode === 'original' ? 'opacity-0' : 'opacity-100'
            }`}
          />

          {/* Original Image Canvas (shown in Original or clipped in Split mode) */}
          <canvas
            ref={originalCanvasRef}
            className="absolute inset-0 w-full h-full object-fill pointer-events-none"
            style={{
              display: viewMode === 'filtered' ? 'none' : 'block',
              clipPath:
                viewMode === 'split'
                  ? `inset(0 ${100 - splitPercent}% 0 0)`
                  : 'inset(0 0 0 0)',
            }}
          />

          {/* Split Wipe Divider */}
          {viewMode === 'split' && (
            <>
              <div
                className="absolute top-0 bottom-0 w-px bg-amber-400/90 shadow-[0_0_8px_rgba(251,191,36,0.6)] pointer-events-none"
                style={{ left: `${splitPercent}%` }}
              />
              <button
                type="button"
                aria-label="Drag to compare original and filtered image"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setIsDraggingSplit(true);
                  updateSplitFromClientX(e.clientX);
                }}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-zinc-950/90 border border-amber-400/80 text-amber-300 flex items-center justify-center shadow-lg cursor-ew-resize hover:scale-105 transition-transform focus-visible:outline-2 focus-visible:outline-amber-400"
                style={{ left: `${splitPercent}%` }}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>

              {/* Corner split labels */}
              <div className="absolute top-3 left-3 px-2 py-1 text-[11px] font-medium text-zinc-200 bg-black/65 backdrop-blur-sm rounded pointer-events-none">
                Original
              </div>
              <div className="absolute top-3 right-3 px-2 py-1 text-[11px] font-medium text-zinc-200 bg-black/65 backdrop-blur-sm rounded pointer-events-none">
                LED Matrix
              </div>
            </>
          )}
        </div>

        {/* File Drop Overlay */}
        {isDraggingFile && (
          <div className="absolute inset-4 rounded-xl border-2 border-dashed border-amber-400 bg-zinc-950/85 backdrop-blur-sm flex flex-col items-center justify-center gap-2 z-20 pointer-events-none">
            <ImagePlus className="w-8 h-8 text-amber-400" />
            <p className="text-sm font-medium text-zinc-100">Drop image to filter</p>
            <p className="text-xs text-zinc-400">PNG, JPG, WebP, GIF, or SVG</p>
          </div>
        )}
      </div>

      {/* Bottom Sample & Source Bar */}
      <div className="shrink-0 border-t border-zinc-800/80 bg-[#09090B] px-4 lg:px-6 py-2.5 flex items-center justify-between gap-4 overflow-x-auto studio-scroll">
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="text-xs font-medium text-zinc-500 mr-1 whitespace-nowrap">
            Samples
          </span>
          {SAMPLE_SCENES.map((scene) => {
            const active = activeSampleId === scene.id;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => onSelectSample(scene.id)}
                className={`group flex items-center gap-2.5 pr-3 pl-1.5 py-1 rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-zinc-800/90 border-zinc-600 text-zinc-100'
                    : 'bg-zinc-900/50 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                }`}
              >
                <canvas
                  ref={(el) => {
                    thumbRefs.current[scene.id] = el;
                  }}
                  width={44}
                  height={25}
                  className="w-9 h-5 rounded-sm object-cover bg-black shrink-0"
                />
                <span className="text-xs font-medium">{scene.name}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onUploadClick}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ImagePlus className="w-3.5 h-3.5 text-zinc-400" />
          <span>Load Custom Image</span>
        </button>
      </div>

      {/* Reference Target Modal */}
      {showReferenceModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          onClick={() => setShowReferenceModal(false)}
        >
          <div
            className="w-full max-w-4xl bg-[#111114] border border-zinc-800 rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100">
                  Target LED Matrix Reference
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Atkinson 1-bit dithering · Square SMD diodes · Warm rose-white phosphor · Unlit diode glint
                </p>
              </div>
              <button
                type="button"
                aria-label="Close reference modal"
                onClick={() => setShowReferenceModal(false)}
                className="p-1.5 text-zinc-400 hover:text-white rounded-md hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-[#070709] flex items-center justify-center">
              <img
                src="/assets/aistudio/image_0870b0bf.png"
                alt="Reference LED matrix dithered display"
                referrerPolicy="no-referrer"
                className="w-full max-h-[70vh] object-contain rounded"
              />
            </div>
            <div className="px-5 py-3 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Maximize2 className="w-3.5 h-3.5 text-zinc-500" />
                <span>Default preset &ldquo;Reference Wall&rdquo; is tuned to replicate these optical traits.</span>
              </span>
              <button
                type="button"
                onClick={() => setShowReferenceModal(false)}
                className="px-3 py-1.5 text-xs font-medium text-zinc-950 bg-zinc-100 hover:bg-white rounded cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
