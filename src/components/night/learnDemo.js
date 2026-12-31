/**
 * The worked example behind each guide's control: made-up names, but the platform's own formulas
 * (core/scoring.py, and the figures in learnDetail.ts). Each takes the control from 0 to 1.
 */
const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2831853 * r());
const N = 500;
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
export const corr = (a, b) => {
  const ma = mean(a),
    mb = mean(b);
  let ab = 0,
    aa = 0,
    bb = 0;
  a.forEach((v, i) => {
    const x = v - ma,
      y = b[i] - mb;
    ab += x * y;
    aa += x * x;
    bb += y * y;
  });
  return ab / Math.sqrt(aa * bb);
};

/** 500 names: a feature `x`, and `r`, the part of a ranking that feature does not explain. */
export const NAMES = (() => {
  const r = rng(77),
    x = Array.from({ length: N }, (_, i) => (((i + 0.5) / N) * 2 - 1) * 1.9),
    e = x.map(() => gauss(r) * 0.22);
  const xx = x.reduce((a, v) => a + v * v, 0),
    slip = x.reduce((a, v, i) => a + v * e[i], 0) / xx;
  return { x, r: e.map((v, i) => Math.max(-0.52, Math.min(0.52, v - slip * x[i]))) };
})();
export const SLOPE = 0.175;

const ranking = (p) => NAMES.x.map((x, i) => (1 - p) * SLOPE * x + NAMES.r[i]);
const FIRST = ranking(0);
export function exposure(p) {
  const now = ranking(p);
  return { shared: Math.max(0, corr(now, NAMES.x)), kept: corr(now, FIRST) };
}

/** Luck in the average of `rounds` separate rounds of about 500 names, against a real score of 0.02. */
export function record(p) {
  const rounds = Math.round(1 + 99 * p),
    luck = 1 / Math.sqrt(N - 3) / Math.sqrt(rounds);
  return { rounds, luck, times: 0.02 / luck };
}

/** A model that mixes the common signal with an idea of its own; each alone would score 0.030. */
export function added(p) {
  const own = Math.sqrt(1 - p * p),
    c = 0.03 * (p + own),
    mmc = 0.03 * own;
  return { corr: c, mmc, points: 1000 * (0.75 * c + 2.25 * mmc) };
}

/** Inverse normal (Abramowitz and Stegun 26.2.23), good to 0.0005. */
const ppf = (q) => {
  if (q > 0.5) return -ppf(1 - q);
  const t = Math.sqrt(-2 * Math.log(q));
  return -(
    t -
    (2.515517 + 0.802853 * t + 0.010328 * t * t) /
      (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t ** 3)
  );
};
const ranks = (a) => {
  const out = [];
  a.map((v, i) => [v, i])
    .sort((x, y) => x[0] - y[0])
    .forEach(([, i], k) => (out[i] = k + 1));
  return out;
};
const pull = (rank) => {
  const g = ppf(rank / (N + 1));
  return Math.sign(g) * Math.abs(g) ** 1.5;
};
const PULL = Array.from({ length: N }, (_, i) => pull(i + 1)),
  AVERAGE = mean(PULL.map(Math.abs));

/** One name moved from the middle of the ranking to the top; `reach` is how far out its bell-curve rank sits. */
export function tail(p) {
  const place = Math.round(250 - 249 * p);
  const reach = ppf((N + 1 - place) / (N + 1)) / ppf(N / (N + 1));
  return { place, reach, times: Math.abs(PULL[N - place]) / AVERAGE };
}

const book = (scores) => {
  const e = ranks(scores).map((k) => PULL[k - 1]),
    m = mean(e),
    d = e.map((v) => v - m),
    s = d.reduce((a, v) => a + Math.abs(v), 0);
  return d.map((v) => v / s);
};
const [FRESH, BEFORE] = (() => {
  const r = rng(3),
    a = Array.from({ length: N }, () => gauss(r)),
    b = a.map((v) => v + 0.45 * gauss(r));
  return [ranks(a), ranks(b)];
})();
const HELD = book(BEFORE);
/** Today's ranking blended with yesterday's, `p` being the weight on today. The breakeven IC is 0.7 x turnover. */
export function turnover(p) {
  const now = book(FRESH.map((v, i) => p * v + (1 - p) * BEFORE[i]));
  const moved = 0.5 * now.reduce((s, v, i) => s + Math.abs(v - HELD[i]), 0);
  return { moved, needed: 0.7 * moved };
}

/** How far apart stocks end up, in percent a session, and over 20 sessions. */
export function spread(p) {
  const day = 1 + 2.5 * p;
  return {
    day,
    month: day * Math.sqrt(20),
    kind: day < 1.5 ? "calm" : day < 2.5 ? "normal" : "wild",
  };
}
