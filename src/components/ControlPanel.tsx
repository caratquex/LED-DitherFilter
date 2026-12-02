import React from 'react';
import {
  DitherAlgorithm,
  DiodeShape,
  FILTER_PRESETS,
  FilterPreset,
  FilterSettings,
  PHOSPHOR_SWATCHES,
} from '../types/filter';

interface ControlPanelProps {
  settings: FilterSettings;
  activePresetId: string | null;
  onChange: (patch: Partial<FilterSettings>) => void;
  onSelectPreset: (preset: FilterPreset) => void;
  onReset: () => void;
  onExportRawBitmap: () => void;
}

interface SliderFieldProps {
  id: string;
  label: string;
  value: number;
  displayValue: string;
  min: number;
  max: number;
  step?: number;
  onChange: (val: number) => void;
}

const SliderField: React.FC<SliderFieldProps> = ({
  id,
  label,
  value,
  displayValue,
  min,
  max,
  step = 1,
  onChange,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <label htmlFor={id} className="text-zinc-300 font-medium">
        {label}
      </label>
      <span className="font-mono-tabular text-zinc-400">{displayValue}</span>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="studio-slider"
    />
  </div>
);

const ALGORITHMS: Array<{ id: DitherAlgorithm; label: string }> = [
  { id: 'atkinson', label: 'Atkinson' },
  { id: 'floyd-steinberg', label: 'Floyd-Steinberg' },
  { id: 'stucki', label: 'Stucki' },
  { id: 'bayer-4x4', label: 'Bayer 4×4' },
  { id: 'bayer-8x8', label: 'Bayer 8×8' },
  { id: 'threshold', label: 'Threshold' },
];

const DIODE_SHAPES: Array<{ id: DiodeShape; label: string }> = [
  { id: 'smd-square', label: 'SMD Square' },
  { id: 'round-dome', label: 'Round Dome' },
  { id: 'soft-pixel', label: 'Flat Cell' },
];

export const ControlPanel: React.FC<ControlPanelProps> = ({
  settings,
  activePresetId,
  onChange,
  onSelectPreset,
  onReset,
  onExportRawBitmap,
}) => {
  return (
    <aside
      aria-label="Filter controls"
      className="w-full lg:w-[340px] xl:w-[360px] shrink-0 border-t lg:border-t-0 lg:border-l border-zinc-800/90 bg-[#0E0E11] flex flex-col lg:h-full overflow-hidden"
    >
      <div className="flex-1 overflow-y-auto studio-scroll divide-y divide-zinc-800/80">
        {/* Section 1: Presets */}
        <section className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-100">Presets</h2>
            <button
              type="button"
              onClick={onReset}
              className="text-xs text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
            >
              Reset defaults
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {FILTER_PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  className={`text-left px-3 py-2.5 rounded-lg border transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 ${
                    isActive
                      ? 'bg-zinc-800/90 border-zinc-500 text-zinc-50'
                      : 'bg-zinc-900/50 border-zinc-800/90 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-900'
                  }`}
                >
                  <div className="text-xs font-medium truncate">{preset.name}</div>
                  <div className="text-[11px] text-zinc-500 truncate mt-0.5">{preset.subtitle}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 2: Matrix & Dithering */}
        <section className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-100">Matrix &amp; Dither</h2>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-zinc-300">Algorithm</span>
            <div className="grid grid-cols-2 gap-1.5">
              {ALGORITHMS.map((algo) => {
                const active = settings.algorithm === algo.id;
                return (
                  <button
                    key={algo.id}
                    type="button"
                    onClick={() => onChange({ algorithm: algo.id })}
                    className={`px-2.5 py-2 text-xs font-medium rounded-md border transition-colors duration-150 whitespace-nowrap truncate cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 ${
                      active
                        ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                        : 'bg-zinc-900/60 text-zinc-300 border-zinc-800 hover:border-zinc-700 hover:text-zinc-100'
                    }`}
                  >
                    {algo.label}
                  </button>
                );
              })}
            </div>
          </div>

          <SliderField
            id="slider-columns"
            label="LED Matrix Width"
            value={settings.columns}
            displayValue={`${settings.columns} cols`}
            min={32}
            max={240}
            step={2}
            onChange={(val) => onChange({ columns: val })}
          />

          <SliderField
            id="slider-threshold-bias"
            label="Threshold Bias"
            value={settings.thresholdBias}
            displayValue={`${settings.thresholdBias > 0 ? '+' : ''}${settings.thresholdBias}`}
            min={-90}
            max={90}
            step={1}
            onChange={(val) => onChange({ thresholdBias: val })}
          />
        </section>

        {/* Section 3: Tone Pre-Processing */}
        <section className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-100">Tone Pre-Process</h2>
            <button
              type="button"
              onClick={() => onChange({ invert: !settings.invert })}
              className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                settings.invert
                  ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {settings.invert ? 'Inverted' : 'Invert Polarity'}
            </button>
          </div>

          <SliderField
            id="slider-contrast"
            label="Contrast"
            value={settings.contrast}
            displayValue={`${settings.contrast > 0 ? '+' : ''}${settings.contrast}`}
            min={-60}
            max={120}
            step={1}
            onChange={(val) => onChange({ contrast: val })}
          />

          <SliderField
            id="slider-brightness"
            label="Brightness"
            value={settings.brightness}
            displayValue={`${settings.brightness > 0 ? '+' : ''}${settings.brightness}`}
            min={-80}
            max={80}
            step={1}
            onChange={(val) => onChange({ brightness: val })}
          />

          <SliderField
            id="slider-gamma"
            label="Gamma"
            value={settings.gamma}
            displayValue={settings.gamma.toFixed(2)}
            min={0.4}
            max={2.4}
            step={0.05}
            onChange={(val) => onChange({ gamma: val })}
          />

          <SliderField
            id="slider-edge-boost"
            label="Edge Boost"
            value={settings.edgeBoost}
            displayValue={`${settings.edgeBoost}%`}
            min={0}
            max={100}
            step={1}
            onChange={(val) => onChange({ edgeBoost: val })}
          />
        </section>

        {/* Section 4: LED Hardware Optics */}
        <section className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-100">LED Hardware Optics</h2>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-zinc-300">Diode Geometry</span>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-900/90 rounded-lg border border-zinc-800/80">
              {DIODE_SHAPES.map((shape) => {
                const active = settings.diodeShape === shape.id;
                return (
                  <button
                    key={shape.id}
                    type="button"
                    onClick={() => onChange({ diodeShape: shape.id })}
                    className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer ${
                      active
                        ? 'bg-zinc-100 text-zinc-950'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {shape.label}
                  </button>
                );
              })}
            </div>
          </div>

          <SliderField
            id="slider-diode-fill"
            label="Diode Pitch Fill"
            value={Math.round(settings.diodeFill * 100)}
            displayValue={`${Math.round(settings.diodeFill * 100)}%`}
            min={35}
            max={92}
            step={1}
            onChange={(val) => onChange({ diodeFill: val / 100 })}
          />

          <SliderField
            id="slider-bloom"
            label="Optical Halation"
            value={settings.bloom}
            displayValue={`${settings.bloom}%`}
            min={0}
            max={100}
            step={1}
            onChange={(val) => onChange({ bloom: val })}
          />

          <SliderField
            id="slider-off-glint"
            label="Unlit Diode Glint"
            value={settings.offLedGlint}
            displayValue={`${settings.offLedGlint}%`}
            min={0}
            max={40}
            step={1}
            onChange={(val) => onChange({ offLedGlint: val })}
          />

          <SliderField
            id="slider-vignette"
            label="Panel Vignette"
            value={settings.vignette}
            displayValue={`${settings.vignette}%`}
            min={0}
            max={60}
            step={1}
            onChange={(val) => onChange({ vignette: val })}
          />

          {/* Phosphor Color Swatches */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-300">Phosphor Tint</span>
              <span className="font-mono-tabular text-zinc-400">{settings.ledColor.toUpperCase()}</span>
            </div>
            <div className="flex items-center gap-2">
              {PHOSPHOR_SWATCHES.map((swatch) => {
                const selected = settings.ledColor.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={swatch.label}
                    aria-label={swatch.label}
                    onClick={() => onChange({ ledColor: swatch.hex })}
                    className={`w-7 h-7 rounded-md border transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 ${
                      selected
                        ? 'border-white scale-110 ring-2 ring-white/25'
                        : 'border-zinc-700 hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
              <label
                title="Custom phosphor color"
                className="relative w-7 h-7 rounded-md border border-zinc-700 overflow-hidden cursor-pointer flex items-center justify-center bg-zinc-900 hover:border-zinc-500"
              >
                <span className="text-[11px] text-zinc-400 font-medium">+</span>
                <input
                  type="color"
                  aria-label="Custom phosphor color"
                  value={settings.ledColor}
                  onChange={(e) => onChange({ ledColor: e.target.value })}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </label>
            </div>
          </div>
        </section>

        {/* Section 5: Secondary Export */}
        <section className="p-5 space-y-2">
          <button
            type="button"
            onClick={onExportRawBitmap}
            className="w-full py-2 px-3 text-xs font-medium text-zinc-300 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-md transition-colors cursor-pointer"
          >
            Download Raw 1-Bit Bitmap
          </button>
          <p className="text-[11px] text-zinc-500 leading-relaxed">
            Exports an exact pixel-per-diode bitmap without optical bloom or pitch gaps.
          </p>
        </section>
      </div>
    </aside>
  );
};
