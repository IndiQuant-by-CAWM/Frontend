import { Component } from "react";

const ROWS = [
  ["n_0412", 0.91],
  ["n_0177", 0.84],
  ["n_0930", 0.72],
  ["n_0268", 0.58],
  ["n_0551", 0.43],
  ["n_0809", 0.31],
  ["n_0644", 0.18],
  ["n_0325", 0.07],
];
const CASES = [
  [
    "One row for every name",
    "08:41 IST",
    "Accepted",
    "Up to 10 attempts per model, per round. The last accepted file is the one that counts.",
  ],
  [
    "Leave a name out",
    "08:41 IST",
    "Refused",
    "n_0930 is missing. We tell you which names, and never fill them in for you.",
  ],
  [
    "Give every name the same value",
    "08:41 IST",
    "Refused",
    "There is no order in it, so there is nothing to score.",
  ],
  [
    "Send it after 09:00 IST",
    "09:01 IST",
    "Refused",
    "The round is closed. A late file is never scored.",
  ],
];
const GR = Array.from({ length: 1500 }, () => [
    Math.random(),
    Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random()),
    Math.random(),
  ]),
  RAMP = [
    [255, 178, 52],
    [255, 214, 130],
    [236, 242, 226],
    [140, 206, 186],
    [48, 158, 132],
  ];
const ramp = (t) => {
  const x = Math.min(3.999, t * 4),
    i = Math.floor(x);
  return RAMP[i].map((v, k) => Math.round(v + (RAMP[i + 1][k] - v) * (x - i)));
};
export class FileCheck extends Component {
  constructor(props) {
    super(props);
    this.state = { k: 0 };
    this.w = ROWS.map(() => 0);
    this.t = ROWS.map((_, i) => i / 7);
  }
  componentDidMount() {
    this.ro = new ResizeObserver(() => this.wake());
    this.ro.observe(this.b);
    this.io = new IntersectionObserver(
      (e) => {
        this.on = e[e.length - 1].isIntersecting;
        this.wake();
      },
      { threshold: 0.2 },
    );
    this.io.observe(this.b);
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
  // each prediction is a line of light as long as its value, coloured by where it stands in the order
  tick = () => {
    this.raf = 0;
    if (this.gone) return;
    const c = this.c,
      k = this.state.k,
      rows = this.b.querySelectorAll(".fcr"),
      W =
        this.b.clientWidth - rows[0].children[1].offsetLeft - rows[0].children[1].offsetWidth - 20,
      R = rows[0].offsetHeight,
      H = R * 8,
      q = Math.min(2, Math.max(1.5, devicePixelRatio || 1)),
      calm = matchMedia("(prefers-reduced-motion: reduce)").matches || false;
    let far = 0;
    ROWS.forEach(([, v], i) => {
      const to = k === 1 && i === 2 ? 0 : k === 2 ? 0.5 : v,
        tt = k === 2 ? 0.5 : i / 7;
      this.w[i] += (to - this.w[i]) * (calm ? 1 : 0.11);
      this.t[i] += (tt - this.t[i]) * (calm ? 1 : 0.11);
      far = Math.max(far, Math.abs(to - this.w[i]));
    });
    c.style.width = W + "px";
    c.style.height = H + "px";
    c.width = W * q;
    c.height = H * q;
    const g = c.getContext("2d");
    g.scale(q, q);
    g.globalCompositeOperation = "lighter";
    this.w.forEach((w, i) => {
      if (w < 0.004) return;
      const L = w * W * 0.94,
        y = R * (i + 0.5),
        col = "rgba(" + ramp(this.t[i]).join(",") + ",",
        gr = g.createLinearGradient(0, 0, L, 0);
      gr.addColorStop(0, col + "0)");
      gr.addColorStop(1, col + ".95)");
      g.strokeStyle = gr;
      g.lineWidth = 0.8;
      for (let s = 0; s < 9; s++) {
        const z = (s - 4) / 4;
        g.globalAlpha = 0.2 + 0.5 * (1 - Math.abs(z));
        g.beginPath();
        for (let p = 0; p <= 40; p++) {
          const u = p / 40;
          g.lineTo(u * L, y + z * R * 0.2 * (1 - u * u) * Math.cos(u * 5 + i + z));
        }
        g.stroke();
      }
      g.fillStyle = col + "1)";
      const n = Math.round(1500 * Math.min(1, w + 0.1));
      for (let j = 0; j < n; j++) {
        const [a, b, e] = GR[j],
          u = Math.sqrt(a);
        g.globalAlpha = (0.15 + 0.85 * e * e) * u;
        g.fillRect(u * L, y + b * R * 0.1 * (1.05 - u * u), 0.8 + e, 0.8 + e);
      }
      g.globalAlpha = 1;
      const ha = g.createRadialGradient(L, y, 0, L, y, 13);
      ha.addColorStop(0, col + "1)");
      ha.addColorStop(0.16, col + ".9)");
      ha.addColorStop(0.3, col + ".2)");
      ha.addColorStop(1, col + "0)");
      g.fillStyle = ha;
      g.fillRect(L - 13, y - 13, 26, 26);
    });
    if (far > 0.002) this.wake();
  };
  renderVals() {
    const k = this.state.k,
      [, time, verdict, why] = CASES[k];
    return {
      box: (e) => {
        if (e) this.b = e;
      },
      cv: (e) => {
        if (e) this.c = e;
      },
      time,
      verdict,
      why,
      fcls: "fcf" + (k === 3 ? " late" : ""),
      vcls: "fcv" + (k ? " no" : ""),
      rest: k === 1 ? "and the other 492 names" : "and 492 more",
      opts: CASES.map(([name], i) => ({
        name,
        on: i === k ? "true" : "false",
        go: () => this.setState({ k: i }),
      })),
      rows: ROWS.map(([id, v], i) => {
        const gone = k === 1 && i === 2,
          p = k === 2 ? 0.5 : v;
        return { id, p: gone ? "missing" : p.toFixed(2), cls: "fcr" + (gone ? " gone" : "") };
      }),
    };
  }
  render() {
    const v = this.renderVals();
    return (
      <div className="q nt">
        <section className="fc">
          <div className="in">
            <div className="fcg">
              <div>
                <h2>What your file needs.</h2>
                <div className="fco" role="group" aria-label="Check an example file">
                  {v.opts.map((o, i) => (
                    <button key={i} type="button" aria-pressed={o.on} onClick={o.go}>
                      {o.name}
                      <i aria-hidden="true"></i>
                    </button>
                  ))}
                </div>
              </div>
              <div className={v.fcls} ref={v.box}>
                <div className="fch num">
                  <span>id</span>
                  <span>score</span>
                  <span>{v.time}</span>
                </div>
                {v.rows.map((r, i) => (
                  <div key={i} className={r.cls}>
                    <span className="num">{r.id}</span>
                    <span className="num">{r.p}</span>
                  </div>
                ))}
                <div className="fcm">{v.rest}</div>
                <canvas ref={v.cv} aria-hidden="true"></canvas>
              </div>
            </div>
            <div className={v.vcls} aria-live="polite">
              <strong>{v.verdict}</strong>
              <p>{v.why}</p>
            </div>
          </div>
        </section>
      </div>
    );
  }
}
