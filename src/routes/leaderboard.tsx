import { createFileRoute } from "@tanstack/react-router";

import { Rankings } from "@/components/night/Rankings";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/leaderboard")({
  head: () =>
    pageHead({
      path: "/leaderboard",
      name: "Rankings",
      title: "Rankings: how models earn a place | IndiQuant",
      description:
        "How IndiQuant ranks models: on the evidence in their whole scored record, once a model has 20 resolved rounds.",
    }),
  component: Rankings,
});
