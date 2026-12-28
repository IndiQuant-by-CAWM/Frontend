import { createFileRoute } from "@tanstack/react-router";

import { FAQ } from "@/components/night/FAQ";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/faq")({
  head: () =>
    pageHead({
      path: "/faq",
      name: "FAQ",
      title: "FAQ: joining, scoring and grants | IndiQuant",
      description:
        "Plain answers about IndiQuant: joining, rounds, scoring, ownership of your work, and research grants.",
    }),
  component: FAQ,
});
