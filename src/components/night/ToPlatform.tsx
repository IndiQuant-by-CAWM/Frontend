import { useEffect } from "react";

import { Footer } from "./Footer";
import { Header } from "./Header";
import { PageHero } from "./PageHero";

/**
 * Accounts live on the platform, so the old account addresses on this site send
 * people there. The button covers a slow or blocked redirect.
 */
export function ToPlatform({ url, action }: { url: string; action: string }) {
  useEffect(() => window.location.replace(url), [url]);
  return (
    <div>
      <div style={{ position: "relative", zIndex: 2 }}>
        <Header active="none" tone="night" />
      </div>
      <main id="content">
        <PageHero
          scene="none"
          title="This lives on the platform."
          cta1Text={action}
          cta1Href={url}
        />
      </main>
      <Footer tone="film" />
    </div>
  );
}
