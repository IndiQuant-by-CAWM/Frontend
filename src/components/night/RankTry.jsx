import { Component } from "react";
import { css } from "./css";

// Six threads: your order on the left, an example market's order on the right.
const TONES = [
    [255, 184, 60],
    [255, 212, 130],
    [238, 240, 220],
    [176, 214, 198],
    [92, 178, 152],
    [40, 140, 116],
  ],
  IDS = ["n_0412", "n_0177", "n_0930", "n_0268", "n_0551", "n_0809"],
  K = 22,
  PTS = 110;
const h = (n) => {
    const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return x - Math.floor(x);
  },
  ease = (t) => t * t * (3 - 2 * t),
  cl = (x) => Math.min(1, Math.max(0, x)),
  CALM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const GR = Array.from({ length: K * PTS }, (_, i) => [h(i), h(i + 9e3), h(i + 2e4)]);
export class RankTry extends Component {
  constructor(props) {
    super(props);
    this.state = {
      o: [0, 1, 2, 3, 4, 5],
      m: [2, 0, 4, 1, 5, 3],
      run: false,
      done: false,
      held: -1,
      dy: 0,
    };
    this.f = 0;
    this.T = 0;
    if (false) {
      this.f = 1;
      this.state.run = this.state.done = true;
    }
    this.y = [0, 1, 2, 3, 4, 5];
  }
  deal() {
    const a = [0, 1, 2, 3, 4, 5];
    for (let i = 5; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  componentDidMount() {
    this.ro = new ResizeObserver(() => this.wake());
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
    this.drop?.();
  }
  componentDidUpdate() {
    this.wake();
  }
  wake() {
    if (this.on && !this.raf && !this.gone) this.raf = requestAnimationFrame(this.tick);
  }
  row() {
    return this.s.clientHeight / 6;
  }
  tick = (now) => {
    this.raf = 0;
    if (!this.on || this.gone) return;
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000),
      calm = CALM(),
      st = this.state;
    this.last = now;
    if (!calm) this.T += dt;
    if (st.run) {
      this.f = calm ? 1 : Math.min(1, this.f + dt / 2.6);
      if (this.f >= 1 && !st.done) this.setState({ done: true });
    } else this.f = 0;
    st.o.forEach((n, i) => {
      const to = i + (st.held === n ? st.dy / this.row() : 0);
      this.y[n] += (to - this.y[n]) * (calm || st.held === n ? 1 : 1 - Math.exp(-dt * 14));
    });
    this.paint();
    if (innerHeight <= 1500 && !calm) this.wake();
    else if (st.run && this.f < 1) this.wake();
  };
  paint() {
    const c = this.c,
      W = this.s.clientWidth,
      H = this.s.clientHeight,
      q = Math.min(2, Math.max(1.5, devicePixelRatio || 1));
    if (!W) return;
    if (c.width !== Math.round(W * q) || c.height !== Math.round(H * q)) {
      c.width = Math.round(W * q);
      c.height = Math.round(H * q);
    }
    const g = c.getContext("2d");
    g.setTransform(q, 0, 0, q, 0, 0);
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter";
    const R = H / 6,
      small = W <= 900,
      x0 = small ? 262 : Math.max(40, W / 2 - 640) + Math.min(W * 0.31, 400) + 24,
      a = x0 + (W - x0) * 0.16,
      b = small ? W - 46 : W - Math.max(40, W / 2 - 640) - 170,
      X = this.f * 1.08,
      { m } = this.state;
    for (let n = 0; n < 6; n++) {
      const from = (this.y[n] + 0.5) * R,
        to = (m.indexOf(n) + 0.5) * R,
        rank = this.state.o.indexOf(n),
        [r, gr, bl] = TONES[rank];
      g.fillStyle = "rgb(" + r + "," + gr + "," + bl + ")";
      const line = (x, z) => {
        const v0 = cl((x - a) / (b - a)),
          v = ease(v0),
          live = 1 - ease(cl((v0 - X) / 0.07 + 1)),
          w1 = h(n * 7.3 + 1) - 0.5,
          w2 = h(n * 3.1 + 5) - 0.5,
          w3 = h(n * 5.7 + 9) - 0.5,
          pi = Math.PI * v,
          path =
            from +
            (to - from) * v +
            R *
              (1.5 * w1 * Math.sin(pi) +
                1.3 * w2 * Math.sin(2 * pi) +
                0.9 * w3 * Math.sin(4 * pi) +
                0.35 * w1 * Math.sin(9 * pi)),
          soft =
            path < R * 0.5
              ? R * 0.5 - (R * 0.5 - path) * 0.35
              : path > H - R * 0.5
                ? H - R * 0.5 + (path - H + R * 0.5) * 0.35
                : path;
        return [
          from +
            (soft - from) * live +
            z *
              R *
              (0.15 + 0.07 * Math.sin(x * 0.009 + n + this.T * 0.3)) *
              Math.cos(x * 0.0075 + z * 1.5 + n * 2 + this.T * 0.16),
          live,
        ];
      };
      const step = (W + 12 - x0) / 90;
      g.lineWidth = 0.8;
      for (let k = 0; k < 30; k++) {
        const z = (k / 29 - 0.5) * 2,
          base = 0.1 + 0.5 * h(k * 3.7 + n) ** 3;
        const fade = g.createLinearGradient(x0, 0, W, 0),
          wait = this.f ? 0.16 : 0.8,
          cut = cl((a + X * (b - a) - x0) / (W - x0)),
          col = "rgba(" + r + "," + gr + "," + bl + ",";
        fade.addColorStop(0, col + "0)");
        fade.addColorStop(0.06, col + base + ")");
        if (this.f && cut > 0.08 && cut < 0.98) {
          fade.addColorStop(cut - 0.01, col + base + ")");
          fade.addColorStop(cut + 0.01, col + base * wait + ")");
        }
        fade.addColorStop(1, col + base * (this.f >= 1 ? 1 : wait) + ")");
        g.strokeStyle = fade;
        g.beginPath();
        for (let s = 0; s <= 90; s++) {
          const x = x0 + s * step;
          g.lineTo(x, line(x, z)[0]);
        }
        g.stroke();
      }
      for (let i = 0; i < GR.length; i++) {
        const [p, s, l] = GR[i],
          u = (p + this.T * 0.012 * (0.5 + l)) % 1,
          x = x0 + u * (W + 10 - x0),
          v = cl((x - a) / (b - a)),
          k = Math.floor(s * K),
          z = (k / (K - 1) - 0.5) * 2,
          [y, live] = line(x, z),
          head = this.f > 0 && this.f < 1 ? Math.exp(-(((v - X) * 22) ** 2)) : 0;
        g.globalAlpha = Math.min(
          1,
          (0.16 + 0.84 * l * l * l) *
            (x > a && live < 0.5 ? (this.f ? 0.22 : 0.5) : 0.95) *
            cl((x - x0) / 40) +
            head * 0.5,
        );
        const d = 0.9 + l * l * 1.1;
        g.fillRect(x, y, d, d);
      }
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
  }
  set(o) {
    this.setState({ o, run: false, done: false });
  }
  renderVals() {
    const { o, m, run, done, held, dy } = this.state,
      d2 = o.reduce((s, n, i) => s + (i - m.indexOf(n)) ** 2, 0),
      c = 1 - (6 * d2) / 210;
    const move = (i, d) => () => {
      const j = i + d;
      if (j < 0 || j > 5) return;
      const a = o.slice();
      [a[i], a[j]] = [a[j], a[i]];
      this.set(a);
    };
    const grab = (n) => (e) => {
      if (e.button) return;
      e.preventDefault();
      this.drop?.();
      const k = this.s.getBoundingClientRect().width / this.s.clientWidth || 1;
      let y0 = e.clientY;
      const id = e.pointerId;
      const mv = (v) => {
        if (v.pointerId !== id) return;
        let D = (v.clientY - y0) / k,
          a = this.state.o,
          i = a.indexOf(n);
        const R = this.row();
        while (Math.abs(D) > R / 2) {
          const s = Math.sign(D),
            j = i + s;
          if (j < 0 || j > 5) break;
          a = a.slice();
          [a[i], a[j]] = [a[j], a[i]];
          i = j;
          D -= s * R;
          y0 += s * R * k;
        }
        this.setState({
          o: a,
          dy: Math.max(-R / 2, Math.min(R / 2, D)),
          held: n,
          run: false,
          done: false,
        });
      };
      const up = (v) => {
        if (v && v.pointerId !== id) return;
        this.drop = null;
        removeEventListener("pointermove", mv);
        removeEventListener("pointerup", up);
        removeEventListener("pointercancel", up);
        if (v) this.setState({ held: -1, dy: 0 });
      };
      this.drop = up;
      addEventListener("pointermove", mv);
      addEventListener("pointerup", up);
      addEventListener("pointercancel", up);
    };
    return {
      done,
      corr: (c > 0 ? "+" : c < 0 ? "\u2212" : "") + Math.abs(c).toFixed(2),
      say:
        c > 0.65
          ? "Close to the market’s order."
          : c > 0.2
            ? "Leaning the market’s way."
            : c < -0.2
              ? "Leaning the other way."
              : "Little to do with the market’s order.",
      actL: run ? "Try another market" : "Let the market answer",
      act: () => {
        if (run) {
          this.f = 0;
          this.setState({ m: this.deal(), run: false, done: false });
        } else this.setState({ run: true });
      },
      ecls: "rte" + (done ? " in" : ""),
      ends: m.map((n, i) => ({
        n: String(i + 1),
        id: done ? IDS[n] : "",
        st: "height:var(--row)",
      })),
      rows: IDS.map((id, n) => {
        const i = o.indexOf(n);
        return {
          id,
          n: String(i + 1),
          cls: held === n ? "held" : "",
          st:
            "transform:translateY(calc(var(--row) * " + i + " + " + (held === n ? dy : 0) + "px))",
          up: move(i, -1),
          dn: move(i, 1),
          upL: "Move " + id + " up, now number " + (i + 1),
          dnL: "Move " + id + " down, now number " + (i + 1),
          grab: grab(n),
        };
      }),
      box: (e) => {
        this.b = e;
      },
      stage: (e) => {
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
        <section className="rt6" ref={v.box}>
          <div className="in rth">
            <h2>Try it with six names.</h2>
            <div>
              <p className="lede">
                Drag your favourite to the top. Then let an example market answer.
              </p>
              <div className="acts">
                <button type="button" className="btn" onClick={v.act}>
                  {v.actL}
                </button>
              </div>
            </div>
          </div>
          <div className="rtw" ref={v.stage}>
            <canvas ref={v.cv} aria-hidden="true"></canvas>
            <ol>
              {v.rows.map((r, i) => (
                <li key={i} className={r.cls} style={css(r.st)}>
                  <span className="rtg" aria-hidden="true" onPointerDown={r.grab}>
                    <svg viewBox="0 0 12 20" width="12" height="20" fill="currentColor">
                      <circle cx="2" cy="3" r="1.7" />
                      <circle cx="10" cy="3" r="1.7" />
                      <circle cx="2" cy="10" r="1.7" />
                      <circle cx="10" cy="10" r="1.7" />
                      <circle cx="2" cy="17" r="1.7" />
                      <circle cx="10" cy="17" r="1.7" />
                    </svg>
                  </span>
                  <span className="rtn num">{r.n}</span>
                  <b className="num">{r.id}</b>
                  <span className="rtb">
                    <button type="button" aria-label={r.upL} onClick={r.up}>
                      <svg
                        viewBox="0 0 20 20"
                        width="20"
                        height="20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <path d="M4 13l6-6 6 6" />
                      </svg>
                    </button>
                    <button type="button" aria-label={r.dnL} onClick={r.dn}>
                      <svg
                        viewBox="0 0 20 20"
                        width="20"
                        height="20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                      >
                        <path d="M4 7l6 6 6-6" />
                      </svg>
                    </button>
                  </span>
                </li>
              ))}
            </ol>
            <ol className={v.ecls} aria-label="The example market’s order">
              {v.ends.map((e, i) => (
                <li key={i} style={css(e.st)}>
                  <b className="num">{e.id}</b>
                  <span className="rtn num">{e.n}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="in">
            <div className="rtr" aria-live="polite">
              {v.done ? (
                <>
                  <strong className="num">{v.corr}</strong>
                  <p>
                    {v.say} 1 is a perfect match, 0 is luck. This market is random, and six names
                    swing wildly. A real round reads about 500.
                  </p>
                </>
              ) : null}
            </div>
          </div>
        </section>
      </div>
    );
  }
}
