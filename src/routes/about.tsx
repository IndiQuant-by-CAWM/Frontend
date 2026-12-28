import { createFileRoute } from "@tanstack/react-router";

import { About } from "@/components/night/About";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () =>
    pageHead({
      path: "/about",
      name: "About",
      title: "About IndiQuant: a fair test for market models",
      description:
        "Why IndiQuant exists: a fair test for models of Indian equities, whoever built them, combined into one signal.",
    }),
  component: About,
});
