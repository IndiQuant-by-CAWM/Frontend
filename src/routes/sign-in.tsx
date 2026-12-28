import { createFileRoute } from "@tanstack/react-router";

import { ToPlatform } from "@/components/night/ToPlatform";
import { PLATFORM_SIGNIN_URL } from "@/lib/platform";

export const Route = createFileRoute("/sign-in")({
  head: () => ({ meta: [{ title: "Sign in: IndiQuant" }, { name: "robots", content: "noindex" }] }),
  component: () => <ToPlatform url={PLATFORM_SIGNIN_URL} action="Sign in" />,
});
