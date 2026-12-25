import ClosingLandscape from "./ClosingLandscape";
import Footer from "./Footer";
import { getCmsSettings } from "@/lib/cms";
import { closingKeys, resolveClosing, type ClosingPage, type PageClosingText } from "@/lib/page-closings";

/** Ends a page with the Bali landscape, its own call to action and the footer. Use it in place of <Footer />. */
export default async function PageClosing({ page, saved, ground }: {
  page: ClosingPage;
  saved?: { title?: unknown; label?: unknown };
  /** Set it when the section above has another background than the page's usual one. */
  ground?: PageClosingText["ground"];
}) {
  const closing = resolveClosing(page, await getCmsSettings(closingKeys(page)), saved);
  return (
    <ClosingLandscape title={closing.title} buttonLabel={closing.label} href={closing.href} ground={ground ?? closing.ground}>
      <Footer />
    </ClosingLandscape>
  );
}
