import { createFileRoute } from "@tanstack/react-router";

import { Home } from "@/components/night/Home";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead({
      path: "/",
      title: "IndiQuant: a quant research tournament for Indian equities",
      description:
        "IndiQuant combines independent models of Indian equities into one signal for financial firms. Every model is scored on what the market did next.",
    }),
  component: Home,
});
