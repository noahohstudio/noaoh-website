import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Script from "next/script";
import { site } from "@/content/site";
import { EasterEggs } from "@/components/EasterEggs";
import { SelectionColor } from "@/components/SelectionColor";
import { Loader } from "@/components/Loader";
import { SiteRail } from "@/components/v2/nav/SiteRail";
import { SoonCursor } from "@/components/SoonCursor";
import { Cursor } from "@/components/Cursor";
import { railStudies } from "@/components/v2/nav/stage";
import { TypeScope } from "@/components/v2/type/TypeScope";
import stage from "@/components/v2/nav/Stage.module.css";
import { Scroll } from "@/components/Scroll";
import { World } from "@/components/world/World";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(`https://${site.domain}`),
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: {
    title: site.title,
    description: site.description,
    url: "/",
    siteName: site.name,
    type: "website",
  },
  // The link preview (app/opengraph-image.png, the lander as it opens; Nov 1, for sharing): a large card everywhere
  twitter: {
    card: "summary_large_image",
    title: site.title,
    description: site.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={geist.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* v2's display face for visitors: Neue Haas Grotesk Display Pro from Noah's Adobe Fonts web project "noaoh.com"
            (Nov 9), family "neue-haas-grotesk-display" (tokens.css, --font-display). On Noah's Mac the installed copy
            ("NHG Display", globals.css) comes first. */}
        <link rel="preconnect" href="https://use.typekit.net" crossOrigin="" />
        <link rel="preconnect" href="https://p.typekit.net" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-css-tags */}
        <link rel="stylesheet" href="https://use.typekit.net/igq6nlv.css" />
      </head>
      <body>
        {/* Runs before first paint so CSS can tell when JavaScript is available.
            Prototype: /?caps previews the whole page in capitals. */}
        <Script id="js-flag" strategy="beforeInteractive">
          {`document.documentElement.classList.add('js');if(new URLSearchParams(location.search).has('caps'))document.documentElement.classList.add('caps')`}
        </Script>
        {/* The opening, the sound and the view toggle (World.tsx), live since Dec 11 */}
        <World />
        <Loader />
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {/* v2 since Nov 11 (Noah: "v2 replaces the site"): its six text styles everywhere (TypeScope.tsx), and the page
            held through each of the rail's jumps (Stage.module.css) */}
        <TypeScope>
          <div className={stage.stage}>{children}</div>
        </TypeScope>
        <Scroll />
        <EasterEggs />
        <SelectionColor />
        <SiteRail studies={railStudies} />
        <SoonCursor />
        <Cursor />
      </body>
    </html>
  );
}
