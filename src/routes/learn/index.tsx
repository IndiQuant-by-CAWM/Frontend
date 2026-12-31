import { createFileRoute } from "@tanstack/react-router";

import { Learn } from "@/components/night/Learn";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/learn/")({
  head: () =>
    pageHead({
      path: "/learn",
      name: "Learn",
      title: "Learn quant modelling: six short, plain guides | IndiQuant",
      description:
        "Six short guides to scoring, feature exposure, MMC, turnover, tail weighting and dispersion. Plain English, with examples you can move and Python code.",
    }),
  component: () => <Learn />,
});
