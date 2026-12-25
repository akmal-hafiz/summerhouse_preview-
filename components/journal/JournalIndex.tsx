import Image from "next/image";
import Link from "next/link";
import styles from "./JournalIndex.module.css";
import type { ArticleListItem } from "@/lib/journal";

function formatDateLong(iso: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

type JournalIndexProps = {
  articles: ArticleListItem[];
};

export default function JournalIndex({ articles }: JournalIndexProps) {
  const lead = articles[0];
  const rest = articles.slice(1);

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.masthead}>
          <h1 className={styles.mastheadTitle}>The Journal</h1>
        </header>

        {!articles.length && (
          <div className={styles.empty}>
            <p>No stories yet. Come back soon, or <Link href="/villas">browse villas</Link>.</p>
          </div>
        )}

        {lead && (
          <article className={styles.lead}>
            <Link href={`/journal/${lead.slug}`} className={styles.leadImage}>
              <Image
                src={lead.heroImage}
                alt={lead.heroAlt}
                fill
                priority
                sizes="(min-width: 880px) 56vw, 100vw"
              />
            </Link>
            <div className={styles.leadCopy}>
              <h2 className={styles.leadTitle}>
                <Link href={`/journal/${lead.slug}`}>{lead.title}</Link>
              </h2>
              <p className={styles.leadExcerpt}>{lead.excerpt || lead.subtitle}</p>
              <p className={styles.leadMeta}>
                <span>{formatDateLong(lead.date)}</span>
                {lead.readTime && <span>{lead.readTime}</span>}
                {lead.authorName && <span>By {lead.authorName}</span>}
              </p>
              <Link href={`/journal/${lead.slug}`} className={styles.leadCta}>Read the story</Link>
            </div>
          </article>
        )}

        {rest.length > 0 && (
          <>
            <h2 className={styles.sectionTitle}>More stories</h2>

            <div className={styles.grid}>
              {rest.map((article) => (
                <article key={article.slug} className={styles.card}>
                  <Link href={`/journal/${article.slug}`} className={styles.cardImage}>
                    <Image
                      src={article.heroImage}
                      alt={article.heroAlt}
                      fill
                      sizes="(min-width: 980px) 30vw, (min-width: 640px) 44vw, 88vw"
                    />
                  </Link>
                  <h3 className={styles.cardTitle}>
                    <Link href={`/journal/${article.slug}`}>{article.title}</Link>
                  </h3>
                  <p className={styles.cardExcerpt}>{article.excerpt || article.subtitle}</p>
                  <p className={styles.cardMeta}>
                    <span>{formatDateLong(article.date)}</span>
                    {article.readTime ? <span>{article.readTime}</span> : null}
                  </p>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
