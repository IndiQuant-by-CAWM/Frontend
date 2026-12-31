import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { type ReactNode } from "react";

import nightCss from "../components/night/night.css?url";
import { NotFound } from "@/components/night/NotFound";
import { CONTACT_EMAIL } from "@/lib/contact";
import { HQ, INDIA_OFFICE } from "@/lib/entities";
import { OG_IMAGE_ALT, OG_IMAGE_URL, SITE_NAME, SITE_URL } from "@/lib/seo";

/**
 * Organization + WebSite structured data. Only facts the code already states:
 * the legal name and registered office from lib/entities.ts, the Indian
 * subsidiary and its CIN, and the public contact address.
 */
const STRUCTURED_DATA = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    legalName: HQ.name,
    description:
      "IndiQuant combines independent models of Indian equities into one signal for financial firms.",
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/icon-512.png`,
    email: CONTACT_EMAIL,
    sameAs: ["https://www.f6s.com/company/indiquant"],
    address: {
      "@type": "PostalAddress",
      streetAddress: HQ.lines[0],
      addressLocality: "Newark",
      addressRegion: "Delaware",
      postalCode: "19702",
      addressCountry: "US",
    },
    subOrganization: {
      "@type": "Organization",
      legalName: INDIA_OFFICE.name,
      identifier: {
        "@type": "PropertyValue",
        propertyID: "CIN",
        value: INDIA_OFFICE.cin,
      },
      address: {
        "@type": "PostalAddress",
        addressLocality: "Navi Mumbai",
        addressRegion: "Maharashtra",
        addressCountry: "IN",
      },
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: `${SITE_URL}/`,
  },
];

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="q nt" style={{ minHeight: "100vh" }}>
      <main className="in sec">
        <h1 style={{ fontSize: 44 }}>This page did not load.</h1>
        <p className="lede" style={{ margin: "20px 0 28px" }}>
          Something went wrong on our side. Try again, or go to the home page.
        </p>
        <div className="acts">
          <button
            type="button"
            className="btn"
            onClick={() => {
              router.invalidate();
              reset();
            }}
          >
            Try again
          </button>
          <a className="btn g" href="/">
            Go to the home page
          </a>
        </div>
      </main>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      // Fallbacks only: every indexable route sets its own title, description,
      // canonical and social text through pageHead() in lib/seo.ts.
      { title: "IndiQuant: one signal from many independent models" },
      {
        name: "description",
        content:
          "IndiQuant combines independent models of Indian equities into one signal for financial firms.",
      },
      { name: "theme-color", content: "#030d0a" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:locale", content: "en_IN" },
      { property: "og:image", content: OG_IMAGE_URL },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: OG_IMAGE_ALT },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: OG_IMAGE_URL },
      { name: "twitter:image:alt", content: OG_IMAGE_ALT },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: nightCss },
      { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(STRUCTURED_DATA),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: ErrorComponent,
});

/**
 * The font's stylesheet is added by script because a plain link holds back the first paint:
 * on a network where Google Fonts hangs, the page stayed blank.
 */
const FONT = `var l=document.createElement("link");l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family=Anek+Latin:wdth,wght@75..125,300..800&display=swap";document.head.appendChild(l)`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: FONT }} />
      </head>
      <body>
        <a className="skip" href="#content">
          Skip to content
        </a>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}
