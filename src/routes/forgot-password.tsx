import { createFileRoute } from "@tanstack/react-router";

import { ToPlatform } from "@/components/night/ToPlatform";
import { PLATFORM_RESET_URL } from "@/lib/platform";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [{ title: "Reset your password: IndiQuant" }, { name: "robots", content: "noindex" }],
  }),
  component: () => <ToPlatform url={PLATFORM_RESET_URL} action="Reset your password" />,
});
