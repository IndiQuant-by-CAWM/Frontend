import { createFileRoute } from "@tanstack/react-router";

import { Careers } from "@/components/night/Careers";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/careers")({
  head: () =>
    pageHead({
      path: "/careers",
      name: "Careers",
      title: "Careers at IndiQuant",
      description:
        "IndiQuant has no open roles right now. The way in today is to contribute a model.",
    }),
  component: Careers,
});
