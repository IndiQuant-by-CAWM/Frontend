import { createFileRoute } from "@tanstack/react-router";

import { ToPlatform } from "@/components/night/ToPlatform";
import { PLATFORM_URL } from "@/lib/platform";

export const Route = createFileRoute("/tournaments/")({
  head: () => ({
    meta: [{ title: "Tournaments: IndiQuant" }, { name: "robots", content: "noindex" }],
  }),
  component: () => <ToPlatform url={PLATFORM_URL} action="Open the platform" />,
});
