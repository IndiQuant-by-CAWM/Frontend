import { Component } from "react";
import { css } from "./css";

// 500 example names. Both numbers are worked out with the platform's own formulas each time the slider moves.
const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2831853 * r()),
  N = 500;
const ranks = (v) => {
  const o = Array.from(v, (_, i) => i).sort((a, b) => v[b] - v[a]),
    r = [];
  o.forEach((n, i) => {
    r[n] = i;
  });
  return r;
};
// the platform's own CORR: gaussian ranks, tails weighted by a power of 1.5, then a plain correlation with the outcome
const inv = (p) => {
  const f = p < 0.5 ? 1 : -1,
    t = Math.sqrt(-2 * Math.log(p < 0.5 ? p : 1 - p));
  return (
    -f *
    (t -
      (2.515517 + t * (0.802853 + t * 0.010328)) /
        (1 + t * (1.432788 + t * (0.189269 + t * 0.001308))))
  );
};
const std = (v) => {
  const m = v.reduce((a, b) => a + b, 0) / v.length,
    s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length);
  return v.map((x) => (x - m) / s);
};
const shape = (v) => {
  const r = ranks(v),
    n = v.length;
  return std(
    r.map((k) => {
      const g = inv((n - k) / (n + 1));
      return Math.sign(g) * Math.abs(g) ** 1.5;
    }),
  );
};
const mean2 = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0) / a.length;
const corr = (p, t) => mean2(shape(p), std(t));
const mmc = (p, m, t) => {
  const a = shape(p),
    b = shape(m),
    k = mean2(a, b) / mean2(b, b),
    z = std(t);
  return mean2(
    a.map((x, i) => x - k * b[i]),
    z,
  );
};
const D = (() => {
  const r = rng(21),
    v = () => std(Array.from({ length: N }, () => gauss(r))),
    less = (a, b) => {
      const k = mean2(a, b);
      return std(a.map((x, i) => x - k * b[i]));
    },
    agg = v(),
    own = less(v(), agg),
    noise = less(less(v(), shape(agg)), shape(own)),
    ret = noise.map((x, i) => x + 0.045 * agg[i] + 0.04 * own[i]),
    hot = ranks(ret);
  return {
    agg,
    own,
    ret,
    hot,
    ag: ranks(agg),
    g: Array.from({ length: 2600 }, () => [gauss(r), gauss(r), r(), r()]),
  };
})();
const fmt = (x) =>
  Math.abs(x) < 0.0005 ? "0.000" : (x > 0 ? "+" : "\u2212") + Math.abs(x).toFixed(3);
export class ScorePlane extends Component {
  constructor(props) {
    super(props);
    this.state = { k: 25 };
    this.y = null;
  }
  componentDidMount() {
    this.ro = new ResizeObserver(() => {
      this.dirty = 1;
      this.wake();
    });
    this.ro.observe(this.s);
    this.io = new IntersectionObserver((e) => {
      this.on = e[e.length - 1].isIntersecting;
      this.wake();
    });
    this.io.observe(this.s);
  }
  componentWillUnmount() {
    this.gone = 1;
    this.ro.disconnect();
    this.io.disconnect();
    cancelAnimationFrame(this.raf);
  }
  componentDidUpdate() {
    this.wake();
  }
  wake() {
    if (this.on && !this.raf && !this.gone) this.raf = requestAnimationFrame(this.tick);
  }
  calc(k) {
    if (this.at !== k) {
      this.at = k;
      const c = k / 100,
        p = D.agg.map((a, i) => c * a + (1 - c) * D.own[i]);
      this.v = { r: ranks(p), corr: corr(p, D.ret), mmc: mmc(p, D.agg, D.ret) };
    }
    return this.v;
  }
  tick = () => {
    this.raf = 0;
    if (!this.on || this.gone) return;
    const r = this.calc(this.state.k).r,
      calm = matchMedia("(prefers-reduced-motion: reduce)").matches || !this.y;
    if (!this.y) this.y = r.slice();
    let far = 0;
    for (let i = 0; i < N; i++) {
      const d = r[i] - this.y[i];
      this.y[i] += calm ? d : d * 0.22;
      far = Math.max(far, Math.abs(r[i] - this.y[i]));
    }
    this.paint();
    if (far > 0.3) this.wake();
  };
  paint() {
    const c = this.c,
      W = c.clientWidth,
      H = c.clientHeight,
      q = Math.min(2, Math.max(1.5, devicePixelRatio || 1));
    if (!W) return;
    c.width = W * q;
    c.height = H * q;
    const g = c.getContext("2d");
    g.scale(q, q);
    g.globalCompositeOperation = "lighter";
    const px = W * 0.07,
      S = W * 0.86,
      at = (i) => [px + (1 - D.ag[i] / N) * S, px + (this.y[i] / N) * S],
      u = S / 600;
    for (let i = 0; i < N; i++) {
      const [x, y] = at(i),
        hot = 1 - D.hot[i] / N,
        line = px + (D.ag[i] / N) * S,
        tone =
          hot > 0.5
            ? [255, 190 + 40 * (1 - hot), 70 + 260 * (1 - hot)]
            : [60 + 300 * hot, 170 + 110 * hot, 145 + 130 * hot];
      g.fillStyle = "rgb(" + tone.map((v) => Math.min(255, Math.round(v))).join(",") + ")";
      const col = "rgba(" + tone.map((v) => Math.min(255, Math.round(v))).join(",") + ",",
        sw = D.g[i][0] * 5 * u,
        gr = g.createLinearGradient(0, y, 0, line + 0.01);
      gr.addColorStop(0, col + ".62)");
      gr.addColorStop(0.75, col + ".13)");
      gr.addColorStop(1, col + ".4)");
      g.strokeStyle = gr;
      g.globalAlpha = 0.55 + 0.45 * D.g[i][2];
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(x, y);
      g.bezierCurveTo(x + sw, y + (line - y) * 0.35, x - sw, y + (line - y) * 0.7, x, line);
      g.stroke();
      g.globalAlpha = 1;
      const R = (4.5 + 3 * D.g[i][3]) * u,
        ha = g.createRadialGradient(x, y, 0, x, y, R);
      ha.addColorStop(0, col + "1)");
      ha.addColorStop(0.22, col + ".75)");
      ha.addColorStop(0.4, col + ".16)");
      ha.addColorStop(1, col + "0)");
      g.fillStyle = ha;
      g.fillRect(x - R, y - R, R * 2, R * 2);
    }
    const n = 2600;
    g.fillStyle = "rgb(255,236,196)";
    for (let i = 0; i < n; i++) {
      const [a, , e, f] = D.g[i],
        t = -0.08 + 1.16 * e;
      g.globalAlpha = (0.25 + 0.6 * f) * Math.min(1, (t + 0.08) * 9, (1.08 - t) * 9);
      g.fillRect(px + t * S + a * 0.8, px + (1 - t) * S + a * 0.8, 1.1, 1.1);
    }
  }
  renderVals() {
    const k = this.state.k,
      v = this.calc(k);
    return {
      corr: fmt(v.corr),
      mmc: fmt(v.mmc),
      pct: k + "%",
      val: String(k),
      track: "--p:" + k + "%",
      aria: k + " percent copied. CORR " + fmt(v.corr) + ", MMC " + fmt(v.mmc),
      slide: (e) => {
        const n = +e.target.value;
        if (n !== this.state.k) this.setState({ k: n });
      },
      say:
        k > 99
          ? "A copy sits exactly on the line. It adds nothing, so MMC is zero."
          : k < 1
            ? "Nothing copied. Every distance from the line is your own."
            : "Each thread is the distance between your view and the aggregate’s.",
      box: (e) => {
        if (e) this.s = e;
      },
      cv: (e) => {
        if (e) this.c = e;
      },
    };
  }
  render() {
    const v = this.renderVals();
    return (
      <div className="q nt">
        <section className="in sp">
          <div
            className="spv"
            ref={v.box}
            role="img"
            aria-label="Each point is an example name, placed by the aggregate’s order across and by yours up. The more you copy, the closer every point sits to one straight line."
          >
            <canvas ref={v.cv}></canvas>
            <span className="spy">Your order</span>
            <span className="spx">The aggregate’s order</span>
          </div>
          <div>
            <h2>Two scores. Copying earns one of them.</h2>
            <dl className="spn">
              <div>
                <dt>CORR</dt>
                <dd>
                  <b className="num">{v.corr}</b>
                  <p>How well your order matched the market’s.</p>
                </dd>
              </div>
              <div className="g">
                <dt>MMC</dt>
                <dd>
                  <b className="num">{v.mmc}</b>
                  <p>What you add beyond the published aggregate.</p>
                </dd>
              </div>
            </dl>
            <div className="spc">
              <label htmlFor="sp-copy">
                <span>Copy the aggregate</span>
                <span className="num">{v.pct}</span>
              </label>
              <input
                id="sp-copy"
                type="range"
                min="0"
                max="100"
                step="1"
                value={v.val}
                aria-valuetext={v.aria}
                onInput={v.slide}
                onChange={v.slide}
                style={css(v.track)}
              />
              <p>{v.say}</p>
            </div>
          </div>
        </section>
      </div>
    );
  }
}
