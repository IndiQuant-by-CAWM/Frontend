import { createFileRoute } from "@tanstack/react-router";

import { Home } from "@/components/night/Home";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead({
      path: "/",
      title: "IndiQuant: one signal from many independent models",
      description:
        "IndiQuant combines independent models of Indian equities into one signal for financial firms. Researchers work on anonymised NSE data and every model is scored on what the market did.",
    }),
  component: Home,
});
