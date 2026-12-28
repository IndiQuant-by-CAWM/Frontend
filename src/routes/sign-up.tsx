import { createFileRoute } from "@tanstack/react-router";

import { ToPlatform } from "@/components/night/ToPlatform";
import { PLATFORM_SIGNUP_URL } from "@/lib/platform";

export const Route = createFileRoute("/sign-up")({
  head: () => ({
    meta: [{ title: "Create an account: IndiQuant" }, { name: "robots", content: "noindex" }],
  }),
  component: () => <ToPlatform url={PLATFORM_SIGNUP_URL} action="Create an account" />,
});
