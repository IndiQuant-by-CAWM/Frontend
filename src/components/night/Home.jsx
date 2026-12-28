import { Footer } from "./Footer";
import { Header } from "./Header";
import { Proof } from "./Proof";
import { SignalFilm } from "./SignalFilm";
import { Standing } from "./Standing";

export function Home() {
  return (
    <div>
      <div style={{ position: "relative", zIndex: "2" }}>
        <Header active="home" tone="clear" />
      </div>
      <main id="content">
        <SignalFilm />
        <Proof />
        <Standing />
      </main>
      <Footer tone="film" />
    </div>
  );
}
