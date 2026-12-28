import { ClosingBand } from "./ClosingBand";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { PageHero } from "./PageHero";

export function About() {
  return (
    <div>
      <div style={{ position: "relative", zIndex: "2" }}>
        <Header active="about" tone="night" />
      </div>
      <main id="content">
        <PageHero scene="1" title="One desk runs out of ideas. Many don’t." />
        <div className="q nt" style={{ position: "relative", background: "none" }}>
          <section className="in sec two">
            <h2>Why we exist.</h2>
            <div className="why lede">
              <p>A single research team tends to find the same kind of signal again and again.</p>
              <p>
                People with other ideas are spread across universities, companies and bedrooms. Most
                never get a fair test against a real market.
              </p>
              <p>IndiQuant is that test. The models that hold up are combined into one signal.</p>
            </div>
          </section>
          <section className="mist">
            <div className="in sec three">
              <div>
                <h3>Measured, not claimed</h3>
                <p>Scores come with standard errors.</p>
              </div>
              <div>
                <h3>Anonymised by default</h3>
                <p>No tickers, no company names, no market timestamps.</p>
              </div>
              <div>
                <h3>One market</h3>
                <p>NSE equities, with Indian trading costs priced in.</p>
              </div>
            </div>
          </section>
          <section className="in sec two">
            <h2>So far.</h2>
            <dl className="rows r2">
              <div>
                <dt>
                  <h3>August 2026</h3>
                </dt>
                <dd className="mute">
                  An hourly pilot ran on paper, then gave way to the daily round.
                </dd>
              </div>
              <div>
                <dt>
                  <h3>21 September 2026</h3>
                </dt>
                <dd className="mute">Core rounds began, one per NSE session.</dd>
              </div>
              <div>
                <dt>
                  <h3>Next</h3>
                </dt>
                <dd className="mute">Paper evaluation of the aggregate signal.</dd>
              </div>
            </dl>
          </section>
        </div>
        <ClosingBand title="Come and test an idea." cta2Text="Talk to us" cta2Href="/contact/" />
      </main>
      <Footer tone="film" />
    </div>
  );
}
