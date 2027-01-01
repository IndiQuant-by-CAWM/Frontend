import { ClosingBand } from "./ClosingBand";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { PageHero } from "./PageHero";

export function FAQ() {
  return (
    <div>
      <div style={{ position: "relative", zIndex: "2" }}>
        <Header active="faq" tone="night" />
      </div>
      <main id="content">
        <PageHero scene="none" title="Questions, answered plainly." />
        <div className="q nt">
          <div className="in sec fw">
            <section className="fq two">
              <h2>IndiQuant</h2>
              <div>
                <details open>
                  <summary>What is IndiQuant?</summary>
                  <p>
                    A research platform for Indian equities. Contributors build models on NSE data
                    with no tickers shown, each submission is scored on what the market did, and the
                    signals that hold up are combined into one. It is evaluated on paper; nothing is
                    traded live.
                  </p>
                </details>
                <details>
                  <summary>How is it different from Numerai?</summary>
                  <p>
                    The idea is similar. We cover Indian stocks only, and there is no token to
                    stake. <a href="/numerai-alternative-india/">See the two side by side</a>.
                  </p>
                </details>
                <details>
                  <summary>Why Indian equities?</summary>
                  <p>
                    It is the market the team knows best, and Indian trading costs are built into
                    the evaluation from the start.
                  </p>
                </details>
                <details>
                  <summary>Is any of this investment advice?</summary>
                  <p>
                    No. Contributors never place trades, and no one is offered an allocation or a
                    return.
                  </p>
                </details>
              </div>
            </section>
            <section className="fq two">
              <h2>Contributing</h2>
              <div>
                <details open>
                  <summary>How do I get started?</summary>
                  <p>
                    Register, sign in, name a model on your account page, download the round and
                    upload one prediction per name before 09:00 IST.
                  </p>
                </details>
                <details>
                  <summary>Who can contribute?</summary>
                  <p>Anyone who wants to model markets. Your background is not assessed.</p>
                </details>
                <details>
                  <summary>Does it cost anything?</summary>
                  <p>No fee and no deposit. You bring the ideas and the compute.</p>
                </details>
                <details>
                  <summary>Do I keep my work?</summary>
                  <p>
                    Yes. You license the submitted signal to IndiQuant Inc., not the model behind
                    it.
                  </p>
                </details>
              </div>
            </section>
            <section className="fq two">
              <h2>Scores and grants</h2>
              <div>
                <details open>
                  <summary>How am I scored?</summary>
                  <p>
                    Each round is scored after 20 trading sessions, on CORR, the rank correlation
                    with the realised return, and MMC, what your model adds beyond the published
                    aggregate. Both come with a standard error.
                  </p>
                </details>
                <details>
                  <summary>How are contributors rewarded?</summary>
                  <p>
                    No grant has been paid yet. What you earn now is standing: your scores, your
                    rank and your record. A company-funded research-grant programme is planned and
                    with counsel. When it runs, grants are discretionary, India-resident only in the
                    first phase, and never need a fee or deposit.
                  </p>
                </details>
              </div>
            </section>
          </div>
        </div>
        <ClosingBand
          title="Still have a question?"
          body="Write to support@indiquantresearch.in."
          cta1Text="Write to us"
          cta1Href="mailto:support@indiquantresearch.in"
        />
      </main>
      <Footer tone="film" />
    </div>
  );
}
