import { Component } from "react";
import { ClosingBand } from "./ClosingBand";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { LearnField, pin } from "./LearnField";

const REGISTER = "https://platform.indiquantresearch.in/register";
const PARTS = [
  {
    title: "It starts with India.",
    line: "Numerai’s tournament covers stocks around the world. IndiQuant covers one market, the NSE, and nothing else.",
    tags: [["India", 0.02, 0.6]],
  },
  {
    title: "Many models. One signal.",
    line: "The idea is the same. You get free data, build your own model and send only its predictions. The best of many models become one signal.",
    tags: [
      ["Many models", -0.72, 0.76],
      ["One signal", 0.7, 0.1],
    ],
  },
  {
    title: "No token. No deposit.",
    line: "On Numerai you can put its crypto token behind your model. Here you put nothing at risk. A long record is what gives your model weight.",
    tags: [
      ["Your first rounds", -0.62, 0.4],
      ["A long record", 0.66, 0.09],
    ],
  },
];
// Numerai's column comes from docs.numer.ai, read on the date below. Change the date only after reading it again.
const CHECKED = "1 January 2027";
const ROWS = [
  ["Stocks", "Indian, listed on the NSE", "Global"],
  ["Free data", "Yes. 14 price and volume features", "Yes. More than 1,000 features"],
  [
    "What you send",
    "Predictions, never your model",
    "Predictions. Uploading your model is optional",
  ],
  ["New rounds", "Every NSE trading day", "Every day from Tuesday to Saturday"],
  ["Scored over", "20 trading days", "60 trading days"],
  [
    "What you put in",
    "Nothing. No fee, no token, no deposit",
    "Nothing to take part. You can stake NMR, its crypto token",
  ],
  [
    "What gives a model weight",
    "Its record",
    "The NMR staked on it. Without a stake, a model is scored but not used",
  ],
  [
    "Money",
    "No payouts yet. Research grants are planned",
    "If you stake, good scores earn NMR and bad scores lose some of it",
  ],
  [
    "Where the signal goes",
    "Tested on paper today. Built for financial firms",
    "Into Numerai’s own hedge fund",
  ],
];
const CHOOSE = [
  [
    "Choose IndiQuant if",
    "You want to work on Indian stocks.",
    "You want your model to count without staking anything.",
    "You want a small set of data you can start on today.",
  ],
  [
    "Choose Numerai if",
    "You want to work on global stocks.",
    "You are comfortable with a crypto token.",
    "You want a very large set of data, and payouts now.",
  ],
];
const QUESTIONS = [
  [
    "Is IndiQuant part of Numerai?",
    "No. They are separate companies. We admire the idea and apply it to Indian stocks.",
  ],
  [
    "Can I bring a model I built for Numerai?",
    "Your methods carry over. The data and the market are different, so train it again on our data. We read only the order of your numbers, so any scale works.",
  ],
  [
    "Can I take part in both?",
    "Yes. Just keep our data for your work here, because it cannot be shared or used elsewhere.",
  ],
  ["Do I need a crypto wallet?", "No. Nothing on IndiQuant uses crypto."],
  [
    "Do I have to live in India?",
    "No, anyone can take part. The first research grants are planned for people living in India.",
  ],
  [
    "Will I be paid?",
    "Not today. What you earn now is your scores, your rank and your record. A research grant programme is planned, and it will never need a fee or a deposit.",
  ],
];

const SHAPES = [24, 24, 25, 1];
const LAST = SHAPES.length - 1;

export class NumeraiAlternative extends Component {
  state = { flat: false };
  // the globe turns, closes in on India, and its grains become the models, the signal and the record
  views = (w, h) => {
    const big = w > 900 || w > h * 1.5,
      parts = [...this.b.querySelectorAll(".na-ch")],
      box = this.b.getBoundingClientRect(),
      at = parts.map((s) => {
        const b = s.getBoundingClientRect();
        return b.top - box.top + (b.height - h) / 2;
      });
    let i = 0;
    while (i < LAST && -box.top >= at[i + 1]) i++;
    const n = Math.min(LAST, i + 1),
      t = i === LAST ? 0 : Math.max(0, (-box.top - at[i]) / (at[i + 1] - at[i])),
      u = Math.min(1, Math.max(0, (t - 0.22) / 0.56)),
      m = matchMedia("(prefers-reduced-motion: reduce)").matches ? Math.round(u) : u,
      s = m * m * (3 - 2 * m),
      mix = (a, b) => a + (b - a) * s,
      // on a phone the globe fills the space between the menu and the title
      free = parts[0].firstElementChild.offsetTop - 84;
    const place = (k) => {
      if (!big && !k) return [0.5, (84 + free / 2) / h, -0.2, 0];
      if (!big) return [0.5, k === 2 ? 0.33 : 0.29, -0.2, 0];
      if (!k) return [0.725, 0.53, 0.12, 0.4];
      return k === 1 ? [0.7, 0.52, 0.3, 0.5] : [0.68, 0.5, 0.36, 0.56];
    };
    const size = (k) => {
      if (!big) return k ? Math.min(w * 0.46, h * 0.27) : Math.min(w * 0.44, free / 2);
      return k < 2 ? Math.min(w * 0.255, h * 0.42) : Math.min(w * 0.32, h * (k === 2 ? 0.5 : 0.6));
    };
    const lum = (k) => (k < 2 ? 1.35 : 1),
      to = place(n),
      p = place(i).map((v, j) => mix(v, to[j]));
    const v = {
      y: 0,
      h,
      a: SHAPES[i],
      b: SHAPES[n],
      m: i ? m : 0,
      prm: i ? 1 : s,
      mid: [p[0], p[1]],
      fade: [p[2], p[3]],
      unit: mix(size(i), size(n)),
      lum: (big ? 1.05 : 0.9) * mix(lum(i), lum(n)),
    };
    for (const e of this.b.querySelectorAll(".ln-tg")) {
      const g = +e.dataset.g,
        o = g === i ? 1 - (t - 0.1) / 0.12 : g === i + 1 ? (t - 0.84) / 0.1 : 0;
      pin(e, v, w, +e.dataset.x, +e.dataset.y, Math.min(1, Math.max(0, o)));
    }
    return [v];
  };
  render() {
    return (
      <div>
        <div style={{ position: "relative", zIndex: "2" }}>
          <Header active="" tone="night" />
        </div>
        <main id="content">
          <div className="q nt">
            <div
              className={`na${this.state.flat ? " ln-flat" : ""}`}
              ref={(e) => {
                if (e) this.b = e;
              }}
            >
              <div className="na-st" aria-hidden="true">
                <LearnField
                  shapes={[...new Set(SHAPES)]}
                  views={this.views}
                  onDead={() => this.setState({ flat: true })}
                />
                {PARTS.map((part, i) =>
                  part.tags.map(([text, x, y]) => (
                    <span key={text} className="ln-tg ln-u" data-g={i + 1} data-x={x} data-y={y}>
                      {text}
                    </span>
                  )),
                )}
              </div>
              <section className="na-ch na-top">
                <div>
                  <h1>Like Numerai, for Indian stocks.</h1>
                  <p className="lede">
                    Build a model, rank Indian stocks and see how you score. It is free, and you put
                    nothing at risk.
                  </p>
                  <div className="acts">
                    <a className="btn" href={REGISTER}>
                      Become a contributor
                    </a>
                    <a className="btn g" href="#compare">
                      Compare the two
                    </a>
                  </div>
                </div>
              </section>
              {PARTS.map((part) => (
                <section className="na-ch" key={part.title}>
                  <div>
                    <h2>{part.title}</h2>
                    <p className="lede">{part.line}</p>
                  </div>
                </section>
              ))}
            </div>
            <section className="na-s" id="compare">
              <h2>Side by side</h2>
              {/* the roles stay because the phone layout takes the table's own display away */}
              <table className="na-t" role="table" aria-label="IndiQuant and Numerai compared">
                <thead role="rowgroup">
                  <tr role="row">
                    <th scope="col" role="columnheader">
                      <span style={{ position: "absolute", clipPath: "inset(50%)" }}>What</span>
                    </th>
                    <th scope="col" role="columnheader">
                      IndiQuant
                    </th>
                    <th scope="col" role="columnheader">
                      Numerai
                    </th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {ROWS.map(([what, ours, theirs]) => (
                    <tr role="row" key={what}>
                      <th scope="row" role="rowheader">
                        {what}
                      </th>
                      <td role="cell" data-l="IndiQuant">
                        {ours}
                      </td>
                      <td role="cell" data-l="Numerai">
                        {theirs}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="na-fn">
                Numerai’s details come from{" "}
                <a href="https://docs.numer.ai/" target="_blank" rel="noreferrer">
                  its public documentation
                </a>
                , checked on {CHECKED}, and can change. IndiQuant is not connected with Numerai.
                Numerai and NMR belong to their owner.
              </p>
            </section>
            <section className="na-s">
              <h2>Which one is for you?</h2>
              <div className="na-p">
                {CHOOSE.map(([title, ...reasons]) => (
                  <div key={title}>
                    <h3>{title}</h3>
                    <ul>
                      {reasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
            <section className="na-s">
              <h2>Good to know</h2>
              <div className="na-q">
                {QUESTIONS.map(([q, a], i) => (
                  <details key={q} open={i === 0}>
                    <summary>{q}</summary>
                    <p>{a}</p>
                  </details>
                ))}
              </div>
            </section>
          </div>
          <ClosingBand title="See how you rank." cta2Text="Read the guides" cta2Href="/learn/" />
        </main>
        <Footer tone="film" />
      </div>
    );
  }
}
