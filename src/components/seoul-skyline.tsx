import { useCallback, useEffect, useRef } from "react";
import { useThemeChange } from "@/lib/theme";
import {
  BLOCKS,
  TOWERS,
  rng,
  ridge,
  seoulMinutes,
  sky,
  view,
  wrap,
  type Tower,
} from "@/lib/seoul-sky";

// The drawing is laid out on a fixed 560 × 448 plate and scaled to fit its box.
const W = 560;
const H = 448;
const HZ = 330;
const FLOOR = 412;
const X0 = 20;
const X1 = 540;
const CX = 280;
/** Degrees of the panorama across the plate. */
const FOV = 70;
const PPD = (X1 - X0) / FOV;
/** Degrees between samples of a ridge line. */
const STEP = 0.125;

/** Screen height of an elevation: small angles are lifted so the skyline reads, the sky eases. */
function lift(e: number) {
  return 250 * (1 - Math.exp(-e / 14));
}

/** Ripples on the river: rows closer together toward the horizon, dashes fixed once. */
const WATER = (() => {
  const r = rng(77);
  const rows: { y: number; dashes: [number, number][] }[] = [];
  for (let k = 1; ; k++) {
    const y = HZ + 4 + 2.4 * k ** 1.5;
    if (y > FLOOR) break;
    const dashes: [number, number][] = [];
    for (let x = X0 + r() * 30; x < X1; x += 30 + r() * 60 + (y - HZ) * 0.5) {
      dashes.push([x, Math.min(X1, x + 4 + r() * (6 + (y - HZ) * 0.12))]);
    }
    rows.push({ y, dashes });
  }
  return rows;
})();

type Stroke = string | CanvasGradient;
type Ink = { paper: string; hi: Stroke; edge: Stroke; mid: Stroke; lo: Stroke };

function token(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

function rgb(hex: string) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Four stroke weights between the site's paper and ink, so both themes follow. Each thins to
 * bare paper at the ends of the plate, so landmarks drift in rather than being sliced off.
 * The ink fades, not the canvas: paper at part opacity over the same paper rounds into stripes.
 */
function inks(ctx: CanvasRenderingContext2D): Ink {
  const paper = token("--paper", "#f5f5f2");
  const ink = token("--ink", "#292b29");
  const [p, i] = [rgb(paper), rgb(ink)];
  const mix = (t: number) => `rgb(${p.map((v, k) => Math.round(v + (i[k] - v) * t)).join(",")})`;
  const weight = (t: number) => {
    const stroke = ctx.createLinearGradient(X0, 0, X1, 0);
    stroke.addColorStop(0, mix(0));
    stroke.addColorStop(0.1, mix(t));
    stroke.addColorStop(0.9, mix(t));
    stroke.addColorStop(1, mix(0));
    return stroke;
  };
  return { paper, hi: weight(1), edge: weight(0.6), mid: weight(0.36), lo: weight(0.2) };
}

function sun(ctx: CanvasRenderingContext2D, x: number, y: number, ink: Ink, lw: number) {
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fillStyle = ink.paper;
  ctx.fill();
  ctx.strokeStyle = ink.hi;
  ctx.lineWidth = lw;
  ctx.stroke();
}

/** The moon in its real phase, the lit part engraved in fine lines. */
function moon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  lit: number,
  waxing: boolean,
  ink: Ink,
  lw: number
) {
  const r = 9;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = ink.paper;
  ctx.fill();
  ctx.strokeStyle = ink.lo;
  ctx.lineWidth = 0.7 * lw;
  ctx.stroke();
  const side = waxing ? 1 : -1;
  const k = 1 - 2 * lit;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 32; i++) {
    const p = -Math.PI / 2 + (Math.PI * i) / 32;
    ctx.lineTo(x + side * r * Math.cos(p), y + r * Math.sin(p));
  }
  for (let i = 32; i >= 0; i--) {
    const p = -Math.PI / 2 + (Math.PI * i) / 32;
    ctx.lineTo(x + side * r * k * Math.cos(p), y + r * Math.sin(p));
  }
  ctx.closePath();
  ctx.strokeStyle = ink.hi;
  ctx.lineWidth = 0.8 * lw;
  ctx.stroke();
  ctx.clip();
  ctx.beginPath();
  for (let yy = y - r; yy <= y + r; yy += 1.6) {
    ctx.moveTo(x - r, yy);
    ctx.lineTo(x + r, yy);
  }
  ctx.lineWidth = 0.6 * lw;
  ctx.stroke();
  ctx.restore();
}

function tower(
  ctx: CanvasRenderingContext2D,
  tw: Tower,
  x: number,
  w: number,
  ink: Ink,
  lw: number
) {
  const top = HZ - lift(tw.e);
  const h = HZ - top;
  const hw = w / 2;
  ctx.fillStyle = ink.paper;
  ctx.strokeStyle = ink.edge;
  ctx.lineWidth = 0.9 * lw;
  ctx.beginPath();
  if (tw.kind === "lotte") {
    const b = Math.max(2.2, hw);
    const u = b * 0.28;
    ctx.moveTo(x - b, HZ);
    ctx.quadraticCurveTo(x - b * 0.95, HZ - h * 0.6, x - u, top);
    ctx.lineTo(x + u, top);
    ctx.quadraticCurveTo(x + b * 0.95, HZ - h * 0.6, x + b, HZ);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // the split crown
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + h * 0.1);
    ctx.stroke();
  } else if (tw.kind === "ntower") {
    // on top of 남산: a shaft, the observation deck, then the mast
    const base = HZ - lift(ridge(tw.az, false));
    const len = base - top;
    const pod = base - len * 0.66;
    ctx.lineWidth = 0.8 * lw;
    ctx.moveTo(x - 1.1, base);
    ctx.lineTo(x - 1.1, pod);
    ctx.moveTo(x + 1.1, base);
    ctx.lineTo(x + 1.1, pod);
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(x - 3.5, pod - len * 0.1, 7, len * 0.1);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, pod - len * 0.1);
    ctx.lineTo(x, top);
    ctx.stroke();
  } else if (tw.kind === "63") {
    const b = Math.max(3, hw);
    const step = top + h * 0.04;
    ctx.moveTo(x - b, HZ);
    ctx.lineTo(x - b * 0.82, step);
    ctx.lineTo(x - b * 0.5, step);
    ctx.lineTo(x - b * 0.5, top);
    ctx.lineTo(x + b * 0.5, top);
    ctx.lineTo(x + b * 0.5, step);
    ctx.lineTo(x + b * 0.82, step);
    ctx.lineTo(x + b, HZ);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (tw.kind === "dome") {
    const bh = h * 0.5;
    ctx.lineWidth = 0.8 * lw;
    ctx.rect(x - hw, HZ - bh, w, bh);
    ctx.moveTo(x + hw * 0.55, HZ - bh);
    ctx.ellipse(x, HZ - bh, hw * 0.55, h - bh, 0, 0, Math.PI, true);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.lineWidth = 0.8 * lw;
    ctx.rect(x - hw, top, w, h);
    ctx.fill();
    ctx.stroke();
  }
}

type Scene = {
  t: number;
  /** The azimuth at the centre of the plate. */
  centre: number;
  /** A sky being left behind, fading out while the view turns away from it. */
  past: { t: number; alpha: number } | null;
};

/** Draws Seoul as `scene` has it. */
function paint(canvas: HTMLCanvasElement, { t, centre, past }: Scene) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const cssWidth = canvas.clientWidth || W;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const px = Math.round(cssWidth * dpr);
  if (canvas.width !== px) {
    canvas.width = px;
    canvas.height = Math.round((px * H) / W);
  }
  const scale = canvas.width / W;
  // Hairlines are set in CSS pixels, whatever size the plate is drawn at.
  const lw = W / cssWidth;
  const ink = inks(ctx);
  const at = (az: number) => CX + wrap(az - centre) * PPD;

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.beginPath();
  ctx.rect(X0, 0, X1 - X0, H);
  ctx.clip();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // The sun and moon go first, so the ridges and towers stand in front of them.
  const skies = [{ s: sky(t), alpha: past ? 1 - past.alpha : 1 }];
  if (past) skies.push({ s: sky(past.t), alpha: past.alpha });
  const bodies = skies
    .flatMap(({ s, alpha }) => [
      { isMoon: true, b: s.moon, s, alpha },
      { isMoon: false, b: s.sun, s, alpha },
    ])
    .filter(({ b }) => b.alt > -2)
    .map(({ b, ...rest }) => ({ ...rest, alt: b.alt, x: at(b.az), y: HZ - lift(b.alt) }));
  for (const b of bodies) {
    if (b.x < X0 - 12 || b.x > X1 + 12) continue;
    ctx.globalAlpha = b.alpha;
    if (b.isMoon) moon(ctx, b.x, b.y, b.s.lit, b.s.waxing, ink, lw);
    else sun(ctx, b.x, b.y, ink, lw);
  }
  ctx.globalAlpha = 1;

  // Far ranges faint, the near hills a step darker. The rock is sampled at fixed bearings,
  // not fixed pixels, so a turning view slides it along instead of making it shimmer. Both
  // ends and the foot lie outside the clip, so only the ridge line itself shows.
  const half = FOV / 2 + 1;
  for (const far of [true, false]) {
    ctx.beginPath();
    ctx.moveTo(CX - half * PPD, H);
    for (let k = Math.ceil((centre - half) / STEP); k * STEP <= centre + half; k++) {
      ctx.lineTo(CX + (k * STEP - centre) * PPD, HZ - lift(ridge(k * STEP, far)));
    }
    ctx.lineTo(CX + half * PPD, H);
    ctx.closePath();
    ctx.fillStyle = ink.paper;
    ctx.fill();
    ctx.strokeStyle = far ? ink.lo : ink.mid;
    ctx.lineWidth = 0.8 * lw;
    ctx.stroke();
  }

  // The low city, one stepped line.
  const span = FOV / 2 + 3;
  ctx.beginPath();
  ctx.moveTo(X0 - 30, HZ);
  BLOCKS.map((b) => ({ b, da: wrap(b.a - centre) }))
    .filter(({ b, da }) => da + b.w > -span && da < span)
    .sort((p, q) => p.da - q.da)
    .forEach(({ b, da }) => {
      const y = HZ - lift(b.e);
      ctx.lineTo(CX + da * PPD, y);
      ctx.lineTo(CX + (da + b.w) * PPD, y);
    });
  ctx.lineTo(X1 + 30, HZ);
  ctx.closePath();
  ctx.fillStyle = ink.paper;
  ctx.fill();
  ctx.strokeStyle = ink.mid;
  ctx.lineWidth = 0.75 * lw;
  ctx.stroke();

  for (const tw of TOWERS) {
    const x = at(tw.az);
    if (x < X0 - 30 || x > X1 + 30) continue;
    tower(ctx, tw, x, Math.max(2, tw.wd * PPD), ink, lw);
  }

  // The river, and light on it under whichever body is up.
  ctx.fillStyle = ink.paper;
  ctx.fillRect(X0, HZ, X1 - X0, H - HZ);
  ctx.beginPath();
  ctx.moveTo(X0, HZ);
  ctx.lineTo(X1, HZ);
  ctx.strokeStyle = ink.edge;
  ctx.lineWidth = 0.9 * lw;
  ctx.stroke();
  ctx.beginPath();
  for (const row of WATER) {
    for (const [a, b] of row.dashes) {
      ctx.moveTo(a, row.y);
      ctx.lineTo(b, row.y);
    }
  }
  ctx.strokeStyle = ink.lo;
  ctx.lineWidth = 0.7 * lw;
  ctx.stroke();
  for (const b of bodies) {
    // The light comes up with the body rather than switching on at the horizon.
    const glow = Math.max(0, Math.min(1, (b.alt + 0.5) / 2.5));
    if (!glow || b.x < X0 - 20 || b.x > X1 + 20) continue;
    ctx.globalAlpha = b.alpha * glow;
    const k = Math.max(0.35, 1 - b.alt / 70);
    ctx.beginPath();
    for (const row of WATER) {
      const half = Math.max(1.5, (9 + (row.y - HZ) * 0.06) * k);
      ctx.moveTo(b.x - half, row.y);
      ctx.lineTo(b.x + half, row.y);
    }
    ctx.strokeStyle = b.isMoon ? ink.mid : ink.edge;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
  ctx.restore();
}

// ---- The hand

const HOUR = 3600e3;
/** A day to the plate's width, for the mouse, a finger and a pen alike. */
const MS_PER_UNIT = (24 * HOUR) / (X1 - X0);
/** How far right of centre the followed body rests, and how far the hand can carry it. */
const LEAD_REST = 81;
const LEAD_MAX = 170;
/** Travel before a finger is taken to be scrubbing rather than scrolling, in CSS pixels. */
const SLOP = 8;

type Spring = { x: number; v: number };

/** Moves a critically damped spring on by `dt` seconds, keeping the velocity it has. */
function ease(s: Spring, target: number, response: number, dt: number) {
  const w = (2 * Math.PI) / response;
  const d = s.x - target;
  const b = s.v + w * d;
  const e = Math.exp(-w * dt);
  s.x = target + (d + b * dt) * e;
  s.v = (s.v - w * b * dt) * e;
}

/**
 * Runs the drawing. What is on screen comes from two eased numbers, the time shown and a
 * `turn` still left in the view, so every change starts from the picture as it stands:
 *
 * - The hand moves time from wherever it was when it arrived, so arriving changes nothing.
 * - When the view hands over from the sun to the moon, the difference goes into `turn`,
 *   which eases out. The city swings round to the other body instead of being replaced.
 *
 * Frames run only until both settle. With reduced motion nothing eases.
 */
function run(canvas: HTMLCanvasElement, hint: HTMLElement) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const time: Spring = { x: Date.now(), v: 0 };
  const turn: Spring = { x: 0, v: 0 };
  const fade: Spring = { x: 0, v: 0 };
  let past = time.x;
  let rest = time.x;
  let target = time.x;
  let response = 0.18;
  let turnResponse = 0.5;
  let away = false;
  let hand: { id: number; mouse: boolean; x: number; y: number; t: number; live: boolean } | null =
    null;
  let frame = 0;
  let last = 0;

  /** The view's bearing with no turn left. The followed body leads the way the hand goes. */
  function bearing(t: number, az = view(t).az) {
    const lead = Math.atanh(LEAD_REST / LEAD_MAX) + (t - rest) / MS_PER_UNIT / LEAD_MAX;
    return az - (LEAD_MAX * Math.tanh(lead)) / PPD;
  }

  function draw() {
    paint(canvas, {
      t: time.x,
      centre: bearing(time.x) + turn.x,
      past: fade.x > 0 ? { t: past, alpha: fade.x } : null,
    });
  }

  /** Puts a break of `degrees` in the view into the turn; a longer way round takes longer. */
  function swing(degrees: number) {
    turn.x = wrap(turn.x + degrees);
    turnResponse = 0.5 + 0.3 * (Math.abs(turn.x) / 180);
  }

  function tick(now: number) {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;
    last = now;
    const from = view(time.x);
    const before = bearing(time.x, from.az);
    ease(time, target, response, dt);
    if (still.matches || (Math.abs(time.x - target) < 1000 && Math.abs(time.v) < 20e3)) {
      Object.assign(time, { x: target, v: 0 });
    }
    const to = view(time.x);
    if (to.follow !== from.follow) swing(wrap(before - bearing(time.x, to.az)));
    ease(turn, 0, turnResponse, dt);
    if (still.matches || (Math.abs(turn.x) < 0.02 && Math.abs(turn.v) < 0.3)) {
      Object.assign(turn, { x: 0, v: 0 });
    }
    ease(fade, 0, 0.4, dt);
    if (still.matches || fade.x < 0.01) Object.assign(fade, { x: 0, v: 0 });
    draw();
    const settled = time.x === target && turn.x === 0 && fade.x === 0;
    frame = settled ? 0 : requestAnimationFrame(tick);
  }

  function aim(t: number, r: number) {
    target = t;
    response = r;
    if (frame) return;
    last = 0;
    frame = requestAnimationFrame(tick);
  }

  /** The line below and the slider's value name the time asked for, not the one easing in. */
  function say(t: number) {
    const { note } = view(t);
    if (away || canvas.matches(":focus-visible")) hint.textContent = note;
    hint.dataset.shown = String(away);
    canvas.setAttribute("aria-valuenow", String(seoulMinutes(t)));
    canvas.setAttribute("aria-valuetext", note);
  }

  function scrub(t: number, r: number) {
    away = true;
    aim(t, r);
    say(t);
  }

  /** Back to the present, the short way: through the hours between if they are few. */
  function home() {
    if (!away) return;
    away = false;
    const now = Date.now();
    const shown = bearing(time.x);
    const near = Math.abs(now - time.x) < 6 * HOUR && view(now).follow === view(time.x).follow;
    if (!near) {
      past = time.x;
      Object.assign(fade, { x: 1, v: 0 });
      Object.assign(time, { x: now, v: 0 });
    }
    rest = now;
    swing(wrap(shown - bearing(time.x)));
    aim(now, 0.35);
    say(now);
  }

  function onDown(e: PointerEvent) {
    const mouse = e.pointerType === "mouse";
    if (mouse) {
      // Held, the mouse keeps the drawing past its edges.
      if (e.button === 0) canvas.setPointerCapture(e.pointerId);
      return;
    }
    if (hand) return;
    hand = { id: e.pointerId, mouse, x: e.clientX, y: e.clientY, t: time.x, live: false };
    // A finger on a drawing still gliding from the last flick stops it.
    if (away) scrub(time.x, 0.18);
  }

  function onMove(e: PointerEvent) {
    const mouse = e.pointerType === "mouse";
    if (mouse && !hand) {
      hand = { id: e.pointerId, mouse, x: e.clientX, y: e.clientY, t: time.x, live: true };
    }
    if (!hand || hand.id !== e.pointerId) return;
    if (!hand.live) {
      const dx = e.clientX - hand.x;
      if (Math.abs(dx) < SLOP || Math.abs(dx) < Math.abs(e.clientY - hand.y)) return;
      Object.assign(hand, { live: true, x: hand.x + Math.sign(dx) * SLOP, t: time.x });
    }
    const units = ((e.clientX - hand.x) * W) / (canvas.clientWidth || W);
    scrub(hand.t + units * MS_PER_UNIT, 0.18);
  }

  function onUp(e: PointerEvent) {
    if (!hand || hand.mouse || hand.id !== e.pointerId) return;
    const { live } = hand;
    hand = null;
    // A lifted finger leaves the sky it found, a flick carries on a little; a tap goes home.
    if (!live) home();
    else if (!still.matches) {
      const glide = Math.max(-6 * HOUR, Math.min(6 * HOUR, time.v * 0.1));
      scrub(target + glide, Math.abs(glide) > HOUR / 4 ? 0.5 : 0.18);
    }
  }

  function onCancel(e: PointerEvent) {
    if (hand?.id === e.pointerId) hand = null;
  }

  function onLeave(e: PointerEvent) {
    if (e.pointerType !== "mouse") return;
    hand = null;
    home();
  }

  function onKey(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape") home();
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      const step = e.shiftKey ? HOUR : HOUR / 6;
      scrub(target + (e.key === "ArrowRight" ? step : -step), 0.3);
    } else return;
    // The mouse, if it is over the drawing, takes up from here.
    if (hand?.mouse) hand = null;
    e.preventDefault();
  }

  function onFocus() {
    say(target);
  }

  function onBlur() {
    if (!hand) home();
  }

  function onOutside(e: globalThis.PointerEvent) {
    if (!canvas.contains(e.target as Node)) home();
  }

  const gone = new AbortController();
  const { signal } = gone;
  canvas.addEventListener("pointerdown", onDown, { signal });
  canvas.addEventListener("pointermove", onMove, { signal });
  canvas.addEventListener("pointerup", onUp, { signal });
  canvas.addEventListener("pointercancel", onCancel, { signal });
  canvas.addEventListener("pointerleave", onLeave, { signal });
  canvas.addEventListener("keydown", onKey, { signal });
  canvas.addEventListener("focus", onFocus, { signal });
  canvas.addEventListener("blur", onBlur, { signal });
  document.addEventListener("pointerdown", onOutside, { signal });

  const sized = new ResizeObserver(draw);
  sized.observe(canvas);
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && !hand) home();
  });
  seen.observe(canvas);
  // A window dragged to another display changes density without changing size.
  (function watchDensity() {
    window
      .matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
      .addEventListener("change", () => (draw(), watchDensity()), { once: true, signal });
  })();

  draw();
  say(time.x);

  return {
    draw,
    stop() {
      gone.abort();
      sized.disconnect();
      seen.disconnect();
      cancelAnimationFrame(frame);
    },
  };
}

/**
 * The home page's drawing: Seoul from 노들섬 on the 한강, facing the sun by day and the moon
 * by night, each where it really is at load time. Moving across the drawing, or dragging on
 * touch, scrubs the hours either side of now; the line under it says when, the 절기, and what
 * is in the sky. It moves only in answer to the reader, and settles when they stop.
 */
export function SeoulSkyline() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const skyline = useRef<ReturnType<typeof run> | null>(null);

  useThemeChange(useCallback(() => skyline.current?.draw(), []));

  useEffect(() => {
    if (!canvasRef.current || !hintRef.current) return;
    const running = run(canvasRef.current, hintRef.current);
    skyline.current = running;
    return () => {
      running.stop();
      skyline.current = null;
    };
  }, []);

  return (
    <section className="home-gallery" aria-label="Drawing">
      <div className="art-gallery-piece" lang="ko">
        {/* The value is filled in once it is drawn: the prerendered page cannot know the hour. */}
        <canvas
          ref={canvasRef}
          className="seoul-skyline"
          role="slider"
          tabIndex={0}
          aria-label="노들섬에서 본 서울, 시각"
          aria-valuemin={0}
          aria-valuemax={1439}
          aria-valuenow={0}
        />
        <p ref={hintRef} className="art-hint" aria-hidden="true" />
      </div>
    </section>
  );
}
