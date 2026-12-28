import { createFileRoute } from "@tanstack/react-router";

import { Rankings } from "@/components/night/Rankings";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/leaderboard")({
  head: () =>
    pageHead({
      path: "/leaderboard",
      name: "Rankings",
      title: "How models are ranked | IndiQuant",
      description:
        "How IndiQuant ranks models: by the evidence in their whole scored record, once a model has 20 resolved rounds.",
    }),
  component: Rankings,
});
