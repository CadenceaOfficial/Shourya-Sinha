'use strict';

/*
  Aperture — Cadencea's generative background.
  A seeded field of pale currents drifts behind the selected work. The drawing
  is rendered live on a single canvas; no assets, libraries or network calls.
*/
(() => {
  const section = document.querySelector('[data-work-art]');
  const canvas = document.getElementById('work-canvas');
  if (!section || !canvas) return;

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  const INK = '#171714';
  const IVORY = [246, 244, 239];
  const SAGE = [169, 198, 162];
  const GREEN = [33, 87, 38];
  const TAU = Math.PI * 2;
  const SEED = 7;

  const rgba = (rgb, alpha) => `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    time: 0,
    composition: null,
    running: false,
    visible: true,
    raf: 0,
    lastTime: 0,
    pointer: {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      nx: 0.5,
      ny: 0.5,
      strength: 0,
      targetStrength: 0
    }
  };

  function mulberry32(seed) {
    let value = seed >>> 0;
    return function random() {
      value = (value + 0x6d2b79f5) >>> 0;
      let t = value;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildComposition(width, height) {
    const random = mulberry32(SEED);
    const range = (min, max) => min + random() * (max - min);
    const wide = width > height * 1.65;
    const portrait = width < 640;

    const steps = width > 1100 ? 158 : width > 760 ? 140 : 116;
    const margin = width * 0.06;
    const xs = new Float32Array(steps + 1);
    for (let i = 0; i <= steps; i += 1) {
      xs[i] = -margin + (i / steps) * (width + margin * 2);
    }

    const flow = {
      centerY: height * range(0.47, 0.54),
      span: height * range(0.59, 0.69),
      freq1: range(1.2, 2.05),
      freq2: range(1.9, 3.55),
      freq3: range(0.85, 1.5),
      phase: range(0, TAU),
      drift: range(0, TAU)
    };

    const apertureBase = portrait ? width : Math.min(width, height);
    const apertureRadius = Math.max(
      52,
      apertureBase * (portrait ? range(0.17, 0.21) : range(0.13, 0.16))
    );

    const aperture = {
      x: width * (portrait ? range(0.55, 0.64) : range(0.64, 0.71)),
      y: height * range(0.38, 0.5),
      radius: apertureRadius,
      stretch: range(1.02, 1.3),
      tilt: range(-0.42, 0.42),
      lobes: 3 + Math.floor(random() * 3),
      phase: range(0, TAU),
      wobble: range(0.085, 0.14),
      wobbleFine: range(0.025, 0.055),
      driftA: range(0, TAU),
      driftB: range(0, TAU),
      ticks: Array.from({ length: 5 }, () => range(0, TAU))
    };

    function makeSheet(options) {
      const strands = [];
      for (let j = 0; j < options.count; j += 1) {
        const v = ((j + 0.5) / options.count) * 2 - 1;
        const accent = j % options.accentEvery === options.accentOffset;
        const seam = j % options.seamEvery === options.seamOffset;
        const strong = accent || seam;
        const alpha = strong ? range(0.34, 0.48) : range(options.alphaMin, options.alphaMax);
        const rgb = strong ? (random() < 0.6 ? SAGE : IVORY) : (random() < 0.075 ? SAGE : IVORY);
        const strand = {
          v,
          alpha,
          rgb,
          color: rgba(rgb, alpha),
          width: strong ? range(1, 1.45) : options.width,
          from: Math.floor(range(0, 0.055) * steps),
          to: Math.ceil(range(0.945, 1) * steps),
          sinV1: Math.sin(v * 2.6),
          cosV1: Math.cos(v * 2.6),
          sinV2: Math.sin(v * 3.4),
          cosV2: Math.cos(v * 3.4),
          sinV3: Math.sin(v * 1.3),
          cosV3: Math.cos(v * 1.3),
          sinVz: Math.sin(v * 2.2),
          cosVz: Math.cos(v * 2.2)
        };
        strands.push(strand);
      }
      return {
        ...options,
        strands,
        f1: flow.freq1 * options.freqScale1,
        f2: flow.freq2 * options.freqScale2,
        f3: flow.freq3 * options.freqScale3
      };
    }

    const mainCount = portrait ? 82 : wide ? 104 : 116;
    const sheets = [
      makeSheet({
        count: portrait ? 16 : 22,
        alphaMin: 0.02,
        alphaMax: 0.05,
        width: 0.55,
        accentEvery: 17,
        accentOffset: 8,
        seamEvery: 23,
        seamOffset: 11,
        scale: 1.21,
        phaseShift: 2.25,
        depth: 0.5,
        freqScale1: 1.3,
        freqScale2: 0.82,
        freqScale3: 0.95
      }),
      makeSheet({
        count: mainCount,
        alphaMin: 0.055,
        alphaMax: 0.175,
        width: 0.62,
        accentEvery: 29,
        accentOffset: 13,
        seamEvery: 41,
        seamOffset: 20,
        scale: 1,
        phaseShift: 0,
        depth: 1,
        freqScale1: 1,
        freqScale2: 1,
        freqScale3: 1
      }),
      makeSheet({
        count: portrait ? 12 : 16,
        alphaMin: 0.03,
        alphaMax: 0.085,
        width: 0.55,
        accentEvery: 13,
        accentOffset: 6,
        seamEvery: 19,
        seamOffset: 9,
        scale: 0.73,
        phaseShift: 4.15,
        depth: 1.35,
        freqScale1: 0.72,
        freqScale2: 1.4,
        freqScale3: 0.85
      })
    ];

    return {
      width,
      height,
      steps,
      xs,
      flow,
      aperture,
      sheets,
      scratch: {
        wave1Sin: new Float32Array(steps + 1),
        wave1Cos: new Float32Array(steps + 1),
        wave2Sin: new Float32Array(steps + 1),
        wave2Cos: new Float32Array(steps + 1),
        wave3Sin: new Float32Array(steps + 1),
        wave3Cos: new Float32Array(steps + 1),
        depthSin: new Float32Array(steps + 1),
        depthCos: new Float32Array(steps + 1)
      },
      pointerRadius: Math.max(96, Math.min(width, height) * 0.32)
    };
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (width === state.width && height === state.height && dpr === state.dpr) return;

    state.width = width;
    state.height = height;
    state.dpr = dpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    state.composition = buildComposition(width, height);

    state.pointer.x = state.pointer.targetX = width / 2;
    state.pointer.y = state.pointer.targetY = height / 2;
    state.pointer.nx = state.pointer.ny = 0.5;
    state.pointer.strength = 0;
    state.pointer.targetStrength = 0;

    drawFrame(state.time);
  }

  function apertureCenter(composition, time) {
    const { aperture, width, height } = composition;
    const scale = Math.min(width, height) / 620;
    return {
      x: aperture.x +
        Math.sin(time * 0.023 + aperture.driftA) * 5 * scale +
        (state.pointer.nx - 0.5) * 8,
      y: aperture.y +
        Math.cos(time * 0.019 + aperture.driftB) * 4 * scale +
        (state.pointer.ny - 0.5) * 6
    };
  }

  function aperturePoint(composition, cy, cx, angle, scale, time) {
    const { aperture } = composition;
    const wobble = 1 +
      aperture.wobble * Math.sin(aperture.lobes * angle + aperture.phase + time * 0.028) +
      aperture.wobbleFine * Math.sin((aperture.lobes + 3) * angle - aperture.phase * 1.6 - time * 0.019);
    const radius = aperture.radius * wobble * scale * (1 + Math.sin(time * 0.11 + aperture.phase) * 0.012);
    const localX = Math.cos(angle) * radius * aperture.stretch;
    const localY = Math.sin(angle) * radius * 0.82;
    const cosTilt = Math.cos(aperture.tilt);
    const sinTilt = Math.sin(aperture.tilt);
    return {
      x: cx + localX * cosTilt - localY * sinTilt,
      y: cy + localX * sinTilt + localY * cosTilt
    };
  }

  function apertureRing(composition, center, scale, time) {
    const count = 192;
    const points = new Float32Array((count + 1) * 2);
    for (let i = 0; i <= count; i += 1) {
      const point = aperturePoint(composition, center.y, center.x, (i / count) * TAU, scale, time);
      points[i * 2] = point.x;
      points[i * 2 + 1] = point.y;
    }
    return points;
  }

  function drawSheet(composition, sheet, time) {
    const { steps, xs, flow, aperture, width, height } = composition;
    const { pointer } = state;
    const centerX = width / 2;
    const driftY = flow.centerY + Math.sin(time * 0.045 + flow.drift) * 5;
    const span = flow.span * sheet.scale * (1 + Math.sin(time * 0.065 + sheet.phaseShift) * 0.013);
    const shear = Math.sin(time * 0.021 + flow.drift) * 10;
    const center = apertureCenter(composition, time);

    const wave1Sin = composition.scratch.wave1Sin;
    const wave1Cos = composition.scratch.wave1Cos;
    const wave2Sin = composition.scratch.wave2Sin;
    const wave2Cos = composition.scratch.wave2Cos;
    const wave3Sin = composition.scratch.wave3Sin;
    const wave3Cos = composition.scratch.wave3Cos;
    const depthSin = composition.scratch.depthSin;
    const depthCos = composition.scratch.depthCos;

    for (let i = 0; i <= steps; i += 1) {
      const x = xs[i];
      const a1 = x * 0.006 * sheet.f1 + flow.phase + sheet.phaseShift + time * 0.13;
      const a2 = x * 0.003 * sheet.f2 - time * 0.09 + flow.phase * 1.8;
      const a3 = x * 0.01 * sheet.f3 - time * 0.07;
      const az = x * 0.005 * sheet.f2 + flow.phase + time * 0.1;
      wave1Sin[i] = Math.sin(a1);
      wave1Cos[i] = Math.cos(a1);
      wave2Sin[i] = Math.sin(a2);
      wave2Cos[i] = Math.cos(a2);
      wave3Sin[i] = Math.sin(a3);
      wave3Cos[i] = Math.cos(a3);
      depthSin[i] = Math.sin(az);
      depthCos[i] = Math.cos(az);
    }

    const apertureInfluence = aperture.radius * 1.75;
    const apertureInfluenceSq = apertureInfluence * apertureInfluence;
    const aperturePush = aperture.radius * 0.25;
    const pointerRadius = composition.pointerRadius;
    const pointerRadiusSq = pointerRadius * pointerRadius;
    const pointerPush = pointer.strength * 22 * sheet.depth;
    const parallaxX = (pointer.nx - 0.5) * 18 * sheet.depth;
    const parallaxY = (pointer.ny - 0.5) * 12 * sheet.depth;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let j = 0; j < sheet.strands.length; j += 1) {
      const strand = sheet.strands[j];
      const v = strand.v;
      const absV = Math.abs(v);
      const amplitude1 = 22 + 34 * absV;
      const amplitude2 = 12 + 16 * (1 - absV);
      const sinV1 = strand.sinV1;
      const cosV1 = strand.cosV1;
      const sinV2 = strand.sinV2;
      const cosV2 = strand.cosV2;
      const sinV3 = strand.sinV3;
      const cosV3 = strand.cosV3;
      const sinVz = strand.sinVz;
      const cosVz = strand.cosVz;
      const baseY = driftY + v * span;

      ctx.beginPath();
      for (let i = strand.from; i <= strand.to; i += 1) {
        const x = xs[i];
        let y = baseY +
          (wave1Sin[i] * cosV1 + wave1Cos[i] * sinV1) * amplitude1 +
          (wave2Sin[i] * cosV2 + wave2Cos[i] * sinV2) * amplitude2 +
          (wave3Sin[i] * cosV3 + wave3Cos[i] * sinV3) * 6;
        y += (x / width - 0.5) * shear;

        const z = (depthSin[i] * cosVz + depthCos[i] * sinVz) * 0.25;
        const perspective = 1 / (1 + z * 0.55);
        let px = centerX + (x - centerX) * perspective + parallaxX;
        let py = driftY + (y - driftY) * perspective + parallaxY;

        const aDx = px - center.x;
        const aDy = py - center.y;
        const aDistanceSq = aDx * aDx + aDy * aDy;
        if (aDistanceSq < apertureInfluenceSq) {
          const aDistance = Math.sqrt(aDistanceSq) || 1;
          const falloff = 1 - aDistance / apertureInfluence;
          const push = falloff * falloff * aperturePush;
          px += (aDx / aDistance) * push;
          py += (aDy / aDistance) * push;
        }

        if (pointerPush > 0.01) {
          const pDx = px - pointer.x;
          const pDy = py - pointer.y;
          const pDistanceSq = pDx * pDx + pDy * pDy;
          if (pDistanceSq < pointerRadiusSq) {
            const pDistance = Math.sqrt(pDistanceSq) || 1;
            const falloff = 1 - pDistance / pointerRadius;
            const push = falloff * falloff * pointerPush;
            px += (pDx / pDistance) * push;
            py += (pDy / pDistance) * push;
          }
        }

        if (i === strand.from) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = strand.color;
      ctx.lineWidth = strand.width;
      ctx.stroke();
    }
  }

  function drawAperture(composition, time) {
    const center = apertureCenter(composition, time);
    const ring = apertureRing(composition, center, 1, time);
    const count = 192;

    ctx.beginPath();
    for (let i = 0; i <= count; i += 1) {
      const x = ring[i * 2];
      const y = ring[i * 2 + 1];
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = INK;
    ctx.fill();

    // A dark green echo just inside the void gives the cut a little depth.
    ctx.beginPath();
    for (let i = 0; i <= count; i += 1) {
      const point = aperturePoint(composition, center.y, center.x, (i / count) * TAU, 0.925, time);
      if (i === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    }
    ctx.closePath();
    ctx.strokeStyle = rgba(GREEN, 0.62);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Partial sage rim.
    const sageStart = Math.floor((0.18 + Math.sin(time * 0.035) * 0.06) * count);
    const sageLength = Math.floor(count * 0.63);
    ctx.beginPath();
    for (let k = 0; k <= sageLength; k += 1) {
      const index = (sageStart + k) % count;
      const x = ring[index * 2];
      const y = ring[index * 2 + 1];
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rgba(SAGE, 0.52);
    ctx.lineWidth = 1.05;
    ctx.stroke();

    // A second, offset ivory arc.
    const ivoryStart = Math.floor((0.6 + Math.sin(time * 0.028 + 1) * 0.05) * count);
    const ivoryLength = Math.floor(count * 0.22);
    ctx.beginPath();
    for (let k = 0; k <= ivoryLength; k += 1) {
      const index = (ivoryStart + k) % count;
      const localX = ring[index * 2] - center.x;
      const localY = ring[index * 2 + 1] - center.y;
      const x = center.x + localX * 1.055;
      const y = center.y + localY * 1.055;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rgba(IVORY, 0.18);
    ctx.lineWidth = 0.65;
    ctx.stroke();

    // Sparse measurement ticks along the rim.
    for (let i = 0; i < composition.aperture.ticks.length; i += 1) {
      const angle = composition.aperture.ticks[i] + time * 0.008;
      const inner = aperturePoint(composition, center.y, center.x, angle, 1.055, time);
      const outer = aperturePoint(composition, center.y, center.x, angle, 1.095, time);
      ctx.beginPath();
      ctx.moveTo(inner.x, inner.y);
      ctx.lineTo(outer.x, outer.y);
      ctx.strokeStyle = rgba(SAGE, i === 1 ? 0.36 : 0.18);
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }

    // One quiet orbit arc, deliberately incomplete.
    const orbitStart = 2.2 + Math.sin(time * 0.02) * 0.4;
    ctx.beginPath();
    for (let k = 0; k <= 46; k += 1) {
      const angle = orbitStart + (k / 46) * 1.55;
      const point = aperturePoint(composition, center.y, center.x, angle, 1.48, time);
      if (k === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    }
    ctx.strokeStyle = rgba(IVORY, 0.1);
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }

  function drawFrame(time) {
    const composition = state.composition;
    if (!composition) return;

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, composition.width, composition.height);

    // Painter's order: distant, main, near.
    drawSheet(composition, composition.sheets[0], time);
    drawSheet(composition, composition.sheets[1], time);
    drawSheet(composition, composition.sheets[2], time);
    drawAperture(composition, time);
  }

  function reducedMotion() {
    return motionQuery.matches || saveData;
  }

  function start() {
    if (state.running || reducedMotion() || !state.visible || document.hidden) return;
    state.running = true;
    state.lastTime = performance.now();
    state.raf = requestAnimationFrame(tick);
  }

  function stop() {
    state.running = false;
    cancelAnimationFrame(state.raf);
  }

  function tick(now) {
    if (!state.running) return;
    const delta = Math.min(64, now - state.lastTime || 16.67);
    state.lastTime = now;
    state.time += delta / 1000;

    const pointer = state.pointer;
    const ease = 1 - Math.pow(0.006, delta / 1000);
    pointer.x += (pointer.targetX - pointer.x) * ease;
    pointer.y += (pointer.targetY - pointer.y) * ease;
    pointer.nx += (pointer.targetX / Math.max(1, state.width) - pointer.nx) * ease;
    pointer.ny += (pointer.targetY / Math.max(1, state.height) - pointer.ny) * ease;
    pointer.strength += (pointer.targetStrength - pointer.strength) * ease;

    drawFrame(state.time);
    state.raf = requestAnimationFrame(tick);
  }

  function movePointer(event) {
    if (reducedMotion()) return;
    const rect = canvas.getBoundingClientRect();
    state.pointer.targetX = Math.min(rect.width, Math.max(0, event.clientX - rect.left));
    state.pointer.targetY = Math.min(rect.height, Math.max(0, event.clientY - rect.top));
    state.pointer.targetStrength = 1;
    start();
  }

  function leavePointer() {
    state.pointer.targetX = state.width / 2;
    state.pointer.targetY = state.height / 2;
    state.pointer.targetStrength = 0;
  }

  section.addEventListener('pointermove', movePointer, { passive: true });
  section.addEventListener('pointerleave', leavePointer, { passive: true });
  section.addEventListener('pointercancel', leavePointer, { passive: true });

  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(resize);
    observer.observe(section);
  }
  window.addEventListener('resize', resize, { passive: true });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0];
      state.visible = entry.isIntersecting;
      if (state.visible) start();
      else stop();
    }, { threshold: 0.01 });
    observer.observe(section);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  const onMotionChange = () => {
    stop();
    drawFrame(state.time);
    start();
  };
  if (typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', onMotionChange);
  } else {
    motionQuery.addListener?.(onMotionChange);
  }

  resize();
  if (reducedMotion()) {
    drawFrame(0);
  } else {
    start();
  }
})();

/* ------------------------------------------------------------------
   Hero lines - a quiet hairline field behind the Cadencea wordmark.
   Long, thin currents drift across the paper; they thin out under the
   headline so the type keeps its air. Same rules as the study above:
   capped DPR, pause offscreen, static for reduced motion or Save-Data.
   ------------------------------------------------------------------ */
(() => {
  const hero = document.querySelector('[data-hero-art]');
  const canvas = document.getElementById('hero-canvas');
  if (!hero || !canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const INK = [23, 23, 20];
  const SAGE = [169, 198, 162];
  const GREEN = [33, 87, 38];
  const TAU = Math.PI * 2;

  const rgba = (rgb, alpha) => `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);

  const state = {
    width: 0,
    height: 0,
    dpr: 1,
    time: 0,
    lines: [],
    arcs: [],
    running: false,
    visible: true,
    raf: 0,
    lastTime: 0,
    pointer: {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      nx: 0.5,
      ny: 0.5,
      strength: 0,
      targetStrength: 0
    }
  };

  function makeLines(width, height) {
    const lines = [];
    const count = width < 640 ? 13 : width < 1000 ? 17 : 21;
    const narrow = width < 760;
    const scale = narrow ? 0.72 : 1;
    for (let j = 0; j < count; j += 1) {
      const v = (j + 0.5) / count;
      // Warp the spacing so the field breathes instead of ruling the page.
      const band = Math.min(0.97, Math.max(0.03, v + Math.sin(v * TAU * 1.3 + 0.6) * 0.045));
      const edge = Math.sin(band * Math.PI);
      const strong = j % 7 === 3;
      const sage = j === Math.floor(count * 0.34);
      const color = sage ? SAGE : INK;
      const alpha = (sage ? 0.42 : strong ? 0.085 : 0.026 + 0.04 * edge) * scale;
      const line = {
        baseY: height * (0.04 + band * 0.92),
        amp1: 5 + 29 * Math.pow(edge, 1.35),
        amp2: 3 + 9 * (1 - band),
        freq1: 1.05 + band * 0.85,
        freq2: 2.3 + band * 1.5,
        phase1: band * TAU * 0.9 + 0.7,
        phase2: band * TAU * 1.7 + 2.3,
        speed1: 0.05 + band * 0.025,
        speed2: 0.032 + band * 0.018,
        drift: 0.03 + band * 0.022,
        driftPhase: band * TAU * 1.9 + 0.4,
        alpha,
        color,
        width: strong ? 1.3 : 0.9,
        gradient: null
      };
      lines.push(line);
    }

    // Fade each line out under the copy column so type stays clean.
    for (const line of lines) {
      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      const a = line.alpha;
      gradient.addColorStop(0, rgba(line.color, a * 0.55));
      gradient.addColorStop(0.26, rgba(line.color, a));
      gradient.addColorStop(0.46, rgba(line.color, a * 0.9));
      gradient.addColorStop(0.62, rgba(line.color, a * 0.4));
      gradient.addColorStop(0.78, rgba(line.color, a * 0.1));
      gradient.addColorStop(0.9, rgba(line.color, 0));
      line.gradient = gradient;
    }
    return lines;
  }

  function makeArcs(width, height) {
    const scale = Math.min(width, height);
    return [
      {
        cx: width * 0.26,
        cy: height * 0.56,
        radius: scale * 0.36,
        start: 2.4,
        length: 1.5,
        drift: 0.012,
        color: SAGE,
        alpha: 0.5,
        width: 1.25
      },
      {
        cx: width * 0.26,
        cy: height * 0.56,
        radius: scale * 0.47,
        start: 4.5,
        length: 0.9,
        drift: -0.008,
        color: GREEN,
        alpha: 0.16,
        width: 0.95
      },
      {
        cx: width * 0.26,
        cy: height * 0.56,
        radius: scale * 0.27,
        start: 0.4,
        length: 0.7,
        drift: 0.016,
        color: INK,
        alpha: 0.07,
        width: 0.8
      }
    ];
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (width === state.width && height === state.height && dpr === state.dpr) return;

    state.width = width;
    state.height = height;
    state.dpr = dpr;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    state.lines = makeLines(width, height);
    state.arcs = makeArcs(width, height);

    state.pointer.x = state.pointer.targetX = width * 0.32;
    state.pointer.y = state.pointer.targetY = height * 0.5;
    state.pointer.nx = 0.5;
    state.pointer.ny = 0.5;
    state.pointer.strength = 0;
    state.pointer.targetStrength = 0;

    drawFrame(state.time);
  }

  function drawFrame(time) {
    const { width, height, lines, arcs, pointer } = state;
    if (!width || !height) return;

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const steps = width > 1100 ? 140 : width > 700 ? 116 : 88;
    const margin = width * 0.015;
    const pointerRadius = Math.max(120, Math.min(width, height) * 0.28);
    const pointerRadiusSq = pointerRadius * pointerRadius;
    const pointerPush = pointer.strength * 10;
    const parallaxX = (pointer.nx - 0.5) * 6;
    const parallaxY = (pointer.ny - 0.5) * 4;

    for (const line of lines) {
      ctx.beginPath();
      for (let i = 0; i <= steps; i += 1) {
        const x = -margin + (i / steps) * (width + margin * 2);
        let y = line.baseY +
          Math.sin(time * line.drift + line.driftPhase) * 5 +
          Math.sin(x * 0.004 * line.freq1 + line.phase1 + time * line.speed1) * line.amp1 +
          Math.sin(x * 0.008 * line.freq2 - time * line.speed2 + line.phase2) * line.amp2 +
          Math.sin(x * 0.0016 + line.phase1 * 0.5 - time * 0.02) * 12;
        y += parallaxY;

        if (pointerPush > 0.01) {
          const px = x + parallaxX;
          const dx = px - pointer.x;
          const dy = y - pointer.y;
          const distanceSq = dx * dx + dy * dy;
          if (distanceSq < pointerRadiusSq) {
            const distance = Math.sqrt(distanceSq) || 1;
            const falloff = 1 - distance / pointerRadius;
            y += (dy / distance) * falloff * falloff * pointerPush;
          }
        }

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = line.gradient;
      ctx.lineWidth = line.width;
      ctx.stroke();
    }

    for (const arc of arcs) {
      const start = arc.start + Math.sin(time * arc.drift) * 0.22;
      const radius = arc.radius * (1 + Math.sin(time * 0.05 + arc.start) * 0.008);
      ctx.beginPath();
      for (let k = 0; k <= 72; k += 1) {
        const angle = start + (k / 72) * arc.length;
        const x = arc.cx + Math.cos(angle) * radius + parallaxX;
        const y = arc.cy + Math.sin(angle) * radius * 0.92 + parallaxY;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rgba(arc.color, arc.alpha);
      ctx.lineWidth = arc.width;
      ctx.stroke();
    }
  }

  function reducedMotion() {
    return motionQuery.matches || saveData;
  }

  function start() {
    if (state.running || reducedMotion() || !state.visible || document.hidden) return;
    state.running = true;
    state.lastTime = performance.now();
    state.raf = requestAnimationFrame(tick);
  }

  function stop() {
    state.running = false;
    cancelAnimationFrame(state.raf);
  }

  function tick(now) {
    if (!state.running) return;
    const delta = Math.min(64, now - state.lastTime || 16.67);
    state.lastTime = now;
    state.time += delta / 1000;

    const pointer = state.pointer;
    const ease = 1 - Math.pow(0.006, delta / 1000);
    pointer.x += (pointer.targetX - pointer.x) * ease;
    pointer.y += (pointer.targetY - pointer.y) * ease;
    pointer.nx += (pointer.targetX / Math.max(1, state.width) - pointer.nx) * ease;
    pointer.ny += (pointer.targetY / Math.max(1, state.height) - pointer.ny) * ease;
    pointer.strength += (pointer.targetStrength - pointer.strength) * ease;

    drawFrame(state.time);
    state.raf = requestAnimationFrame(tick);
  }

  function movePointer(event) {
    if (reducedMotion()) return;
    const rect = canvas.getBoundingClientRect();
    state.pointer.targetX = Math.min(rect.width, Math.max(0, event.clientX - rect.left));
    state.pointer.targetY = Math.min(rect.height, Math.max(0, event.clientY - rect.top));
    state.pointer.targetStrength = 1;
    start();
  }

  function leavePointer() {
    state.pointer.targetX = state.width * 0.32;
    state.pointer.targetY = state.height * 0.5;
    state.pointer.targetStrength = 0;
  }

  hero.addEventListener('pointermove', movePointer, { passive: true });
  hero.addEventListener('pointerleave', leavePointer, { passive: true });
  hero.addEventListener('pointercancel', leavePointer, { passive: true });

  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(resize);
    observer.observe(hero);
  }
  window.addEventListener('resize', resize, { passive: true });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0];
      state.visible = entry.isIntersecting;
      if (state.visible) start();
      else stop();
    }, { threshold: 0.01 });
    observer.observe(hero);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  const onMotionChange = () => {
    stop();
    drawFrame(state.time);
    start();
  };
  if (typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', onMotionChange);
  } else {
    motionQuery.addListener?.(onMotionChange);
  }

  resize();
  if (reducedMotion()) {
    drawFrame(0);
  } else {
    start();
  }
})();
