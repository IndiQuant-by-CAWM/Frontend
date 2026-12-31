import { createFileRoute } from "@tanstack/react-router";

import { FAQ } from "@/components/night/FAQ";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/faq")({
  head: () =>
    pageHead({
      path: "/faq",
      name: "FAQ",
      title: "FAQ: joining, scoring and research grants | IndiQuant",
      description:
        "Plain answers about the IndiQuant tournament: who can join, how rounds and scoring work, who owns your work, and research grants.",
    }),
  component: FAQ,
});
