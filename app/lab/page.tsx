import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { labOpen } from "@/content/site";
import { Nav } from "@/components/Nav";
import { LabD } from "@/components/v2/lab/LabD";

export const metadata: Metadata = { title: "Lab" };

// The lab, on the opening's grid since Dec 11 (components/v2/lab/LabD.tsx; Noah: "let's fix the lab so that it reflects
// our intro animation and again has that panning effect or that zooming effect when you move your cursor. Let's also
// make sure the lab doesn't have a footer and it's just the entire viewport itself"): the nav and one screen of the
// lab, no footer. From Nov 11 it was v2's still grid, each piece opened one at a time over the page
// (components/v2/lab/LabC.tsx, unused now); the lab before that is components/Lab.tsx, unused too.
export default function LabPage() {
  if (!labOpen) redirect("/"); // until it has a real piece (content/site.ts)
  return (
    <>
      <Nav current="lab" />
      <main id="main">
        <LabD />
      </main>
    </>
  );
}
