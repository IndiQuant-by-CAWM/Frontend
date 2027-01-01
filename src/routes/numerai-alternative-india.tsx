import { createFileRoute } from "@tanstack/react-router";

import { NumeraiAlternative } from "@/components/night/NumeraiAlternative";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/numerai-alternative-india")({
  head: () =>
    pageHead({
      path: "/numerai-alternative-india",
      name: "Numerai alternative in India",
      title: "Numerai alternative in India: free, no staking | IndiQuant",
      description:
        "Looking for a Numerai-style tournament for Indian stocks? Build a model on NSE data, send your ranking and get scored. Free, with no token and no deposit.",
    }),
  component: () => <NumeraiAlternative />,
});
