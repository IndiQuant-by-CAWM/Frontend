import { createFileRoute } from "@tanstack/react-router";

import { Investors } from "@/components/night/Investors";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/investors")({
  head: () =>
    pageHead({
      path: "/investors",
      name: "Investors",
      title: "Investors: how IndiQuant works and where it stands",
      description:
        "How many independent models of Indian equities become one signal, where IndiQuant stands today, and who to write to.",
    }),
  component: Investors,
});
