const sampleCache = new Map<string, HTMLCanvasElement>();

function drawOrbitalRelief(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Deep void backdrop
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#09090b');
  bg.addColorStop(0.55, '#121216');
  bg.addColorStop(1, '#060608');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural vertical fins on the left (echoing industrial relief)
  for (let i = 0; i < 16; i++) {
    const x = w * 0.05 + i * (w * 0.022);
    const finGrad = ctx.createLinearGradient(x, 0, x + w * 0.015, 0);
    finGrad.addColorStop(0, '#141418');
    finGrad.addColorStop(0.5, i % 3 === 0 ? '#e4e4e7' : '#71717a');
    finGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = finGrad;
    ctx.fillRect(x, h * 0.14, w * 0.014, h * 0.62);
  }

  // Luminous radial textured torus / sunburst on the right
  const cx = w * 0.64;
  const cy = h * 0.46;
  const outerR = h * 0.28;
  const innerR = h * 0.10;

  // Radial glow behind torus
  const halo = ctx.createRadialGradient(cx, cy, innerR * 0.6, cx, cy, outerR * 1.45);
  halo.addColorStop(0, 'rgba(255,255,255,0.05)');
  halo.addColorStop(0.55, 'rgba(235,235,240,0.72)');
  halo.addColorStop(0.82, 'rgba(120,120,130,0.22)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Concentric fluted ridges inside torus so dithering produces rich tactile grain
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
  ctx.clip();

  const ridgeGrad = ctx.createRadialGradient(cx - 24, cy - 24, innerR, cx, cy, outerR);
  ridgeGrad.addColorStop(0, '#ffffff');
  ridgeGrad.addColorStop(0.45, '#d4d4d8');
  ridgeGrad.addColorStop(0.75, '#71717a');
  ridgeGrad.addColorStop(1, '#27272a');
  ctx.fillStyle = ridgeGrad;
  ctx.fillRect(cx - outerR, cy - outerR, outerR * 2, outerR * 2);

  // Fine radial petals
  for (let a = 0; a < 72; a++) {
    const angle = (a / 72) * Math.PI * 2;
    ctx.strokeStyle = a % 2 === 0 ? 'rgba(255,255,255,0.35)' : 'rgba(10,10,12,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
    ctx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR);
    ctx.stroke();
  }
  ctx.restore();

  // Upper bright orb
  const orbX = w * 0.51;
  const orbY = h * 0.16;
  const orbR = h * 0.085;
  const orbGrad = ctx.createRadialGradient(orbX - 10, orbY - 12, 4, orbX, orbY, orbR);
  orbGrad.addColorStop(0, '#ffffff');
  orbGrad.addColorStop(0.65, '#e4e4e7');
  orbGrad.addColorStop(1, '#52525b');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
  ctx.fill();

  // Central horizontal mechanical bridge bars
  for (let b = 0; b < 5; b++) {
    const by = h * 0.38 + b * (h * 0.055);
    const barGrad = ctx.createLinearGradient(0, by, 0, by + h * 0.036);
    barGrad.addColorStop(0, '#f4f4f5');
    barGrad.addColorStop(0.5, '#71717a');
    barGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = barGrad;
    ctx.fillRect(w * 0.14, by, w * 0.42, h * 0.036);
  }

  // Dark matte foreground spheres (matching reference silhouettes)
  const spheres = [
    { x: w * 0.11, y: h * 0.55, r: h * 0.105 },
    { x: w * 0.11, y: h * 0.72, r: h * 0.088 },
    { x: w * 0.22, y: h * 0.49, r: h * 0.095 },
    { x: w * 0.34, y: h * 0.42, r: h * 0.09 },
    { x: w * 0.34, y: h * 0.27, r: h * 0.095 },
    { x: w * 0.45, y: h * 0.37, r: h * 0.092 },
  ];

  for (const s of spheres) {
    const sg = ctx.createRadialGradient(s.x - s.r * 0.3, s.y - s.r * 0.3, 2, s.x, s.y, s.r);
    sg.addColorStop(0, '#2c2c34');
    sg.addColorStop(0.55, '#101014');
    sg.addColorStop(1, '#040406');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBrutalistAtrium(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#070709';
  ctx.fillRect(0, 0, w, h);

  // Diagonal skylight shafts
  for (let i = 0; i < 4; i++) {
    const startX = w * (0.16 + i * 0.18);
    const beamGrad = ctx.createLinearGradient(startX, 0, startX + w * 0.28, h);
    beamGrad.addColorStop(0, 'rgba(255,255,255,0.92)');
    beamGrad.addColorStop(0.55, 'rgba(180,180,192,0.35)');
    beamGrad.addColorStop(1, 'rgba(15,15,20,0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.lineTo(startX + w * 0.1, 0);
    ctx.lineTo(startX + w * 0.38, h);
    ctx.lineTo(startX + w * 0.14, h);
    ctx.closePath();
    ctx.fill();
  }

  // Stepped concrete monoliths
  for (let step = 0; step < 9; step++) {
    const sw = w * (0.72 - step * 0.06);
    const sh = h * 0.075;
    const sx = w * 0.14 + step * (w * 0.03);
    const sy = h * 0.86 - step * sh;
    const stepGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
    stepGrad.addColorStop(0, '#18181b');
    stepGrad.addColorStop(0.45, '#a1a1aa');
    stepGrad.addColorStop(0.5, '#f4f4f5');
    stepGrad.addColorStop(1, '#27272a');
    ctx.fillStyle = stepGrad;
    ctx.fillRect(sx, sy, sw, sh - 3);
  }

  // Foreground dark pillar
  const pillarGrad = ctx.createLinearGradient(w * 0.74, 0, w * 0.88, 0);
  pillarGrad.addColorStop(0, '#09090b');
  pillarGrad.addColorStop(0.25, '#27272a');
  pillarGrad.addColorStop(1, '#050506');
  ctx.fillStyle = pillarGrad;
  ctx.fillRect(w * 0.74, 0, w * 0.14, h);
}

function drawLunarCorona(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#050507';
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.44;
  const r = h * 0.21;

  // Corona atmosphere
  const corona = ctx.createRadialGradient(cx, cy, r * 0.85, cx, cy, r * 2.4);
  corona.addColorStop(0, '#ffffff');
  corona.addColorStop(0.18, 'rgba(255,255,255,0.85)');
  corona.addColorStop(0.45, 'rgba(180,180,195,0.35)');
  corona.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Eclipsed moon disc
  const disc = ctx.createRadialGradient(cx - 25, cy - 25, 10, cx, cy, r);
  disc.addColorStop(0, '#18181c');
  disc.addColorStop(0.85, '#070709');
  disc.addColorStop(1, '#020203');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Terrain ridges along bottom
  for (let layer = 0; layer < 4; layer++) {
    const baseY = h * (0.68 + layer * 0.075);
    const shade = 210 - layer * 55;
    ctx.fillStyle = `rgb(${shade},${shade},${shade + 6})`;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 16) {
      const n =
        Math.sin(x * 0.008 + layer * 1.4) * 26 +
        Math.cos(x * 0.021 - layer) * 12;
      ctx.lineTo(x, baseY + n);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }
}

function drawKineticWave(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#08080a';
  ctx.fillRect(0, 0, w, h);

  // Background subtle perspective grid
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= w; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Sweeping luminous ribbons
  for (let r = 0; r < 6; r++) {
    const yBase = h * 0.24 + r * 54;
    const grad = ctx.createLinearGradient(0, yBase - 40, w, yBase + 40);
    grad.addColorStop(0, '#18181b');
    grad.addColorStop(0.35, '#f4f4f5');
    grad.addColorStop(0.7, '#a1a1aa');
    grad.addColorStop(1, '#ffffff');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 22 - r * 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 12) {
      const y =
        yBase +
        Math.sin(x * 0.0065 + r * 0.55) * 95 +
        Math.cos(x * 0.013 - r * 0.3) * 28;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Highlighted floating sphere
  const sx = w * 0.72;
  const sy = h * 0.42;
  const sr = h * 0.16;
  const sg = ctx.createRadialGradient(sx - sr * 0.35, sy - sr * 0.35, 6, sx, sy, sr);
  sg.addColorStop(0, '#ffffff');
  sg.addColorStop(0.5, '#71717a');
  sg.addColorStop(1, '#09090b');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(sx, sy, sr, 0, Math.PI * 2);
  ctx.fill();
}

export function getSampleSceneCanvas(sceneId: string): HTMLCanvasElement {
  const cached = sampleCache.get(sceneId);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    switch (sceneId) {
      case 'brutalist-atrium':
        drawBrutalistAtrium(ctx, canvas.width, canvas.height);
        break;
      case 'lunar-corona':
        drawLunarCorona(ctx, canvas.width, canvas.height);
        break;
      case 'kinetic-wave':
        drawKineticWave(ctx, canvas.width, canvas.height);
        break;
      case 'orbital-relief':
      default:
        drawOrbitalRelief(ctx, canvas.width, canvas.height);
        break;
    }
  }

  sampleCache.set(sceneId, canvas);
  return canvas;
}
