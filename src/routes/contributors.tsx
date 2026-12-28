import { createFileRoute } from "@tanstack/react-router";

import { Contributors } from "@/components/night/Contributors";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/contributors")({
  head: () =>
    pageHead({
      path: "/contributors",
      name: "Contributors",
      title: "Contribute a model: Indian equities tournament | IndiQuant",
      description:
        "Build a model your own way on NSE data with no tickers shown. Free to join, no deposit. Your code, features and method stay yours.",
    }),
  component: Contributors,
});
