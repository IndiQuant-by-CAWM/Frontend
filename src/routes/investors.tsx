import { createFileRoute } from "@tanstack/react-router";

import { Investors } from "@/components/night/Investors";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/investors")({
  head: () =>
    pageHead({
      path: "/investors",
      title: "Investors: IndiQuant",
      description:
        "How many independent models become one signal, where IndiQuant stands today, and who to write to.",
    }),
  component: Investors,
});
