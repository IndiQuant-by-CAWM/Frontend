import { createFileRoute, notFound } from "@tanstack/react-router";

import { LearnGuide } from "@/components/night/LearnGuide";
import { GUIDES } from "@/components/night/learnGuides";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/learn/$slug")({
  loader: ({ params }) => {
    if (!GUIDES.some((g) => g.slug === params.slug)) throw notFound();
  },
  head: ({ params }) => {
    const guide = GUIDES.find((g) => g.slug === params.slug);
    if (!guide) return {};
    return pageHead({
      path: `/learn/${guide.slug}`,
      name: guide.title,
      parent: { name: "Learn", path: "/learn" },
      title: guide.seoTitle,
      description: guide.seoText,
    });
  },
  component: function Guide() {
    return <LearnGuide slug={Route.useParams().slug} />;
  },
});
