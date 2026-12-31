import { createFileRoute } from "@tanstack/react-router";

import { HowItWorks } from "@/components/night/HowItWorks";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/how-it-works")({
  head: () =>
    pageHead({
      path: "/how-it-works",
      name: "How it works",
      title: "How the quant tournament works, step by step | IndiQuant",
      description:
        "Download the data, rank every name and submit before 09:00 IST. Your model is scored on what the market does over the next 20 sessions.",
    }),
  component: HowItWorks,
});
