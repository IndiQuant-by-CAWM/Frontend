import { createFileRoute } from "@tanstack/react-router";

import { Contact } from "@/components/night/Contact";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () =>
    pageHead({
      path: "/contact",
      name: "Contact",
      title: "Contact IndiQuant",
      description:
        "Write to IndiQuant about contributing, investing, careers or press. Registered office in Newark, Delaware; India office in Navi Mumbai.",
    }),
  component: () => <Contact />,
});
