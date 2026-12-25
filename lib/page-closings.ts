export type ClosingPage = "home" | "about" | "gallery" | "contact" | "journal";

export type PageClosingText = {
  title: string;
  label: string;
  /** Fixed here on purpose: the dashboard edits text only, so a typing mistake cannot break the button. */
  href: string;
  /** Background of the page above, so the sky starts without a line. */
  ground: "porcelain" | "cream";
};

export const PAGE_CLOSINGS: Record<ClosingPage, PageClosingText> = {
  home: { title: "Stay in a private villa in Bali.", label: "See all villas", href: "/villas", ground: "porcelain" },
  about: { title: "Find the home that feels right.", label: "Book now", href: "/villas", ground: "porcelain" },
  gallery: { title: "Stay in one of these homes.", label: "See all villas", href: "/villas", ground: "porcelain" },
  contact: { title: "Ready to choose your villa?", label: "See all villas", href: "/villas", ground: "porcelain" },
  journal: { title: "Plan your own stay in Bali.", label: "See all villas", href: "/villas", ground: "cream" },
};

export const closingKeys = (page: ClosingPage): [string, string] => [`closing.${page}_title`, `closing.${page}_label`];

const clean = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** Site settings first, then text the page saved earlier (About), then the default. */
export function resolveClosing(
  page: ClosingPage,
  settings: Record<string, unknown> | null,
  saved?: { title?: unknown; label?: unknown },
): PageClosingText {
  const defaults = PAGE_CLOSINGS[page];
  const [titleKey, labelKey] = closingKeys(page);
  return {
    ...defaults,
    title: clean(settings?.[titleKey]) || clean(saved?.title) || defaults.title,
    label: clean(settings?.[labelKey]) || clean(saved?.label) || defaults.label,
  };
}
