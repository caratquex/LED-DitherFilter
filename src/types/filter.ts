export type DitherAlgorithm =
  | 'atkinson'
  | 'floyd-steinberg'
  | 'stucki'
  | 'bayer-4x4'
  | 'bayer-8x8'
  | 'threshold';

export type DiodeShape = 'smd-square' | 'round-dome' | 'soft-pixel';

export type ViewMode = 'filtered' | 'split' | 'original';

export interface FilterSettings {
  // Matrix & Dither
  columns: number;
  algorithm: DitherAlgorithm;
  thresholdBias: number;

  // Tone Pre-Processing
  contrast: number;
  brightness: number;
  gamma: number;
  edgeBoost: number;
  invert: boolean;

  // LED Hardware Optics
  diodeShape: DiodeShape;
  diodeFill: number; // 0.35 to 0.92
  bloom: number; // 0 to 100
  offLedGlint: number; // 0 to 40
  ledColor: string;
  housingColor: string;
  vignette: number; // 0 to 60
}

export interface FilterPreset {
  id: string;
  name: string;
  subtitle: string;
  settings: Partial<FilterSettings>;
}

export interface MatrixMetrics {
  columns: number;
  rows: number;
  totalDiodes: number;
  litDiodes: number;
  litPercentage: number;
  renderWidth: number;
  renderHeight: number;
}

export interface SampleScene {
  id: string;
  name: string;
  subtitle: string;
}

export const PHOSPHOR_SWATCHES: Array<{ label: string; hex: string }> = [
  { label: 'Rose White', hex: '#FFF0F3' },
  { label: 'Pure White', hex: '#FFFFFF' },
  { label: 'Warm Amber', hex: '#FFB347' },
  { label: 'Phosphor Green', hex: '#4ADE80' },
  { label: 'Ice Blue', hex: '#7DD3FC' },
  { label: 'Crimson Red', hex: '#FB7185' },
];

export const DEFAULT_SETTINGS: FilterSettings = {
  columns: 144,
  algorithm: 'atkinson',
  thresholdBias: 0,
  contrast: 24,
  brightness: 4,
  gamma: 1.05,
  edgeBoost: 35,
  invert: false,
  diodeShape: 'smd-square',
  diodeFill: 0.62,
  bloom: 42,
  offLedGlint: 16,
  ledColor: '#FFF0F3',
  housingColor: '#070609',
  vignette: 18,
};

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: 'reference-wall',
    name: 'Reference Wall',
    subtitle: 'Atkinson · Rose SMD',
    settings: {
      columns: 144,
      algorithm: 'atkinson',
      thresholdBias: 0,
      contrast: 24,
      brightness: 4,
      gamma: 1.05,
      edgeBoost: 35,
      invert: false,
      diodeShape: 'smd-square',
      diodeFill: 0.62,
      bloom: 42,
      offLedGlint: 16,
      ledColor: '#FFF0F3',
      housingColor: '#070609',
      vignette: 18,
    },
  },
  {
    id: 'mac-1bit',
    name: 'Classic 1-Bit',
    subtitle: 'Crisp Atkinson · Pure',
    settings: {
      columns: 160,
      algorithm: 'atkinson',
      thresholdBias: 0,
      contrast: 15,
      brightness: 0,
      gamma: 1.0,
      edgeBoost: 25,
      invert: false,
      diodeShape: 'smd-square',
      diodeFill: 0.78,
      bloom: 8,
      offLedGlint: 4,
      ledColor: '#FFFFFF',
      housingColor: '#050506',
      vignette: 0,
    },
  },
  {
    id: 'stage-p4',
    name: 'Stage P4 Wall',
    subtitle: 'Floyd-Steinberg · Bloom',
    settings: {
      columns: 120,
      algorithm: 'floyd-steinberg',
      thresholdBias: -4,
      contrast: 20,
      brightness: 2,
      gamma: 1.1,
      edgeBoost: 20,
      invert: false,
      diodeShape: 'round-dome',
      diodeFill: 0.56,
      bloom: 68,
      offLedGlint: 22,
      ledColor: '#FFF7ED',
      housingColor: '#08080A',
      vignette: 24,
    },
  },
  {
    id: 'amber-terminal',
    name: 'Amber Matrix',
    subtitle: 'Bayer 4×4 · Warm',
    settings: {
      columns: 128,
      algorithm: 'bayer-4x4',
      thresholdBias: 0,
      contrast: 18,
      brightness: 4,
      gamma: 1.0,
      edgeBoost: 30,
      invert: false,
      diodeShape: 'smd-square',
      diodeFill: 0.65,
      bloom: 46,
      offLedGlint: 12,
      ledColor: '#FFB347',
      housingColor: '#0A0704',
      vignette: 20,
    },
  },
  {
    id: 'phosphor-green',
    name: 'Phosphor Grid',
    subtitle: 'Stucki · Emerald',
    settings: {
      columns: 136,
      algorithm: 'stucki',
      thresholdBias: 0,
      contrast: 22,
      brightness: 0,
      gamma: 1.0,
      edgeBoost: 25,
      invert: false,
      diodeShape: 'round-dome',
      diodeFill: 0.6,
      bloom: 48,
      offLedGlint: 10,
      ledColor: '#4ADE80',
      housingColor: '#040906',
      vignette: 22,
    },
  },
  {
    id: 'high-silhouette',
    name: 'Hard Silhouette',
    subtitle: 'Threshold · High Contrast',
    settings: {
      columns: 112,
      algorithm: 'threshold',
      thresholdBias: 6,
      contrast: 52,
      brightness: -4,
      gamma: 1.0,
      edgeBoost: 45,
      invert: false,
      diodeShape: 'smd-square',
      diodeFill: 0.68,
      bloom: 36,
      offLedGlint: 18,
      ledColor: '#FFF0F3',
      housingColor: '#070609',
      vignette: 14,
    },
  },
];

export const SAMPLE_SCENES: SampleScene[] = [
  {
    id: 'orbital-relief',
    name: 'Orbital Relief',
    subtitle: 'Spheres & Radial Ring',
  },
  {
    id: 'brutalist-atrium',
    name: 'Brutalist Atrium',
    subtitle: 'Concrete Light Shafts',
  },
  {
    id: 'lunar-corona',
    name: 'Lunar Corona',
    subtitle: 'Eclipse & Horizon',
  },
  {
    id: 'kinetic-wave',
    name: 'Kinetic Wave',
    subtitle: 'Ribbons & Geometry',
  },
];
