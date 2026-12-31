import { Component } from "react";
import { ClosingBand } from "./ClosingBand";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { LearnField, pin } from "./LearnField";
import { GUIDES } from "./learnGuides";
import { DETAIL } from "./learnDetail";

const SHAPES = [0, ...GUIDES.map((g) => g.shape)];
const minutes = (slug) => DETAIL.find((d) => d.slug === slug).minutes;

export class Learn extends Component {
  state = { flat: false };
  // each picture holds while its words are read, then its grains become the next one
  views = (w, h) => {
    const big = w > 900,
      last = GUIDES.length,
      box = this.b.getBoundingClientRect(),
      at = [...this.b.querySelectorAll(".ln-ch")].map((s) => {
        const b = s.getBoundingClientRect();
        return b.top - box.top + (b.height - h) / 2;
      });
    let i = 0;
    while (i < last && -box.top >= at[i + 1]) i++;
    const n = Math.min(last, i + 1),
      t = i === last ? 0 : Math.max(0, (-box.top - at[i]) / (at[i + 1] - at[i])),
      u = Math.min(1, Math.max(0, (t - 0.3) / 0.46)),
      m = matchMedia("(prefers-reduced-motion: reduce)").matches ? Math.round(u) : u,
      s = m * m * (3 - 2 * m),
      mix = (a, b) => a + (b - a) * s;
    const solid = (k) => k === 3 || k > 4;
    const place = (k) => {
      if (!big) return k ? [0.5, 0.29, -0.2, 0] : [0.5, 0.56, -0.2, 0];
      if (!k) return [0.62, 0.57, 0.02, 0.58];
      if (k === 5) return [0.72, 0.5, 0.38, 0.48];
      return solid(k) ? [0.68, 0.5, 0.2, 0.36] : [0.68, 0.5, 0.34, 0.56];
    };
    // the opening wave stays below the menu, so its height follows the window's
    const size = (k) => {
      if (!big) return Math.min(w * 0.48, h * 0.27) * (k ? 1 : 1.3);
      return k ? Math.min(w * (k === 5 ? 0.25 : 0.32), h * 0.6) : Math.min(w * 0.416, h * 0.62);
    };
    const to = place(n),
      p = place(i).map((v, j) => mix(v, to[j]));
    const v = {
      y: 0,
      h,
      a: SHAPES[i],
      b: SHAPES[n],
      m,
      prm: 0,
      mid: [p[0], p[1]],
      fade: [p[2], p[3]],
      unit: mix(size(i), size(n)),
      lum: big ? 1 : 0.8,
    };
    for (const e of this.b.querySelectorAll(".ln-tg")) {
      const g = +e.dataset.g,
        o = g === i ? 1 - (t - 0.16) / 0.12 : g === i + 1 ? (t - 0.84) / 0.1 : 0;
      pin(e, v, w, +e.dataset.x, +e.dataset.y, Math.min(1, Math.max(0, o)));
    }
    return [v];
  };
  render() {
    return (
      <div>
        <div style={{ position: "relative", zIndex: "2" }}>
          <Header active="learn" tone="night" />
        </div>
        <main id="content">
          <div className="q nt">
            <div
              className={`ln${this.state.flat ? " ln-flat" : ""}`}
              ref={(e) => {
                if (e) this.b = e;
              }}
            >
              <div className="ln-st" aria-hidden="true">
                <LearnField
                  shapes={SHAPES}
                  views={this.views}
                  onDead={() => this.setState({ flat: true })}
                />
                {GUIDES.map((g, i) =>
                  g.tags.map(([text, [x, y], side]) => (
                    <span
                      key={text + i}
                      className={`ln-tg ln-${side}`}
                      data-g={i + 1}
                      data-x={x}
                      data-y={y}
                    >
                      {text}
                    </span>
                  )),
                )}
              </div>
              <section className="ln-ch ln-top">
                <div>
                  <h1>Make your model better.</h1>
                  <p className="lede">
                    Six short guides, in plain English. No finance degree needed.
                  </p>
                </div>
                <nav aria-label="Guides">
                  <ul className="ln-ix">
                    {GUIDES.map((g, i) => (
                      <li key={g.slug}>
                        <a href={`#g${i + 1}`}>
                          <span>{g.title}</span>
                          <span className="ln-mn num">{minutes(g.slug)} min</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              </section>
              {GUIDES.map((g, i) => (
                <section className="ln-ch" id={`g${i + 1}`} key={g.slug}>
                  <div className="ln-ct">
                    <h2>{g.title}</h2>
                    <p className="lede">{g.line}</p>
                    <div className="acts">
                      <a
                        className="btn"
                        href={`/learn/${g.slug}/`}
                        aria-label={`Read the guide: ${g.title}`}
                      >
                        Read the guide
                      </a>
                      <span className="ln-mn num">{minutes(g.slug)} minutes</span>
                    </div>
                    <p className="ln-qn">Quants call this {g.quants}.</p>
                  </div>
                </section>
              ))}
            </div>
          </div>
          <ClosingBand title="Now try it on a round." cta2Text="Read the FAQ" />
        </main>
        <Footer tone="film" />
      </div>
    );
  }
}
