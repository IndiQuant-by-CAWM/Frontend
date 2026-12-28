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
          cta1Text="Create your account"
          cta2Text="Talk to us"
          cta2Href="/contact/"
        />
      </main>
      <Footer tone="film" />
    </div>
  );
}
