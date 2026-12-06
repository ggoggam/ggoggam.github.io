import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { useThemeChange } from "@/lib/theme";
import { BLOCKS, TOWERS, rng, ridge, seoulMidnight, view, wrap, type Tower } from "@/lib/seoul-sky";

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

type Ink = { paper: string; hi: string; edge: string; mid: string; lo: string };

function token(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

function rgb(hex: string) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Four stroke weights between the site's paper and ink, so both themes follow. */
function inks(): Ink {
  const paper = token("--paper", "#f5f5f2");
  const ink = token("--ink", "#292b29");
  const [p, i] = [rgb(paper), rgb(ink)];
  const mix = (t: number) => `rgb(${p.map((v, k) => Math.round(v + (i[k] - v) * t)).join(",")})`;
  return { paper, hi: ink, edge: mix(0.6), mid: mix(0.36), lo: mix(0.2) };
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

/** Draws Seoul at time `t` and returns the view it drew. */
function paint(canvas: HTMLCanvasElement, t: number) {
  const ctx = canvas.getContext("2d");
  const v = view(t, FOV);
  if (!ctx) return v;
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
  const ink = inks();
  const { sky: s, centre } = v;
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
  const bodies = [
    { isMoon: true, b: s.moon },
    { isMoon: false, b: s.sun },
  ]
    .filter(({ b }) => b.alt > -1)
    .map(({ isMoon, b }) => ({ isMoon, alt: b.alt, x: at(b.az), y: HZ - lift(b.alt) }));
  for (const b of bodies) {
    if (b.x < X0 - 12 || b.x > X1 + 12) continue;
    if (b.isMoon) moon(ctx, b.x, b.y, s.lit, s.waxing, ink, lw);
    else sun(ctx, b.x, b.y, ink, lw);
  }

  // Far ranges faint, the near hills a step darker.
  for (const far of [true, false]) {
    ctx.beginPath();
    ctx.moveTo(X0, HZ);
    for (let x = X0; x <= X1; x += 1) ctx.lineTo(x, HZ - lift(ridge(centre + (x - CX) / PPD, far)));
    ctx.lineTo(X1, HZ);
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
  ctx.moveTo(X0, HZ);
  BLOCKS.map((b) => ({ b, da: wrap(b.a - centre) }))
    .filter(({ b, da }) => da + b.w > -span && da < span)
    .sort((p, q) => p.da - q.da)
    .forEach(({ b, da }) => {
      const y = HZ - lift(b.e);
      ctx.lineTo(CX + da * PPD, y);
      ctx.lineTo(CX + (da + b.w) * PPD, y);
    });
  ctx.lineTo(X1, HZ);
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
    if (b.alt < 0 || b.x < X0 || b.x > X1) continue;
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
  return v;
}

/**
 * The home page's drawing: Seoul from 노들섬 on the 한강, facing the sun by day and the moon
 * by night, each where it really is at load time. Moving the pointer across the drawing scrubs
 * through today in Seoul; the line under it says when, the 절기, and what is in the sky.
 * Nothing moves on its own.
 */
export function SeoulSkyline() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrub = useRef<number | null>(null);
  const frame = useRef(0);
  const [hint, setHint] = useState("");

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    return paint(canvas, scrub.current ?? Date.now());
  }, []);

  useThemeChange(draw);

  useEffect(() => {
    const canvas = canvasRef.current;
    const v = draw();
    if (!canvas) return;
    // The prerendered page cannot know the hour; the label catches up once it is drawn.
    if (v) canvas.setAttribute("aria-label", `노들섬에서 본 서울, ${v.note}`);
    const observer = new ResizeObserver(() => draw());
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [draw]);

  function onPointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) * W) / box.width;
    const f = Math.max(0, Math.min(1, (x - X0) / (X1 - X0)));
    scrub.current = seoulMidnight(Date.now()) + f * 86400e3;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const v = draw();
      if (v) setHint(v.note);
    });
  }

  function onPointerLeave() {
    scrub.current = null;
    cancelAnimationFrame(frame.current);
    draw();
    setHint("");
  }

  return (
    <section className="home-gallery" aria-label="Drawing">
      <div className="art-gallery-piece">
        <canvas
          ref={canvasRef}
          className="seoul-skyline"
          role="img"
          aria-label="노들섬에서 본 서울"
          onPointerMove={onPointerMove}
          onPointerDown={onPointerMove}
          onPointerLeave={onPointerLeave}
          onPointerCancel={onPointerLeave}
        />
        <p className="art-hint" aria-hidden="true">
          {hint}
        </p>
      </div>
    </section>
  );
}
