/* Original moving backdrop and layered portrait animation. */

(function () {
  'use strict';

  // Fallback pattern generator (256 × 256)
  function generateTransitPatternCanvas() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');

    // Seeded PRNG for deterministic, crisp retro pattern
    let seed = 94821;
    function rand() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }

    // Deep indigo base
    ctx.fillStyle = '#1E2773';
    ctx.fillRect(0, 0, size, size);

    // Woven speckled dither texture
    const speckleColors = ['#10164A', '#2B3796', '#3A4AB0', '#0C1036', '#232F85'];
    for (let i = 0; i < 4200; i++) {
      ctx.fillStyle = speckleColors[Math.floor(rand() * speckleColors.length)];
      const x = Math.floor(rand() * size);
      const y = Math.floor(rand() * size);
      const w = rand() > 0.65 ? 3 : 2;
      const h = rand() > 0.65 ? 3 : 2;
      ctx.fillRect(x, y, w, h);
    }

    // Micro neon confetti flecks
    const fleckColors = ['#E63229', '#2FD158', '#F7C927', '#1FC4B8', '#4F8BFF'];
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = fleckColors[Math.floor(rand() * fleckColors.length)];
      ctx.fillRect(Math.floor(rand() * size), Math.floor(rand() * size), 2, 2);
    }

    // Helper to draw seamlessly across tile edges
    function drawWrapped(drawFn) {
      for (let ox = -size; ox <= size; ox += size) {
        for (let oy = -size; oy <= size; oy += size) {
          ctx.save();
          ctx.translate(ox, oy);
          drawFn();
          ctx.restore();
        }
      }
    }

    // Jagged retro lightning squiggles
    const squiggles = [
      { x: 34, y: 42, angle: 0.45, color: '#E63229' },
      { x: 112, y: 28, angle: -0.65, color: '#2FD158' },
      { x: 196, y: 54, angle: 0.8, color: '#F7C927' },
      { x: 68, y: 124, angle: -0.4, color: '#1FC4B8' },
      { x: 158, y: 118, angle: 0.55, color: '#E63229' },
      { x: 234, y: 142, angle: -0.75, color: '#3E82FF' },
      { x: 26, y: 204, angle: -0.5, color: '#2FD158' },
      { x: 118, y: 214, angle: 0.65, color: '#F7C927' },
      { x: 204, y: 222, angle: -0.35, color: '#1FC4B8' }
    ];

    squiggles.forEach((sq) => {
      drawWrapped(() => {
        ctx.save();
        ctx.translate(sq.x, sq.y);
        ctx.rotate(sq.angle);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const drawPath = () => {
          ctx.beginPath();
          ctx.moveTo(-18, -8);
          ctx.lineTo(-6, 4);
          ctx.lineTo(-10, 12);
          ctx.lineTo(6, 2);
          ctx.lineTo(4, 14);
          ctx.lineTo(18, 4);
        };

        // Dark fabric drop shadow
        ctx.save();
        ctx.translate(2.5, 3);
        drawPath();
        ctx.strokeStyle = '#090D2E';
        ctx.lineWidth = 4.5;
        ctx.stroke();
        ctx.restore();

        // Colored squiggle
        drawPath();
        ctx.strokeStyle = sq.color;
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.restore();
      });
    });

    // Striped circular dots
    const dots = [
      { x: 74, y: 48, r: 7, c1: '#E63229', c2: '#F7C927' },
      { x: 162, y: 36, r: 6.5, c1: '#1FC4B8', c2: '#2FD158' },
      { x: 228, y: 84, r: 7, c1: '#F7C927', c2: '#E63229' },
      { x: 32, y: 146, r: 6.5, c1: '#3E82FF', c2: '#1FC4B8' },
      { x: 124, y: 158, r: 7.5, c1: '#2FD158', c2: '#1FC4B8' },
      { x: 192, y: 174, r: 6.5, c1: '#E63229', c2: '#FF7A2F' },
      { x: 78, y: 232, r: 7, c1: '#F7C927', c2: '#E63229' },
      { x: 242, y: 238, r: 6, c1: '#2FD158', c2: '#3E82FF' }
    ];

    dots.forEach((d) => {
      drawWrapped(() => {
        // Shadow
        ctx.beginPath();
        ctx.arc(d.x + 2, d.y + 2.5, d.r, 0, Math.PI * 2);
        ctx.fillStyle = '#090D2E';
        ctx.fill();

        // Clipped striped circle
        ctx.save();
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = d.c1;
        ctx.fillRect(d.x - d.r, d.y - d.r, d.r * 2, d.r * 2);
        ctx.fillStyle = d.c2;
        for (let sx = d.x - d.r; sx < d.x + d.r; sx += 4) {
          ctx.fillRect(sx, d.y - d.r, 2, d.r * 2);
        }
        ctx.restore();
      });
    });

    return c;
  }

  // Portrait compositing and parallax
  const transitBgLayer = document.getElementById('transitBgLayer');
  const portraitStage = document.getElementById('portraitStage');
  const portraitLayerBackground = document.getElementById('portraitLayerBackground');
  const characterCanvas = document.getElementById('characterCanvas');
  const foregroundCanvas = document.getElementById('foregroundCanvas');
  const charCtx = characterCanvas.getContext('2d');
  const frontCtx = foregroundCanvas.getContext('2d');

  const STAGE_W = 640;
  const STAGE_H = 640;
  const MIN_SHIFT_PX = 1.0;
  const MAX_SHIFT_PX = 4.0;

  const state = {
    middleLayer: null,      // { canvas, minX, maxX } for Victor.webp (Layer 2)
    topLayer: null,         // { canvas, isPreCutMask } for back.webp (Layer 3)
    pointerOffsetX: 0,
    targetPointerX: 0
  };

  // Draw image with object-fit: cover centering
  function drawImageCover(ctx, source, w, h) {
    const sw = source.naturalWidth || source.width;
    const sh = source.naturalHeight || source.height;
    if (!sw || !sh) return;
    const scale = Math.max(w / sw, h / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    const dx = (w - dw) / 2;
    const dy = (h - dh) / 2;
    ctx.drawImage(source, dx, dy, dw, dh);
  }

  // Middle Layer Helper (Victor.webp):
  // Preserves native alpha if transparent, or border-flood-fills outer white
  // while keeping interior light colors (like the lavender shirt) intact.
  // Also measures normalized silhouette horizontal bounds [minX, maxX] for edge pinning.
  function prepareMiddleLayerCanvas(img) {
    const c = document.createElement('canvas');
    c.width = STAGE_W;
    c.height = STAGE_H;
    const ctx = c.getContext('2d');
    drawImageCover(ctx, img, STAGE_W, STAGE_H);

    try {
      const imgData = ctx.getImageData(0, 0, STAGE_W, STAGE_H);
      const data = imgData.data;

      function isOpaqueWhite(idx) {
        return data[idx] >= 244 && data[idx + 1] >= 244 && data[idx + 2] >= 244 && data[idx + 3] >= 250;
      }

      const corners = [
        0,
        (STAGE_W - 1) * 4,
        ((STAGE_H - 1) * STAGE_W) * 4,
        ((STAGE_H - 1) * STAGE_W + (STAGE_W - 1)) * 4
      ];

      const hasOpaqueWhiteCorners = corners.some((idx) => isOpaqueWhite(idx));

      if (hasOpaqueWhiteCorners) {
        const visited = new Uint8Array(STAGE_W * STAGE_H);
        const queue = new Int32Array(STAGE_W * STAGE_H);
        let head = 0;
        let tail = 0;

        function tryEnqueue(x, y) {
          const pos = y * STAGE_W + x;
          if (visited[pos]) return;
          const idx = pos * 4;
          if (data[idx] >= 238 && data[idx + 1] >= 238 && data[idx + 2] >= 238 && data[idx + 3] >= 240) {
            visited[pos] = 1;
            queue[tail++] = pos;
          }
        }

        for (let x = 0; x < STAGE_W; x++) {
          tryEnqueue(x, 0);
          tryEnqueue(x, STAGE_H - 1);
        }
        for (let y = 0; y < STAGE_H; y++) {
          tryEnqueue(0, y);
          tryEnqueue(STAGE_W - 1, y);
        }

        while (head < tail) {
          const pos = queue[head++];
          const idx = pos * 4;
          data[idx + 3] = 0;

          const x = pos % STAGE_W;
          const y = (pos - x) / STAGE_W;

          if (x > 0) tryEnqueue(x - 1, y);
          if (x < STAGE_W - 1) tryEnqueue(x + 1, y);
          if (y > 0) tryEnqueue(x, y - 1);
          if (y < STAGE_H - 1) tryEnqueue(x, y + 1);
        }

        // Gentle 1px edge softening against white fringe
        for (let y = 1; y < STAGE_H - 1; y++) {
          for (let x = 1; x < STAGE_W - 1; x++) {
            const pos = y * STAGE_W + x;
            if (visited[pos]) continue;
            if (
              visited[pos - 1] ||
              visited[pos + 1] ||
              visited[pos - STAGE_W] ||
              visited[pos + STAGE_W]
            ) {
              const idx = pos * 4;
              const lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
              if (lum > 220) {
                data[idx + 3] = Math.min(data[idx + 3], 130);
              }
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);
      }

      // Measure silhouette horizontal bounds for accurate edge-pinning stretch
      let minPx = STAGE_W;
      let maxPx = 0;
      for (let y = 0; y < STAGE_H; y += 2) {
        for (let x = 0; x < STAGE_W; x += 2) {
          const alpha = data[(y * STAGE_W + x) * 4 + 3];
          if (alpha > 40) {
            if (x < minPx) minPx = x;
            if (x > maxPx) maxPx = x;
          }
        }
      }

      const validBounds = maxPx > minPx + 40;
      return {
        canvas: c,
        minX: validBounds ? minPx / STAGE_W : 0.08,
        maxX: validBounds ? maxPx / STAGE_W : 0.92
      };
    } catch (err) {
      // Graceful fallback if opened via file:// with canvas pixel read restrictions
      return { canvas: c, minX: 0.08, maxX: 0.92 };
    }
  }

  // Front Cutout Layer Helper (back.webp):
  // 1. If image already has a transparent cutout hole, use it directly.
  // 2. If image is a black-and-white cutout mask (dark outer border + white silhouette),
  //    smoothly key white luminance to transparency for crisp anti-aliased hair edges.
  // 3. Otherwise treat as a full photo backdrop to be punched with destination-out.
  function prepareTopCutoutCanvas(img) {
    const c = document.createElement('canvas');
    c.width = STAGE_W;
    c.height = STAGE_H;
    const ctx = c.getContext('2d');
    drawImageCover(ctx, img, STAGE_W, STAGE_H);

    try {
      const imgData = ctx.getImageData(0, 0, STAGE_W, STAGE_H);
      const data = imgData.data;

      // Check if image already contains transparent pixels (native cutout)
      let transparentCount = 0;
      for (let i = 3; i < data.length; i += 64) {
        if (data[i] < 200) {
          transparentCount++;
          if (transparentCount > 25) {
            return { canvas: c, isPreCutMask: true };
          }
        }
      }

      // Check if opaque black-and-white mask (dark corners + bright white center)
      const cornerIndices = [
        0,
        (STAGE_W - 1) * 4,
        ((STAGE_H - 1) * STAGE_W) * 4,
        ((STAGE_H - 1) * STAGE_W + (STAGE_W - 1)) * 4
      ];
      const darkCorners = cornerIndices.filter((idx) => {
        const lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        return lum < 35;
      }).length >= 2;

      const centerIdx = (Math.floor(STAGE_H * 0.52) * STAGE_W + Math.floor(STAGE_W * 0.5)) * 4;
      const centerLum = (data[centerIdx] + data[centerIdx + 1] + data[centerIdx + 2]) / 3;

      if (darkCorners && centerLum > 200) {
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = (r + g + b) / 3;
          const alpha = Math.max(0, Math.min(255, Math.round(255 - lum)));
          // Keep grayscale outer mask pure black so anti-aliased hair edges have zero white halo
          if (Math.abs(r - g) < 24 && Math.abs(g - b) < 24) {
            data[i] = 0;
            data[i + 1] = 0;
            data[i + 2] = 0;
          }
          data[i + 3] = alpha;
        }
        ctx.putImageData(imgData, 0, 0);
        return { canvas: c, isPreCutMask: true };
      }

      return { canvas: c, isPreCutMask: false };
    } catch (err) {
      // Graceful fallback if opened via file:// with canvas pixel read restrictions
      return { canvas: c, isPreCutMask: true };
    }
  }

  // Apply background public transit pattern texture
  function applySitePattern(url) {
    transitBgLayer.style.backgroundImage = `url("${url}")`;
  }

  // Composite Layer 2 (Victor.webp) and Layer 3 (back.webp)
  function compositePortraitLayers() {
    charCtx.clearRect(0, 0, STAGE_W, STAGE_H);
    frontCtx.clearRect(0, 0, STAGE_W, STAGE_H);

    if (state.middleLayer) {
      charCtx.drawImage(state.middleLayer.canvas, 0, 0, STAGE_W, STAGE_H);
    }

    if (state.topLayer) {
      frontCtx.globalCompositeOperation = 'source-over';
      frontCtx.drawImage(state.topLayer.canvas, 0, 0, STAGE_W, STAGE_H);

      // If Layer 3 is a full photo backdrop (not pre-cut), punch out Victor's silhouette
      if (!state.topLayer.isPreCutMask && state.middleLayer) {
        frontCtx.globalCompositeOperation = 'destination-out';
        frontCtx.drawImage(state.middleLayer.canvas, 0, 0, STAGE_W, STAGE_H);
        frontCtx.globalCompositeOperation = 'source-over';
      }
    }
  }

  // Probe local relative asset paths sequentially
  function probeImagePaths(paths, onSuccess) {
    let index = 0;
    function tryNext() {
      if (index >= paths.length) return;
      const path = paths[index++];
      const img = new Image();
      img.onload = () => onSuccess(img, path);
      img.onerror = tryNext;
      img.src = path;
    }
    tryNext();
  }

  // CSS loads the supplied pattern. Generate a fallback only if it is missing.
  const patternImage = new Image();
  patternImage.onerror = () => {
    applySitePattern(generateTransitPatternCanvas().toDataURL('image/png'));
  };
  patternImage.src = 'pattern.jpg';

  // Load Layer 1 (person background): backlayer.webp
  probeImagePaths(['backlayer.webp', 'Backlayer.webp', 'images/backlayer.webp'], (img, path) => {
    portraitLayerBackground.style.backgroundImage = `url("${path}")`;
  });

  // Load Layer 2 (middle shifting portrait): Victor.webp
  probeImagePaths(['Victor.webp', 'victor.webp', 'images/victor.webp'], (img) => {
    state.middleLayer = prepareMiddleLayerCanvas(img);
    compositePortraitLayers();
  });

  // Load Layer 3 (front cutout layer): back.webp
  probeImagePaths(['back.webp', 'Back.webp', 'images/back.webp'], (img) => {
    state.topLayer = prepareTopCutoutCanvas(img);
    compositePortraitLayers();
  });

  // Randomized horizontal oscillator (1px-4px centered around 2-3px) with edge-pin stretch & skew
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = true;
  let frameId;

  function syncAnimation() {
    cancelAnimationFrame(frameId);
    const paused = prefersReducedMotion.matches || document.hidden || !visible;
    transitBgLayer.style.animationPlayState = paused ? 'paused' : 'running';
    if (paused) {
      characterCanvas.style.transform = 'none';
      state.pointerOffsetX = 0;
      state.targetPointerX = 0;
      return;
    }
    swing.lastTime = performance.now();
    frameId = requestAnimationFrame(animatePortraitLayer);
  }

  function pickWeightedAmplitude() {
    const bell = (Math.random() + Math.random()) * 0.5;
    return Math.min(MAX_SHIFT_PX, Math.max(MIN_SHIFT_PX, MIN_SHIFT_PX + bell * (MAX_SHIFT_PX - MIN_SHIFT_PX)));
  }

  const swing = {
    direction: 1,
    fromShift: 0,
    toShift: pickWeightedAmplitude(),
    progress: 0,
    lastTime: performance.now(),
    baseDurationMs: 1150
  };

  portraitStage.addEventListener('pointermove', (e) => {
    const rect = portraitStage.getBoundingClientRect();
    const normX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    state.targetPointerX = normX * 1.4;
  });

  portraitStage.addEventListener('pointerleave', () => {
    state.targetPointerX = 0;
  });

  function animatePortraitLayer(now) {
    const dt = Math.min(100, Math.max(0, now - swing.lastTime));
    swing.lastTime = now;

    state.pointerOffsetX += (state.targetPointerX - state.pointerOffsetX) * 0.12;

    swing.progress += dt / swing.baseDurationMs;
    if (swing.progress >= 1) {
      swing.progress = 0;
      swing.fromShift = swing.toShift;
      swing.direction *= -1;
      const nextAmp = pickWeightedAmplitude();
      swing.toShift = swing.direction * nextAmp;
      const travel = Math.abs(swing.toShift - swing.fromShift);
      swing.baseDurationMs = 950 + Math.min(travel, 8) * 68 + Math.random() * 140;
    }
    const eased = 0.5 - 0.5 * Math.cos(Math.PI * swing.progress);
    const waveOffset = swing.fromShift + (swing.toShift - swing.fromShift) * eased;

    const rawShift = waveOffset + state.pointerOffsetX;
    const clampedShift = Math.max(-MAX_SHIFT_PX, Math.min(MAX_SHIFT_PX, rawShift));

    if (Math.abs(clampedShift) > 0.01) {
      // Anchor scaling at the leading silhouette edge so it stays flush with back.webp
      // instead of hiding behind it, while the trailing edge pulls away cleanly.
      const minX = state.middleLayer ? state.middleLayer.minX : 0.08;
      const maxX = state.middleLayer ? state.middleLayer.maxX : 0.92;
      const frameW = portraitStage.clientWidth || 360;
      const spanPx = Math.max(120, (maxX - minX) * frameW);

      const anchorPct = (clampedShift >= 0 ? maxX : minX) * 100;
      const absShift = Math.abs(clampedShift);

      const scaleX = Math.max(0.75, 1 - (absShift * 0.92) / spanPx);
      const residualTx = clampedShift * 0.08;
      const skewDeg = Math.max(-2.5, Math.min(2.5, -(clampedShift / 4.0) * 0.28));

      characterCanvas.style.transformOrigin = `${anchorPct.toFixed(1)}% 100%`;
      characterCanvas.style.transform = `translate3d(${residualTx.toFixed(2)}px, 0, 0) scaleX(${scaleX.toFixed(5)}) skewX(${skewDeg.toFixed(3)}deg)`;
    } else {
      characterCanvas.style.transformOrigin = '50% 50%';
      characterCanvas.style.transform = `translate3d(${clampedShift.toFixed(2)}px, 0, 0)`;
    }

    frameId = requestAnimationFrame(animatePortraitLayer);
  }

  document.addEventListener('visibilitychange', syncAnimation);
  prefersReducedMotion.addEventListener('change', syncAnimation);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncAnimation();
    });
    observer.observe(portraitStage);
  }
  syncAnimation();
})();
