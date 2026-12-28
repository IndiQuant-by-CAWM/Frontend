import { createFileRoute } from "@tanstack/react-router";

import { Contributors } from "@/components/night/Contributors";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/contributors")({
  head: () =>
    pageHead({
      path: "/contributors",
      title: "For contributors: IndiQuant",
      description:
        "Build a model your own way on anonymised NSE data. Free to join, no deposit. Your code, features and method stay yours.",
    }),
  component: Contributors,
});
