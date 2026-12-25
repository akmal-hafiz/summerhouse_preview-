import type { ComponentProps } from "react";
import Navbar from "@/components/common/Navbar";
import Hero from "@/components/home/Hero";

type HeroProps = NonNullable<ComponentProps<typeof Hero>>;
import PageClosing from "@/components/common/PageClosing";
import ExploreBaliSection from "@/components/sections/ExploreBaliSection";
import SignatureVillaSpotlight from "@/components/home/SignatureVillaSpotlight";
import StayStylesShowcase from "@/components/home/StayStylesShowcase";
import WhyStaySection, { type WhyStayContent } from "@/components/home/WhyStaySection";

export const dynamic = "force-dynamic";
export const metadata = { alternates: { canonical: "/" } };
import GuestStoriesSection from "@/components/testimonials/GuestStoriesSection";
import {
  getCmsSection,
} from "@/lib/cms";
import {
  getHomepageBaliCollections,
  getHomepageSignatureVilla,
  getHomepageStayGroups,
} from "@/lib/lodgify";

/** Whether the visible recognition section names this award. Without copy of its own it falls back to Honeycombers. */
function mentionsAward(content: WhyStayContent | null, issuer: string | null) {
  if (!issuer || content?.is_visible === false || content?.recognition?.is_visible === false) return false;
  return (content?.supporting_copy?.trim() || "honeycombers").toLowerCase().includes(issuer.toLowerCase());
}

export default async function Home() {
  const [
    stayGroups,
    signatureVilla,
    baliCollections,
    heroCms,
    stayStylesCms,
    whyStayCms,
    exploreBaliCms,
  ] = await Promise.all([
    getHomepageStayGroups(),
    getHomepageSignatureVilla(),
    getHomepageBaliCollections(),
    getCmsSection<Record<string, unknown>>("home", "hero"),
    getCmsSection<{
      heading?: string;
      is_visible?: boolean;
    }>("home", "stay_styles"),
    getCmsSection<WhyStayContent>("home", "why_stay"),
    getCmsSection<{
      title?: string;
      description?: string;
      is_visible?: boolean;
    }>("home", "explore_bali"),
  ]);

  // The recognition section right below tells the same award in full, so the spotlight leaves it out.
  const spotlight = signatureVilla?.award && mentionsAward(whyStayCms, signatureVilla.award.issuer)
    ? { ...signatureVilla, award: null }
    : signatureVilla;

  return (
    <div className="summerhouses-main-layout">
      <Navbar />
      <main className="summerhouses-main-content">
        <Hero cms={(heroCms || undefined) as HeroProps["cms"]} />
        <StayStylesShowcase groups={stayGroups} content={stayStylesCms || undefined} />
        <div className="desktop-only">
          <SignatureVillaSpotlight villa={spotlight} variant="desktop" />
        </div>
        <div className="mobile-only">
          <SignatureVillaSpotlight villa={spotlight} variant="mobile" />
        </div>
        <WhyStaySection content={whyStayCms || undefined} />
        <GuestStoriesSection placement="homepage" />
        <ExploreBaliSection
          collections={baliCollections}
          content={exploreBaliCms || undefined}
        />
      </main>
      <PageClosing page="home" />
    </div>
  );
}
