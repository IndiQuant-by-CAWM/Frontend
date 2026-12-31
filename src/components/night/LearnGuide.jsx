import { Component } from "react";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { LearnField, pin } from "./LearnField";
import { GUIDES } from "./learnGuides";
import { DETAIL } from "./learnDetail";

const CALM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** `backticks` become inline code. */
const rich = (s) => s.split("`").map((t, i) => (i % 2 ? <code key={i}>{t}</code> : t));

export class LearnGuide extends Component {
  constructor(props) {
    super(props);
    this.g = GUIDES.find((g) => g.slug === props.slug);
    this.d = DETAIL.find((d) => d.slug === props.slug);
    this.next = GUIDES[GUIDES.indexOf(this.g) + 1];
    this.shown = this.g.demo.start;
    this.state = { v: Math.round(this.shown * 100), copied: false, flat: false };
    this.pics = [
      { ...this.g.demo, one: true, solid: !this.g.demo.wide },
      ...this.g.rows,
      this.next
        ? {
            shape: this.next.shape,
            tags: this.next.tags,
            solid: this.next.shape === 3 || this.next.shape > 4,
          }
        : { shape: 0, tags: [] },
    ];
    this.shapes = [...new Set(this.pics.map((p) => p.shape))];
  }
  componentWillUnmount() {
    clearTimeout(this.t);
  }
  // one canvas behind the page draws every picture that is on screen
  views = (w, h) => {
    const big = w > 900,
      box = this.b.getBoundingClientRect(),
      top = Math.max(0, Math.min(-box.top, box.height - h)),
      out = [];
    this.shown += (this.state.v / 100 - this.shown) * (CALM() ? 1 : 0.2);
    for (const s of this.b.querySelectorAll(".ln-gs")) {
      const p = this.pics[+s.dataset.i],
        right = !s.classList.contains("ln-r"),
        sh = big || p.one ? s.clientHeight : 400,
        y = s.getBoundingClientRect().top - box.top - top;
      if (y > h || y + sh < 0) continue;
      const at = p.one ? this.shown : (p.prm ?? 0),
        narrow = p.solid && !p.one,
        third = narrow ? 0.25 : p.shape === 9 ? 0.25 : 0.3;
      const v = {
        y,
        h: sh,
        a: p.shape,
        b: p.shape,
        m: 0,
        prm: p.one && p.prm ? p.prm(at) : at,
        edge: true,
        mid: [big && !p.one ? (right ? (narrow ? 0.72 : 0.7) : narrow ? 0.27 : 0.3) : 0.5, 0.5],
        fade:
          !big || p.one
            ? [-0.2, -0.1]
            : right
              ? narrow
                ? [0.36, 0.45]
                : [0.38, 0.6]
              : narrow
                ? [0.64, 0.55]
                : [0.58, 0.38],
        unit: p.one
          ? p.wide
            ? Math.max(w * 0.275, sh * (big ? 0.5 : 0.42))
            : Math.min(w * (big ? 0.42 : p.shape === 13 ? 0.38 : 0.44), sh * 0.6)
          : big
            ? Math.min(w * third, sh * (p.shape === 9 ? 0.7 : 0.56))
            : Math.min(w * 0.46, sh * 0.56),
        lum: big ? 1.1 : 1,
      };
      if (p.one && p.centre) v.mid[0] -= (p.centre(at) * v.unit) / w;
      out.push(v);
      s.querySelectorAll(".ln-tg").forEach((e, i) => {
        const where = p.tags[i][1],
          [x, up] = typeof where === "function" ? where(at) : where;
        pin(e, { ...v, y: 0 }, w, x, up);
      });
    }
    return out;
  };
  copy = () => {
    navigator.clipboard?.writeText(this.d.snippet.code).then(
      () => {
        this.setState({ copied: true });
        this.t = setTimeout(() => this.setState({ copied: false }), 2000);
      },
      () => {},
    );
  };
  tags(i) {
    return this.pics[i].tags.map(([text, , side]) => (
      <span key={text} className={`ln-tg ln-${side}`} aria-hidden="true">
        {text}
      </span>
    ));
  }
  render() {
    const { g, d, next } = this,
      { v, copied, flat } = this.state,
      now = g.demo.read(v / 100);
    return (
      <div>
        <div style={{ position: "relative", zIndex: "2" }}>
          <Header active="learn" tone="night" />
        </div>
        <main id="content">
          <div className="q nt">
            <div
              className={`ln-gd${flat ? " ln-flat" : ""}`}
              ref={(e) => {
                if (e) this.b = e;
              }}
            >
              <div className="ln-st">
                <LearnField
                  shapes={this.shapes}
                  views={this.views}
                  onDead={() => this.setState({ flat: true })}
                />
              </div>
              <div className="ln-gh">
                <a href="/learn/">All guides</a>
                <h1>{g.title}</h1>
                <p className="lede">{g.lede}</p>
                <p className="ln-qn">
                  Quants call this {g.quants}. {d.minutes} minute read.
                </p>
              </div>
              <div className="ln-gs ln-one" data-i="0" aria-hidden="true">
                {this.tags(0)}
              </div>
              <section className="ln-gt" aria-label={g.demo.h2}>
                <div>
                  <h2>{g.demo.h2}</h2>
                  <p className="ln-say" aria-live="polite">
                    {now.say}
                  </p>
                </div>
                <div className="ln-gm">
                  <div className="ln-ctl">
                    <label htmlFor="try">
                      {g.demo.label}: <span className="num">{now.value}</span>
                    </label>
                    <input
                      id="try"
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={v}
                      aria-valuetext={now.value}
                      onChange={(e) => this.setState({ v: Number(e.target.value) })}
                      style={{ "--p": `${v}%` }}
                    />
                    <div className="ln-end">
                      <span>{g.demo.ends[0]}</span>
                      <span>{g.demo.ends[1]}</span>
                    </div>
                  </div>
                  {now.bars.map(([label, text, share, colour]) => (
                    <div key={label}>
                      <span>{label}</span>
                      <b>{text}</b>
                      <i
                        style={{
                          "--c": colour,
                          "--p": `${Math.min(100, share * 100).toFixed(1)}%`,
                        }}
                      />
                    </div>
                  ))}
                  <p className="ln-fn">{g.demo.note}</p>
                </div>
              </section>
              {g.rows.map((r, i) => (
                <section
                  key={r.h2}
                  className={`ln-gs ln-row${i === 1 ? " ln-r" : ""}`}
                  data-i={i + 1}
                >
                  {this.tags(i + 1)}
                  <div className="ln-gw">
                    <h2>{r.h2}</h2>
                    {r.ps.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                </section>
              ))}
              <div className="ln-gx">
                <details>
                  <summary>The full detail, for quants</summary>
                  <div className="ln-ga">
                    {d.sections.map((s) => (
                      <section key={s.heading}>
                        <h3>{s.heading}</h3>
                        {s.paragraphs.map((p) => (
                          <p key={p}>{rich(p)}</p>
                        ))}
                        {s.bullets ? (
                          <ul>
                            {s.bullets.map((b) => (
                              <li key={b}>{rich(b)}</li>
                            ))}
                          </ul>
                        ) : null}
                        {s.formula ? (
                          <pre tabIndex={0} aria-label="Formula">
                            {s.formula}
                          </pre>
                        ) : null}
                      </section>
                    ))}
                  </div>
                </details>
                <details>
                  <summary>Do it in Python</summary>
                  <div className="ln-ga">
                    <section>
                      <div className="ln-gc">
                        <p>{d.snippet.intro}</p>
                        <button type="button" className="btn g" onClick={this.copy}>
                          {copied ? "Copied" : "Copy"}
                        </button>
                      </div>
                      <pre tabIndex={0} aria-label={d.snippet.label}>
                        {d.snippet.code}
                      </pre>
                    </section>
                  </div>
                </details>
              </div>
              <section className="ln-gs ln-row ln-gn" data-i={this.pics.length - 1}>
                {this.tags(this.pics.length - 1)}
                <div className="ln-gw">
                  <h2>{next ? next.title : "Now try it on a round."}</h2>
                  <p>
                    {next
                      ? `The next guide. ${next.line}`
                      : "That was the last guide. The rest you learn by taking part."}
                  </p>
                  <div className="acts">
                    {next ? (
                      <a className="btn" href={`/learn/${next.slug}/`}>
                        Read the next guide
                      </a>
                    ) : (
                      <a className="btn" href="https://platform.indiquantresearch.in/register">
                        Become a contributor
                      </a>
                    )}
                  </div>
                </div>
              </section>
            </div>
          </div>
        </main>
        <Footer tone="film" />
      </div>
    );
  }
}
