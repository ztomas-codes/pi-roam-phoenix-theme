import { useEffect } from "react";

// Keep the native sheet, including focus management, role checks and nested dialogs.
export function SharePosition() {
  useEffect(() => {
    let clear = () => {};
    function clicked(event: MouseEvent) {
      const anchor = event.target instanceof Element
        ? event.target.closest<HTMLElement>("[data-main-foot] :is([data-coding-here], [data-sessions-location], [data-sessions-where])") : null;
      if (!anchor || !matchMedia("(min-width: 48rem)").matches) return;
      clear();
      const location = anchor.hasAttribute("data-sessions-location");
      const readOnly = anchor.hasAttribute("data-sessions-where");
      const selector = readOnly ? "[data-sessions-where-popup]" : location ? "[data-command-menu]" : '[data-sheet-frame="modal"]';
      const existing = new Set(document.querySelectorAll(selector));
      let popup: HTMLElement | undefined;
      let timer = 0;
      function place() {
        if (!popup) return;
        if (!popup.isConnected || !anchor?.isConnected) return clear();
        const rect = anchor.getBoundingClientRect();
        const above = rect.top >= 245;
        const space = above ? rect.top : innerHeight - rect.bottom;
        const right = Math.max(12, Math.min(innerWidth - rect.right, innerWidth - popup.offsetWidth - 12));
        popup.style.setProperty("--pc-share-right", right+"px");
        popup.style.setProperty("--pc-share-room", Math.max(0, space - 22)+"px");
        popup.style.setProperty("--pc-share-top", above ? "auto" : rect.bottom+10+"px");
        popup.style.setProperty("--pc-share-bottom", above ? innerHeight-rect.top+10+"px" : "auto");
      }
      // Keep native labels intact. Only offer a tooltip for clipped text.
      function reveal(event: Event) {
        if (!(event.target instanceof Element)) return;
        const label = event.target.closest<HTMLElement>(
          "[data-command-label], [data-command-hint], [data-sessions-where-folder], [data-pc-where] li > :first-child > :last-child > span, [data-things-share-row] > :nth-child(2), [data-things-share-row] > :last-child > span"
        );
        if (!label || (label.hasAttribute("title") && !label.hasAttribute("data-pc-tip"))) return;
        if (label.scrollWidth > label.clientWidth) {
          label.title = label.textContent?.trim() ?? "";
          label.dataset.pcTip = "";
        } else {
          label.removeAttribute("title");
          delete label.dataset.pcTip;
        }
      }
      const resize = new ResizeObserver(place);
      const watch = new MutationObserver(() => {
        if (popup) {
          if (!popup.isConnected || !anchor.isConnected) clear();
          return;
        }
        popup = Array.from(document.querySelectorAll<HTMLElement>(selector)).find(el =>
          !existing.has(el) && (readOnly || location || el.querySelector("[data-things-share-list], [data-things-share-actions]")));
        if (!popup) return;
        window.clearTimeout(timer);
        popup.addEventListener("mouseover", reveal);
        if (readOnly) { popup.dataset.pcWhere = ""; return; }
        if (location) popup.dataset.pcLocation = "";
        else popup.dataset.pcShare = "";
        place();
        resize.observe(anchor);
        window.addEventListener("resize",place);
        document.addEventListener("scroll",place,true);
      });
      clear = () => {
        watch.disconnect();
        resize.disconnect();
        window.clearTimeout(timer);
        window.removeEventListener("resize",place);
        document.removeEventListener("scroll",place,true);
        if (popup) {
          popup.removeEventListener("mouseover", reveal);
          popup.querySelectorAll("[data-pc-tip]").forEach(el => {
            el.removeAttribute("title");
            el.removeAttribute("data-pc-tip");
          });
          delete popup.dataset.pcShare;
          delete popup.dataset.pcLocation;
          delete popup.dataset.pcWhere;
          for (const key of ["right","room","top","bottom"]) popup.style.removeProperty("--pc-share-"+key);
        }
        clear = () => {};
      };
      watch.observe(document.body,{childList:true,subtree:true});
      timer = window.setTimeout(clear, 3500);
    }
    document.addEventListener("click",clicked,true);
    return () => { document.removeEventListener("click",clicked,true); clear(); };
  },[]);
  return null;
}
