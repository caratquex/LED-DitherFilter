import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { ViewportStage } from './components/ViewportStage';
import { ControlPanel } from './components/ControlPanel';
import {
  DEFAULT_SETTINGS,
  FilterPreset,
  FilterSettings,
  MatrixMetrics,
  SAMPLE_SCENES,
  ViewMode,
} from './types/filter';
import {
  renderLedMatrixToCanvas,
  renderRawBitmapToCanvas,
} from './engine/ditherEngine';
import { getSampleSceneCanvas } from './engine/sampleGenerator';

export default function App() {
  const [settings, setSettings] = useState<FilterSettings>(DEFAULT_SETTINGS);
  const [activePresetId, setActivePresetId] = useState<string | null>('reference-wall');
  const [activeSampleId, setActiveSampleId] = useState<string | null>('orbital-relief');
  const [sourceElement, setSourceElement] = useState<HTMLImageElement | HTMLCanvasElement | null>(
    null
  );
  const [sourceLabel, setSourceLabel] = useState<string>('Orbital Relief');
  const [viewMode, setViewMode] = useState<ViewMode>('filtered');
  const [renderVersion, setRenderVersion] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<MatrixMetrics>({
    columns: DEFAULT_SETTINGS.columns,
    rows: 81,
    totalDiodes: DEFAULT_SETTINGS.columns * 81,
    litDiodes: 0,
    litPercentage: 0,
    renderWidth: 1728,
    renderHeight: 972,
  });

  const filteredCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, 2600);
  }, []);

  // Load initial sample scene on mount
  useEffect(() => {
    const canvas = getSampleSceneCanvas('orbital-relief');
    setSourceElement(canvas);
    setSourceLabel('Orbital Relief');
    setActiveSampleId('orbital-relief');
  }, []);

  // Render LED Matrix whenever source or settings change
  useEffect(() => {
    if (!sourceElement || !filteredCanvasRef.current) return;
    let rafId = 0;
    rafId = window.requestAnimationFrame(() => {
      if (!filteredCanvasRef.current) return;
      // Scale pitch dynamically so exported & previewed resolution stays sharp (~1400-1900px wide)
      const pitch = settings.columns <= 80 ? 18 : settings.columns <= 150 ? 12 : 10;
      const nextMetrics = renderLedMatrixToCanvas(
        sourceElement,
        filteredCanvasRef.current,
        settings,
        pitch
      );
      setMetrics(nextMetrics);
      setRenderVersion((v) => v + 1);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [sourceElement, settings]);

  const loadImageFile = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        setSourceElement(img);
        setSourceLabel(file.name.replace(/\.[^/.]+$/, '') || 'Uploaded Image');
        setActiveSampleId(null);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        showNotice('Could not decode that image file.');
      };
      img.src = url;
    },
    [showNotice]
  );

  // Global paste handler for Ctrl/Cmd+V image pasting
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            loadImageFile(file);
            showNotice('Loaded image from clipboard');
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [loadImageFile, showNotice]);

  const handlePasteButtonClick = async () => {
    if (!navigator.clipboard?.read) {
      showNotice('Press Ctrl+V / Cmd+V anywhere to paste an image');
      return;
    }
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imageType = item.types.find((t) => t.startsWith('image/'));
        if (imageType) {
          const blob = await item.getType(imageType);
          const file = new File([blob], 'clipboard-image.png', { type: imageType });
          loadImageFile(file);
          showNotice('Loaded image from clipboard');
          return;
        }
      }
      showNotice('No image found in clipboard');
    } catch {
      showNotice('Press Ctrl+V / Cmd+V anywhere to paste an image');
    }
  };

  const handleSelectSample = (sampleId: string) => {
    const meta = SAMPLE_SCENES.find((s) => s.id === sampleId);
    const canvas = getSampleSceneCanvas(sampleId);
    setSourceElement(canvas);
    setSourceLabel(meta?.name ?? 'Sample');
    setActiveSampleId(sampleId);
  };

  const handleSettingsChange = (patch: Partial<FilterSettings>) => {
    setActivePresetId(null);
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectPreset = (preset: FilterPreset) => {
    setActivePresetId(preset.id);
    setSettings((prev) => ({ ...prev, ...preset.settings }));
  };

  const handleReset = () => {
    setActivePresetId('reference-wall');
    setSettings(DEFAULT_SETTINGS);
    showNotice('Reset to Reference Wall preset');
  };

  const handleExportPng = () => {
    if (!filteredCanvasRef.current) return;
    const link = document.createElement('a');
    const safeName = sourceLabel.toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
    link.download = `${safeName}-led-matrix.png`;
    link.href = filteredCanvasRef.current.toDataURL('image/png');
    link.click();
    showNotice('Exported LED matrix PNG');
  };

  const handleExportRawBitmap = () => {
    if (!sourceElement) return;
    const rawCanvas = renderRawBitmapToCanvas(sourceElement, settings);
    const link = document.createElement('a');
    const safeName = sourceLabel.toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
    link.download = `${safeName}-${metrics.columns}x${metrics.rows}-1bit.png`;
    link.href = rawCanvas.toDataURL('image/png');
    link.click();
    showNotice(`Exported ${metrics.columns}×${metrics.rows} raw 1-bit bitmap`);
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#09090B] text-[#F4F4F5] lg:overflow-hidden">
      <Header
        onUploadClick={() => fileInputRef.current?.click()}
        onPasteClick={handlePasteButtonClick}
        onToggleCompare={() =>
          setViewMode((prev) => (prev === 'split' ? 'filtered' : 'split'))
        }
        isComparing={viewMode === 'split'}
        onReset={handleReset}
        onExportPng={handleExportPng}
      />

      <main className="flex-1 min-h-0 flex flex-col lg:flex-row">
        <ViewportStage
          filteredCanvasRef={filteredCanvasRef}
          sourceElement={sourceElement}
          sourceLabel={sourceLabel}
          activeSampleId={activeSampleId}
          metrics={metrics}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onSelectSample={handleSelectSample}
          onUploadClick={() => fileInputRef.current?.click()}
          onFileDrop={loadImageFile}
          renderVersion={renderVersion}
        />

        <ControlPanel
          settings={settings}
          activePresetId={activePresetId}
          onChange={handleSettingsChange}
          onSelectPreset={handleSelectPreset}
          onReset={handleReset}
          onExportRawBitmap={handleExportRawBitmap}
        />
      </main>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) loadImageFile(file);
          e.target.value = '';
        }}
      />

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 text-xs font-medium text-zinc-100 bg-zinc-900 border border-zinc-700 rounded-md shadow-xl"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
