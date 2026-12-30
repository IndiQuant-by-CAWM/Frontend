import { ClosingBand } from "./ClosingBand";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { ModelThread } from "./ModelThread";

export function Contributors() {
  return (
    <div>
      <div style={{ position: "relative", zIndex: "2" }}>
        <Header active="contributors" tone="night" />
      </div>
      <main id="content">
        <ModelThread />
        <ClosingBand
          title="If it scores, it belongs in the signal."
          body="Questions about taking part? Write to support@indiquantresearch.in."
          cta1Text="Create your account"
          cta2Text="Write to us"
          cta2Href="mailto:support@indiquantresearch.in"
        />
      </main>
      <Footer tone="film" />
    </div>
  );
}
