import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import About from "@/components/about/About";
import PageClosing from "@/components/common/PageClosing";
import editorialStyles from "@/components/about/AboutEditorialSections.module.css";
import { getPortfolioStats } from "@/lib/lodgify";
import { getCmsFaqs, getCmsGalleryItems, getCmsPageSections } from "@/lib/cms";
import { listArticles } from "@/lib/journal";
import { logServerError } from "@/lib/security/logger";

export const metadata = {
  title: "About Summerhouses",
  description: "Discover the story, values, and curated Bali hospitality behind Summerhouses private villa stays.",
  alternates: { canonical: "/about" },
};

async function getGallerySectionData() {
  const [portfolioStatsResult, cmsGalleryResult] = await Promise.allSettled([
    getPortfolioStats(),
    getCmsGalleryItems(),
  ]);

  const portfolioStats =
    portfolioStatsResult.status === "fulfilled"
      ? portfolioStatsResult.value
      : (logServerError("[about:portfolio-stats]", portfolioStatsResult.reason), { homesCount: null as number | null });

  const cmsGalleryItems =
    cmsGalleryResult.status === "fulfilled"
      ? cmsGalleryResult.value ?? []
      : (logServerError("[about:cms-gallery]", cmsGalleryResult.reason), []);

  return { portfolioStats, cmsGalleryItems };
}

export default async function AboutPage() {
  const [faqs, journalArticles, gallerySection, cmsContent] = await Promise.all([
    getCmsFaqs("about"),
    listArticles(),
    getGallerySectionData(),
    getCmsPageSections("about"),
  ]);

  const closing = cmsContent?.final_cta;

  return (
    <div className={editorialStyles.aboutPageShell}>
      <Navbar alwaysSolid={true} />
      <main className={editorialStyles.aboutPageMain}>
        <About
          faqs={faqs}
          journalArticles={journalArticles}
          portfolioStats={gallerySection.portfolioStats}
          cmsGalleryItems={gallerySection.cmsGalleryItems}
          cmsContent={cmsContent}
        />
      </main>
      {closing?.is_visible !== false ? (
        <PageClosing page="about" saved={{ title: closing?.title, label: closing?.button_label }} />
      ) : (
        <Footer />
      )}
    </div>
  );
}
