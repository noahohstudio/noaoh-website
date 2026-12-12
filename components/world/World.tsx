import { NameIntro } from "@/components/opening/NameIntro";
import { readComposition } from "@/components/opening/composition";
import { Sound } from "@/components/sound/Sound";
import { ViewToggle } from "@/components/views/ViewToggle";
import { Preload } from "./Preload";

/*
  The site's world (Noah, Dec 8, after zirui.ca and roydenso.com), live since Dec 11 (Noah: "Yes, bring them to the
  live site"): the opening, the work flickering past and then the name, as each page loads (NameIntro.tsx, in place of
  the loader, Loader.tsx); the sound, with its mute top right (Sound.tsx, after franceszhao.ca); and the home page's
  view toggle, casual or library (ViewToggle.tsx); and each page's pictures, loaded ahead (Preload.tsx).

  Not in a frame, so a page shown inside another (a link preview) stays quiet and still.
*/

// Runs as the page is read, before it's drawn, so neither the loader nor the casual view flashes in first. data-sound
// says the sound is on the page, data-views the view toggle, data-view the view kept for this tab, data-intro the opening
const WORLD = `(()=>{try{if(self!==top||location.pathname.startsWith("/desk"))return;const h=document.documentElement;h.dataset.sound="";h.dataset.views="";try{const v=sessionStorage.getItem("noaoh:view");if(v)h.dataset.view=v==="table"?"library":v}catch{}if(!location.pathname.startsWith("/workshop"))h.dataset.intro="name"}catch{}})()`;

export function World() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: WORLD }} />
      <ViewToggle />
      <Sound />
      <NameIntro {...readComposition()} />
      <Preload />
    </>
  );
}
