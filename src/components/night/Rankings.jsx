import { ClosingBand } from "./ClosingBand";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { RankStory } from "./RankStory";

export function Rankings() {
  return (
    <div>
      <div style={{ position: "relative", zIndex: "2" }}>
        <Header active="rankings" tone="night" />
      </div>
      <main id="content">
        <RankStory />
        <ClosingBand
          title="Twenty rounds to join the board."
          cta2Text="How scoring works"
          cta2Href="/how-it-works/"
        />
      </main>
      <Footer tone="film" />
    </div>
  );
}
