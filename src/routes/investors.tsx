import { createFileRoute } from "@tanstack/react-router";

import { Investors } from "@/components/night/Investors";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/investors")({
  head: () =>
    pageHead({
      path: "/investors",
      name: "Investors",
      title: "Investors: a signal aggregator for Indian equities | IndiQuant",
      description:
        "How many independent models become one signal, where IndiQuant stands today, and who to write to.",
    }),
  component: Investors,
});
