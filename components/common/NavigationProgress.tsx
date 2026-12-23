"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const EVENT = "summerhouses:navigate";

/** For `router.push` calls; link clicks are noticed on their own. */
export function announceNavigation(href: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: href }));
}

/** A thin line at the top while the next page is being prepared, so a tap never looks ignored. */
export default function NavigationProgress() {
  return <Suspense fallback={null}><Progress /></Suspense>;
}

function Progress() {
  const here = `${usePathname()}?${useSearchParams()}`;
  const [from, setFrom] = useState<string | null>(null);

  useEffect(() => {
    const start = (href: string) => {
      const next = new URL(href, location.href);
      if (next.origin !== location.origin || next.pathname + next.search === location.pathname + location.search) return;
      setFrom(here);
    };
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (link && !link.target && !link.hasAttribute("download")) start(link.href);
    };
    const onAnnounce = (event: Event) => start((event as CustomEvent<string>).detail);
    document.addEventListener("click", onClick, true);
    window.addEventListener(EVENT, onAnnounce);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener(EVENT, onAnnounce);
    };
  }, [here]);

  // Landed. Without this, Back within the timeout below would match `from` again and bring the line back.
  useEffect(() => setFrom(null), [here]);

  // A navigation that never lands (offline, cancelled) must not leave the line behind.
  useEffect(() => {
    if (from === null) return;
    const timer = window.setTimeout(() => setFrom(null), 12_000);
    return () => window.clearTimeout(timer);
  }, [from]);

  return from === here ? <div className="navigation-progress" aria-hidden="true" /> : null;
}
