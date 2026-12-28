import { createFileRoute } from "@tanstack/react-router";

import { HowItWorks } from "@/components/night/HowItWorks";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/how-it-works")({
  head: () =>
    pageHead({
      path: "/how-it-works",
      name: "How it works",
      title: "How the stock-ranking tournament works | IndiQuant",
      description:
        "How a round runs: download the data, rank every name, submit before 09:00 IST, and be scored on what the market does over the next 20 sessions.",
    }),
  component: HowItWorks,
});
