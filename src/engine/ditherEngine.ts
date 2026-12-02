import { DitherAlgorithm, FilterSettings, MatrixMetrics } from '../types/filter';

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const BAYER_8X8 = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, 'F').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [255, 240, 243];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/**
 * Downsamples source image into target cols × rows and computes 1-bit dithered matrix.
 */
export function computeBinaryMatrix(
  source: HTMLImageElement | HTMLCanvasElement,
  settings: FilterSettings
): {
  binary: Uint8Array;
  cols: number;
  rows: number;
  litCount: number;
} {
  const srcWidth =
    source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const srcHeight =
    source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;

  const cols = Math.max(24, Math.min(280, Math.round(settings.columns)));
  const aspect = srcHeight > 0 && srcWidth > 0 ? srcHeight / srcWidth : 9 / 16;
  const rows = Math.max(16, Math.round(cols * aspect));

  // Step 1: High-quality area downsampling via stepped canvas scaling
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = cols;
  sampleCanvas.height = rows;
  const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
  if (!sCtx) {
    return { binary: new Uint8Array(cols * rows), cols, rows, litCount: 0 };
  }

  // Multi-step downsample if source is much larger than target for smooth anti-aliasing
  if (srcWidth > cols * 2.5) {
    const midW = Math.max(cols * 2, Math.round(srcWidth * 0.5));
    const midH = Math.max(rows * 2, Math.round(srcHeight * 0.5));
    const midCanvas = document.createElement('canvas');
    midCanvas.width = midW;
    midCanvas.height = midH;
    const midCtx = midCanvas.getContext('2d');
    if (midCtx) {
      midCtx.imageSmoothingEnabled = true;
      midCtx.imageSmoothingQuality = 'high';
      midCtx.drawImage(source, 0, 0, midW, midH);
      sCtx.imageSmoothingEnabled = true;
      sCtx.imageSmoothingQuality = 'high';
      sCtx.drawImage(midCanvas, 0, 0, cols, rows);
    } else {
      sCtx.drawImage(source, 0, 0, cols, rows);
    }
  } else {
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = 'high';
    sCtx.drawImage(source, 0, 0, cols, rows);
  }

  const imgData = sCtx.getImageData(0, 0, cols, rows);
  const data = imgData.data;
  const total = cols * rows;
  const luma = new Float32Array(total);

  // Step 2: Rec.709 grayscale + brightness, contrast, gamma, invert
  const contrastFactor =
    (259 * (settings.contrast + 255)) / (255 * (259 - settings.contrast));
  const brightnessOffset = settings.brightness * 1.4;
  const invGamma = 1 / Math.max(0.25, settings.gamma);

  for (let i = 0; i < total; i++) {
    const idx = i * 4;
    const alpha = data[idx + 3] / 255;
    // Composite against black if transparent
    const r = data[idx] * alpha;
    const g = data[idx + 1] * alpha;
    const b = data[idx + 2] * alpha;

    let y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    // Gamma curve
    y = 255 * Math.pow(clamp255(y) / 255, invGamma);
    // Brightness & Contrast
    y = contrastFactor * (y + brightnessOffset - 128) + 128;
    y = clamp255(y);

    if (settings.invert) {
      y = 255 - y;
    }
    luma[i] = y;
  }

  // Step 3: Optional Edge Boost (3x3 unsharp mask on luminance buffer)
  if (settings.edgeBoost > 0) {
    const strength = (settings.edgeBoost / 100) * 1.25;
    const sharpened = new Float32Array(total);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const c = luma[y * cols + x];
        let sum = 0;
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= rows) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= cols) continue;
            sum += luma[ny * cols + nx];
            count++;
          }
        }
        const avg = sum / count;
        sharpened[y * cols + x] = clamp255(c + (c - avg) * strength);
      }
    }
    luma.set(sharpened);
  }

  // Step 4: Dithering Kernel -> 1-bit Binary Matrix
  const binary = new Uint8Array(total);
  const threshold = 127.5 - settings.thresholdBias;
  let litCount = 0;

  const algo: DitherAlgorithm = settings.algorithm;

  if (algo === 'threshold') {
    for (let i = 0; i < total; i++) {
      const bit = luma[i] >= threshold ? 1 : 0;
      binary[i] = bit;
      litCount += bit;
    }
  } else if (algo === 'bayer-4x4') {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const mapVal = (BAYER_4X4[y & 3][x & 3] + 0.5) / 16;
        const localThreshold = threshold + (mapVal - 0.5) * 180;
        const bit = luma[i] >= localThreshold ? 1 : 0;
        binary[i] = bit;
        litCount += bit;
      }
    }
  } else if (algo === 'bayer-8x8') {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const mapVal = (BAYER_8X8[y & 7][x & 7] + 0.5) / 64;
        const localThreshold = threshold + (mapVal - 0.5) * 190;
        const bit = luma[i] >= localThreshold ? 1 : 0;
        binary[i] = bit;
        litCount += bit;
      }
    }
  } else if (algo === 'atkinson') {
    // Bill Atkinson dithering: diffuses 6/8 of error for crisp blacks & clean whites
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const oldVal = luma[i];
        const newVal = oldVal >= threshold ? 255 : 0;
        const bit = newVal === 255 ? 1 : 0;
        binary[i] = bit;
        litCount += bit;

        const err = (oldVal - newVal) / 8;
        if (x + 1 < cols) luma[i + 1] += err;
        if (x + 2 < cols) luma[i + 2] += err;
        if (y + 1 < rows) {
          const row1 = (y + 1) * cols;
          if (x - 1 >= 0) luma[row1 + x - 1] += err;
          luma[row1 + x] += err;
          if (x + 1 < cols) luma[row1 + x + 1] += err;
        }
        if (y + 2 < rows) {
          luma[(y + 2) * cols + x] += err;
        }
      }
    }
  } else if (algo === 'floyd-steinberg') {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const oldVal = luma[i];
        const newVal = oldVal >= threshold ? 255 : 0;
        const bit = newVal === 255 ? 1 : 0;
        binary[i] = bit;
        litCount += bit;

        const err = oldVal - newVal;
        if (x + 1 < cols) luma[i + 1] += (err * 7) / 16;
        if (y + 1 < rows) {
          const row1 = (y + 1) * cols;
          if (x - 1 >= 0) luma[row1 + x - 1] += (err * 3) / 16;
          luma[row1 + x] += (err * 5) / 16;
          if (x + 1 < cols) luma[row1 + x + 1] += (err * 1) / 16;
        }
      }
    }
  } else if (algo === 'stucki') {
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const oldVal = luma[i];
        const newVal = oldVal >= threshold ? 255 : 0;
        const bit = newVal === 255 ? 1 : 0;
        binary[i] = bit;
        litCount += bit;

        const err = (oldVal - newVal) / 42;
        if (x + 1 < cols) luma[i + 1] += err * 8;
        if (x + 2 < cols) luma[i + 2] += err * 4;
        if (y + 1 < rows) {
          const r1 = (y + 1) * cols;
          if (x - 2 >= 0) luma[r1 + x - 2] += err * 2;
          if (x - 1 >= 0) luma[r1 + x - 1] += err * 4;
          luma[r1 + x] += err * 8;
          if (x + 1 < cols) luma[r1 + x + 1] += err * 4;
          if (x + 2 < cols) luma[r1 + x + 2] += err * 2;
        }
        if (y + 2 < rows) {
          const r2 = (y + 2) * cols;
          if (x - 2 >= 0) luma[r2 + x - 2] += err * 1;
          if (x - 1 >= 0) luma[r2 + x - 1] += err * 2;
          luma[r2 + x] += err * 4;
          if (x + 1 < cols) luma[r2 + x + 1] += err * 2;
          if (x + 2 < cols) luma[r2 + x + 2] += err * 1;
        }
      }
    }
  }

  return { binary, cols, rows, litCount };
}

/**
 * Renders the binary LED matrix onto an output canvas with physical SMD/dome geometry,
 * off-LED ambient specular glint, optical halation/bloom, and hardware vignette.
 */
export function renderLedMatrixToCanvas(
  source: HTMLImageElement | HTMLCanvasElement,
  targetCanvas: HTMLCanvasElement,
  settings: FilterSettings,
  cellPitchPx = 12
): MatrixMetrics {
  const { binary, cols, rows, litCount } = computeBinaryMatrix(source, settings);

  const pitch = Math.max(6, Math.min(24, cellPitchPx));
  const width = cols * pitch;
  const height = rows * pitch;

  if (targetCanvas.width !== width || targetCanvas.height !== height) {
    targetCanvas.width = width;
    targetCanvas.height = height;
  }

  const ctx = targetCanvas.getContext('2d');
  if (!ctx) {
    return {
      columns: cols,
      rows,
      totalDiodes: cols * rows,
      litDiodes: litCount,
      litPercentage: 0,
      renderWidth: width,
      renderHeight: height,
    };
  }

  const ledRgb = hexToRgb(settings.ledColor);
  const housingRgb = hexToRgb(settings.housingColor);

  // 1. Matte dark PCB housing fill
  ctx.fillStyle = `rgb(${housingRgb[0]}, ${housingRgb[1]}, ${housingRgb[2]})`;
  ctx.fillRect(0, 0, width, height);

  // Subtle horizontal & vertical matrix pitch grid seams
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  for (let x = 0; x < cols; x++) {
    ctx.fillRect(x * pitch, 0, 1, height);
  }
  for (let y = 0; y < rows; y++) {
    ctx.fillRect(0, y * pitch, width, 1);
  }

  // 2. Off-LED ambient specular glint (crucial for physical LED wall realism)
  if (settings.offLedGlint > 0) {
    const glintMix = (settings.offLedGlint / 100) * 0.42;
    const glintRgb = mixRgb(housingRgb, [215, 210, 222], glintMix);
    const glintRimRgb = mixRgb(housingRgb, [130, 126, 138], glintMix * 0.65);

    const diodeSize = pitch * Math.min(0.65, Math.max(0.32, settings.diodeFill * 0.72));
    const coreDotSize = Math.max(1.2, diodeSize * 0.42);
    const housingOffset = (pitch - diodeSize) / 2;
    const coreOffset = (pitch - coreDotSize) / 2;

    // Tiny dark-gray SMD lens casing + faint pinpoint specular catchlight
    ctx.fillStyle = `rgb(${glintRimRgb[0]}, ${glintRimRgb[1]}, ${glintRimRgb[2]})`;
    for (let y = 0; y < rows; y++) {
      const py = y * pitch + housingOffset;
      for (let x = 0; x < cols; x++) {
        if (binary[y * cols + x] === 0) {
          ctx.fillRect(x * pitch + housingOffset, py, diodeSize, diodeSize);
        }
      }
    }

    ctx.fillStyle = `rgb(${glintRgb[0]}, ${glintRgb[1]}, ${glintRgb[2]})`;
    for (let y = 0; y < rows; y++) {
      const cy = y * pitch + coreOffset;
      for (let x = 0; x < cols; x++) {
        if (binary[y * cols + x] === 0) {
          ctx.fillRect(x * pitch + coreOffset, cy, coreDotSize, coreDotSize);
        }
      }
    }
  }

  // 3. Draw Lit LED Diodes onto both main canvas and a bloom extraction layer
  const useBloom = settings.bloom > 0;
  let bloomCanvas: HTMLCanvasElement | null = null;
  let bloomCtx: CanvasRenderingContext2D | null = null;

  if (useBloom) {
    bloomCanvas = document.createElement('canvas');
    bloomCanvas.width = width;
    bloomCanvas.height = height;
    bloomCtx = bloomCanvas.getContext('2d');
  }

  const diodeDim = pitch * settings.diodeFill;
  const diodeOffset = (pitch - diodeDim) / 2;
  const coreDim = diodeDim * 0.62;
  const coreOffset = (pitch - coreDim) / 2;
  const hotCoreRgb = mixRgb(ledRgb, [255, 255, 255], 0.55);

  const drawDiodesToContext = (target: CanvasRenderingContext2D, isBloomPass: boolean) => {
    const baseStyle = `rgb(${ledRgb[0]}, ${ledRgb[1]}, ${ledRgb[2]})`;
    const coreStyle = `rgb(${hotCoreRgb[0]}, ${hotCoreRgb[1]}, ${hotCoreRgb[2]})`;

    if (settings.diodeShape === 'smd-square') {
      target.fillStyle = baseStyle;
      const radius = Math.max(0.8, diodeDim * 0.18);
      for (let y = 0; y < rows; y++) {
        const py = y * pitch + diodeOffset;
        for (let x = 0; x < cols; x++) {
          if (binary[y * cols + x] === 1) {
            const px = x * pitch + diodeOffset;
            target.beginPath();
            target.roundRect(px, py, diodeDim, diodeDim, radius);
            target.fill();
          }
        }
      }
      if (!isBloomPass) {
        target.fillStyle = coreStyle;
        for (let y = 0; y < rows; y++) {
          const cy = y * pitch + coreOffset;
          for (let x = 0; x < cols; x++) {
            if (binary[y * cols + x] === 1) {
              target.fillRect(x * pitch + coreOffset, cy, coreDim, coreDim);
            }
          }
        }
      }
    } else if (settings.diodeShape === 'round-dome') {
      target.fillStyle = baseStyle;
      const r = diodeDim * 0.5;
      const halfPitch = pitch * 0.5;
      target.beginPath();
      for (let y = 0; y < rows; y++) {
        const cy = y * pitch + halfPitch;
        for (let x = 0; x < cols; x++) {
          if (binary[y * cols + x] === 1) {
            const cx = x * pitch + halfPitch;
            target.moveTo(cx + r, cy);
            target.arc(cx, cy, r, 0, Math.PI * 2);
          }
        }
      }
      target.fill();

      if (!isBloomPass) {
        target.fillStyle = coreStyle;
        const cr = r * 0.52;
        target.beginPath();
        for (let y = 0; y < rows; y++) {
          const cy = y * pitch + halfPitch;
          for (let x = 0; x < cols; x++) {
            if (binary[y * cols + x] === 1) {
              const cx = x * pitch + halfPitch;
              target.moveTo(cx + cr, cy);
              target.arc(cx, cy, cr, 0, Math.PI * 2);
            }
          }
        }
        target.fill();
      }
    } else {
      // soft-pixel
      target.fillStyle = baseStyle;
      for (let y = 0; y < rows; y++) {
        const py = y * pitch + diodeOffset;
        for (let x = 0; x < cols; x++) {
          if (binary[y * cols + x] === 1) {
            target.fillRect(x * pitch + diodeOffset, py, diodeDim, diodeDim);
          }
        }
      }
    }
  };

  drawDiodesToContext(ctx, false);

  // 4. Optical Halation & Bloom Pass
  if (useBloom && bloomCanvas && bloomCtx) {
    drawDiodesToContext(bloomCtx, true);
    const bloomStrength = settings.bloom / 100;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // Tight inner diode glow
    ctx.globalAlpha = 0.42 * bloomStrength;
    ctx.filter = `blur(${Math.max(1.5, pitch * 0.35 * bloomStrength)}px)`;
    ctx.drawImage(bloomCanvas, 0, 0);

    // Wider atmospheric halation across neighboring pitch cells
    ctx.globalAlpha = 0.32 * bloomStrength;
    ctx.filter = `blur(${Math.max(3, pitch * 1.15 * bloomStrength)}px)`;
    ctx.drawImage(bloomCanvas, 0, 0);

    ctx.restore();
  }

  // 5. Optional Physical Panel Bezel / Edge Vignette
  if (settings.vignette > 0) {
    const vAlpha = (settings.vignette / 100) * 0.72;
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.34,
      width * 0.5,
      height * 0.5,
      Math.hypot(width * 0.52, height * 0.52)
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, `rgba(0, 0, 0, ${vAlpha.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  const totalDiodes = cols * rows;
  return {
    columns: cols,
    rows,
    totalDiodes,
    litDiodes: litCount,
    litPercentage: totalDiodes > 0 ? (litCount / totalDiodes) * 100 : 0,
    renderWidth: width,
    renderHeight: height,
  };
}

/**
 * Generates a raw 1-bit pixel-exact PNG canvas (1 pixel = 1 LED bit)
 */
export function renderRawBitmapToCanvas(
  source: HTMLImageElement | HTMLCanvasElement,
  settings: FilterSettings
): HTMLCanvasElement {
  const { binary, cols, rows } = computeBinaryMatrix(source, settings);
  const canvas = document.createElement('canvas');
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const ledRgb = hexToRgb(settings.ledColor);
  const housingRgb = hexToRgb(settings.housingColor);
  const imgData = ctx.createImageData(cols, rows);
  const d = imgData.data;

  for (let i = 0; i < cols * rows; i++) {
    const on = binary[i] === 1;
    const rgb = on ? ledRgb : housingRgb;
    const idx = i * 4;
    d[idx] = rgb[0];
    d[idx + 1] = rgb[1];
    d[idx + 2] = rgb[2];
    d[idx + 3] = 255;
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}
