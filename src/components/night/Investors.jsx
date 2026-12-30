import { ClosingBand } from "./ClosingBand";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { SignalPath } from "./SignalPath";

export function Investors() {
  return (
    <div>
      <div style={{ position: "relative", zIndex: "2" }}>
        <Header active="investors" tone="night" />
      </div>
      <main id="content">
        <SignalPath />
        <ClosingBand
          title="Follow our progress."
          body="Investors and partners can write to investors@indiquantresearch.in."
          cta1Text="Talk to us"
          cta1Href="mailto:investors@indiquantresearch.in"
          note="This page is information about a company in formation. It is not an offer of securities, not investment advice, and no return is promised or implied."
        />
      </main>
      <Footer tone="film" />
    </div>
  );
}
