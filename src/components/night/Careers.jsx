import { ClosingBand } from "./ClosingBand";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { PageHero } from "./PageHero";

export function Careers() {
  return (
    <div>
      <div style={{ position: "relative", zIndex: "2" }}>
        <Header active="careers" tone="night" />
      </div>
      <main id="content">
        <PageHero
          scene="1.5"
          title="No open roles right now."
          body="When that changes, each role will be listed here with a team, a location and a way to apply."
        />
        <div className="q nt">
          <section className="in sec two">
            <h2>The way in today is to contribute.</h2>
            <div className="f">
              <p className="lede">
                Build a model, submit predictions, and your scores become a public record. It is how
                we get to know people’s work before their CV.
              </p>
              <div className="acts">
                <a className="btn" href="https://platform.indiquantresearch.in/register">
                  Become a contributor
                </a>
                <a className="btn g" href="/contributors/">
                  How it works for contributors
                </a>
              </div>
            </div>
          </section>
        </div>
        <ClosingBand
          title="Want to work on this anyway?"
          body="Write to careers@indiquantresearch.in. We reply to everyone, including when the answer is no."
          cta1Text="Write to us"
          cta1Href="mailto:careers@indiquantresearch.in"
        />
      </main>
      <Footer tone="film" />
    </div>
  );
}
