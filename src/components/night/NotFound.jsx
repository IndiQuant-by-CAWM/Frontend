import { Footer } from "./Footer";
import { Header } from "./Header";
import { PageHero } from "./PageHero";

export function NotFound() {
  return (
    <div>
      <div style={{ position: "relative", zIndex: "2" }}>
        <Header active="none" tone="night" />
      </div>
      <main id="content">
        <PageHero
          scene="2.5"
          title="That page isn’t here."
          body="It may have moved when the platform joined this site."
          cta1Text="Go to the home page"
          cta1Href="/"
          cta2Text="Go to your desk"
          cta2Href="https://platform.indiquantresearch.in/dashboard"
        />
      </main>
      <Footer tone="film" />
    </div>
  );
}
