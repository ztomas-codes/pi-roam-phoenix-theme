import { homePath, useLinkHref } from "@earendil-works/pi-roam/v1/web";
import { useLayoutEffect, useRef } from "react";

export function RailHome() {
  const href = useLinkHref();
  const link = useRef<HTMLAnchorElement>(null);
  useLayoutEffect(() => {
    const rail = link.current?.closest("[data-coding-rail]");
    if (!rail) return;
    // The Threads plugin remembers the last tab separately on each device.
    const selectThreads = () => {
      const first = rail.querySelector<HTMLButtonElement>('[class*="_threads_tabs"] [role="tab"]');
      if (first?.getAttribute("aria-selected") === "false") first.click();
    };
    const observer = new MutationObserver(selectThreads);
    observer.observe(rail, {subtree:true, attributes:true, attributeFilter:["aria-selected"]});
    selectThreads();
    return () => observer.disconnect();
  }, []);
  return <><a ref={link} data-pc-home="" aria-label="Home" title="Home" href={href(homePath([]))}>
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M3 10 12 3l9 7v11h-6v-7H9v7H3Z"/>
    </svg>
  </a><h2 data-pc-threads="">Threads</h2></>;
}
