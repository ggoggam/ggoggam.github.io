/*
 * The sky over Seoul and the city seen from 노들섬, for the home page's drawing.
 *
 * Solar and lunar positions are low-precision series (good to about a degree), which is
 * plenty for a drawing: sunrise, sunset, the moon's phase and the 절기 land on the published
 * values. Landmark bearings and heights are measured from 노들섬; the low city between them
 * is seeded once, so Seoul looks the same on every visit and only the sky moves.
 */

const RAD = Math.PI / 180;
/** 노들섬, in the middle of the 한강. */
const LAT = 37.5175;
const LON = 126.9585;
const KST = 9 * 3600e3;

const TERMS = [
  "춘분",
  "청명",
  "곡우",
  "입하",
  "소만",
  "망종",
  "하지",
  "소서",
  "대서",
  "입추",
  "처서",
  "백로",
  "추분",
  "한로",
  "상강",
  "입동",
  "소설",
  "대설",
  "동지",
  "소한",
  "대한",
  "입춘",
  "우수",
  "경칩",
];

export type Bearing = { alt: number; az: number };

function days(t: number) {
  return t / 86400000 + 2440587.5 - 2451545;
}

function norm(deg: number) {
  return ((deg % 360) + 360) % 360;
}

/** An angle folded into [-180, 180). */
export function wrap(deg: number) {
  return norm(deg + 180) - 180;
}

function sunEq(d: number) {
  const g = (357.529 + 0.98560028 * d) * RAD;
  const L = norm(280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
  const e = (23.439 - 3.6e-7 * d) * RAD;
  const l = L * RAD;
  return {
    L,
    ra: Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)),
    dec: Math.asin(Math.sin(e) * Math.sin(l)),
  };
}

function moonEq(d: number) {
  const L = (218.316 + 13.176396 * d) * RAD;
  const M = (134.963 + 13.064993 * d) * RAD;
  const F = (93.272 + 13.22935 * d) * RAD;
  const l = L + 6.289 * RAD * Math.sin(M);
  const b = 5.128 * RAD * Math.sin(F);
  const e = 23.4397 * RAD;
  return {
    lon: norm(l / RAD),
    ra: Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)),
    dec: Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)),
  };
}

/** Altitude above the horizon and azimuth from north through east, both in degrees. */
function altAz(ra: number, dec: number, t: number): Bearing {
  const H = (280.16 + 360.9856235 * days(t) + LON) * RAD - ra;
  const f = LAT * RAD;
  const alt = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(f) - Math.sin(f) * Math.cos(H));
  return { alt: alt / RAD, az: norm(az / RAD) };
}

export type Sky = {
  sun: Bearing;
  moon: Bearing;
  /** The 절기 the sun is in. */
  term: string;
  /** The lit fraction of the moon's disc. */
  lit: number;
  waxing: boolean;
  /** Days since the new moon. */
  age: number;
};

export function sky(t: number): Sky {
  const d = days(t);
  const s = sunEq(d);
  const m = moonEq(d);
  const elongation = norm(m.lon - s.L);
  return {
    sun: altAz(s.ra, s.dec, t),
    moon: altAz(m.ra, m.dec, t),
    term: TERMS[Math.floor(s.L / 15)],
    lit: (1 - Math.cos(elongation * RAD)) / 2,
    waxing: elongation < 180,
    age: (elongation / 360) * 29.53,
  };
}

function hhmm(t: number) {
  const k = new Date(t + KST);
  return `${String(k.getUTCHours()).padStart(2, "0")}:${String(k.getUTCMinutes()).padStart(2, "0")}`;
}

/** Minutes since midnight in Seoul. */
export function seoulMinutes(t: number) {
  return Math.floor((t + KST) / 60000) % 1440;
}

export type View = {
  sky: Sky;
  /** Which body the drawing faces, risen or about to. */
  follow: "sun" | "moon";
  /** Where that body stands, or where it will rise. */
  az: number;
  /** One line for under the drawing: the time, the 절기, and what is in the sky. */
  note: string;
};

/** A body counts as up once its centre is half a degree under the horizon. */
const UP = -0.5;

/**
 * The next of the sun and moon to rise after `t`, when both are down. The ten-minute steps
 * only bracket the rise; it is then bisected to well under a second, because an answer that
 * depended on where the steps fell would shake the view as `t` is scrubbed.
 */
function nextRise(t: number) {
  const up = (q: Sky) => q.sun.alt > UP || q.moon.alt > UP;
  for (let k = 1; k <= 180; k++) {
    let hi = t + k * 600e3;
    if (!up(sky(hi))) continue;
    let lo = hi - 600e3;
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2;
      if (up(sky(mid))) hi = mid;
      else lo = mid;
    }
    const q = sky(hi);
    const follow = q.sun.alt > UP ? ("sun" as const) : ("moon" as const);
    return { follow, az: q[follow].az, at: hi };
  }
  return null;
}

/**
 * Where to look at time `t`: toward the sun while it is up, else the moon, else where the
 * next of them will rise. `az` runs on smoothly until `follow` changes.
 */
export function view(t: number): View {
  const s = sky(t);
  let follow: View["follow"] = "sun";
  let az = 180;
  let note = "";
  if (s.sun.alt > UP) {
    az = s.sun.az;
    note = `해 고도 ${Math.max(0, Math.round(s.sun.alt))}°`;
  } else if (s.moon.alt > UP) {
    follow = "moon";
    az = s.moon.az;
    note = `달 · 월령 ${Math.round(s.age)}일`;
  } else {
    const rise = nextRise(t);
    if (rise) {
      ({ follow, az } = rise);
      note = `${follow === "sun" ? "해" : "달"} ${hhmm(rise.at)} 뜸`;
    }
  }
  const k = new Date(t + KST);
  const stamp = `${k.getUTCMonth() + 1}월 ${k.getUTCDate()}일 ${hhmm(t)}`;
  return { sky: s, follow, az, note: [stamp, s.term, note].filter(Boolean).join(" · ") };
}

// ---- Seoul from 노들섬

type Place = { az: number; d: number; e: number };

function place(lat: number, lon: number, height: number): Place {
  const dx = (lon - LON) * Math.cos(LAT * RAD) * 111.32;
  const dy = (lat - LAT) * 110.57;
  const d = Math.hypot(dx, dy);
  return { az: norm(Math.atan2(dx, dy) / RAD), d, e: Math.atan((height - 20) / (d * 1000)) / RAD };
}

export type Peak = Place & { w: number; i: number };

// [lat, lon, height m, radius km]: 북한산, 도봉산, 수락산, 불암산, 용마산, 북악산, 인왕산, 안산, 남산,
// 관악산, 삼성산, 우면산, 청계산, 대모산, 남한산성, 계양산.
export const PEAKS: Peak[] = (
  [
    [37.6588, 126.9779, 836, 3.5],
    [37.6987, 127.0154, 740, 2.5],
    [37.6966, 127.0822, 638, 2],
    [37.66, 127.079, 508, 1.5],
    [37.574, 127.088, 348, 1.5],
    [37.5928, 126.9727, 342, 1],
    [37.5853, 126.9578, 338, 0.9],
    [37.5747, 126.944, 296, 0.8],
    [37.5508, 126.9905, 262, 1],
    [37.4446, 126.9637, 632, 2.5],
    [37.438, 126.93, 481, 1.2],
    [37.4705, 127.0128, 293, 1.3],
    [37.4253, 127.049, 618, 2.2],
    [37.4772, 127.0806, 293, 1.6],
    [37.478, 127.182, 522, 2.5],
    [37.543, 126.713, 395, 1.5],
  ] as const
).map(([lat, lon, h, r], i) => {
  const p = place(lat, lon, h);
  return { ...p, w: Math.atan(r / p.d) / RAD, i };
});

export type TowerKind = "ntower" | "lotte" | "63" | "slab" | "dome";
export type Tower = Place & { kind: TowerKind; wd: number };

// N서울타워, 롯데월드타워, 63빌딩, 파크원 (two towers), IFC, 국회의사당, 트레이드타워.
export const TOWERS: Tower[] = (
  [
    ["ntower", 37.5512, 126.9882, 480, 30],
    ["lotte", 37.5126, 127.1025, 555, 87],
    ["63", 37.5197, 126.9403, 249, 60],
    ["slab", 37.5267, 126.9284, 333, 45],
    ["slab", 37.5259, 126.9296, 256, 40],
    ["slab", 37.5252, 126.9255, 284, 45],
    ["dome", 37.5319, 126.9143, 70, 120],
    ["slab", 37.5126, 127.0588, 228, 50],
  ] as const
).map(([kind, lat, lon, h, w]) => {
  const p = place(lat, lon, h);
  return { kind, ...p, wd: Math.atan(w / (p.d * 1000)) / RAD };
});

export function rng(seed: number) {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How tall the low city stands in each direction: 여의도, 강남, 도심 and 용산, 동작. */
function cityBase(az: number) {
  const bump = (c: number, w: number, a: number) => a * Math.exp(-((wrap(az - c) / w) ** 2));
  return 0.45 + bump(288, 22, 0.9) + bump(100, 35, 0.45) + bump(20, 30, 0.4) + bump(185, 25, 0.2);
}

export type Block = { a: number; w: number; e: number };

export const BLOCKS: Block[] = (() => {
  const r = rng(20261205);
  const out: Block[] = [];
  for (let a = 0; a < 360; ) {
    if (r() < 0.45) {
      // 아파트 단지: a row of matching slabs with gaps between them
      const n = 3 + Math.floor(r() * 6);
      const e = cityBase(a) * (0.9 + 0.6 * r());
      const w = 0.35 + r() * 0.35;
      const gap = 0.12 + r() * 0.15;
      for (let i = 0; i < n; i++) {
        out.push({ a, w, e });
        a += w;
        out.push({ a, w: gap, e: e * 0.25 });
        a += gap;
      }
    } else {
      const w = 0.3 + r() * 1.1;
      let e = cityBase(a + w / 2) * (0.25 + 0.6 * r());
      if (r() < 0.06) e *= 2;
      out.push({ a, w, e });
      a += w;
    }
  }
  return out;
})();

/** Fractal value noise around the horizon, seamless at north. */
const ROUGH = (() => {
  const r = rng(1592);
  const octaves = [2.2, 0.9, 0.4].map((period, k) => ({
    n: Math.round(360 / period),
    amp: 0.5 ** k,
    table: Float32Array.from({ length: Math.round(360 / period) }, r),
  }));
  const total = octaves.reduce((s, o) => s + o.amp, 0);
  return (az: number) => {
    let s = 0;
    for (const o of octaves) {
      const x = (norm(az) / 360) * o.n;
      const i = Math.floor(x);
      const f = x - i;
      const u = f * f * (3 - 2 * f);
      s += o.amp * (o.table[i % o.n] * (1 - u) + o.table[(i + 1) % o.n] * u);
    }
    return s / total;
  };
})();

/** The elevation of the far ranges (over 12 km) or the near hills, toward azimuth `az`. */
export function ridge(az: number, far: boolean) {
  let e = 0;
  for (const p of PEAKS) {
    if (p.d > 12 !== far) continue;
    // a peaked massif rather than a smooth hump, broken up by rock
    const shape = 1 / (1 + (wrap(az - p.az) / p.w) ** 2) ** 1.4;
    const rough = 0.8 + 0.4 * ROUGH(az + p.i * 37);
    e = Math.max(e, p.e * shape * rough);
  }
  return e;
}
