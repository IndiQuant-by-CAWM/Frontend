import { ClosingBand } from "./ClosingBand";
import { FileCheck } from "./FileCheck";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { RankTry } from "./RankTry";
import { RoundStory } from "./RoundStory";
import { ScorePlane } from "./ScorePlane";

export function HowItWorks() {
  return (
    <div>
      <div style={{ position: "relative", zIndex: "2" }}>
        <Header active="how" tone="night" />
      </div>
      <main id="content">
        <RoundStory />
        <RankTry />
        <ScorePlane />
        <FileCheck />
        <ClosingBand title="Miss a round, lose nothing." cta2Text="Read the FAQ" />
      </main>
      <Footer tone="film" />
    </div>
  );
}
