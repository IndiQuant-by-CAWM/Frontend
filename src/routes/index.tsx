import { createFileRoute } from "@tanstack/react-router";

import { Home } from "@/components/night/Home";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead({
      path: "/",
      title: "IndiQuant: signal aggregator for Indian equities",
      description:
        "IndiQuant runs a free quant research tournament for Indian equities and combines the models into one signal. Every model is scored on what the market did next.",
    }),
  component: Home,
});
