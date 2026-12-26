import EditorialImage from "../EditorialImage";
import styles from "./StayCare.module.css";

type StayCareContent = {
  heading?: string;
  before_title?: string;
  before_body?: string;
  during_title?: string;
  during_body?: string;
  after_title?: string;
  after_body?: string;
  image?: string;
  image_alt?: string;
};

const PHOTO = "/homepage_villa/curated-1-main.webp";

export default function StayCare({ content }: { content?: StayCareContent }) {
  const [before, during, after] = [
    {
      title: content?.before_title || "Before you arrive",
      body: content?.before_body || "We check the villa, get it ready, and send you clear arrival details.",
    },
    {
      title: content?.during_title || "While you stay",
      body: content?.during_body || "Our local team is a message away for questions, plans, and anything that needs attention.",
    },
    {
      title: content?.after_title || "After you leave",
      body: content?.after_body || "Our team cleans the villa and prepares it for the next guests.",
    },
  ];
  // The built-in description fits only the built-in photograph.
  const alt = content?.image_alt || (content?.image ? "" : "Shaded terrace beside the pool at a Summerhouses villa");

  return (
    <section id="stay-care" className={styles.section} aria-labelledby="stay-care-title">
      <div className={styles.inner}>
        <h2 id="stay-care-title" className={styles.heading}>{content?.heading || "How every stay is cared for"}</h2>
        <div className={styles.first}><h3>{before.title}</h3></div>
        <p className={styles.firstBody}>{before.body}</p>
        <div className={styles.imageFrame} data-about-reveal>
          {/* Wider than the frame: a landscape photograph is cropped to a square. */}
          <EditorialImage fallbackSrc={PHOTO} src={content?.image || PHOTO} alt={alt} fill sizes="440px" className={styles.image} />
        </div>
        <div className={styles.second}>
          <h3>{during.title}</h3>
          <p>{during.body}</p>
        </div>
        <div className={styles.third}><h3>{after.title}</h3></div>
        <p className={styles.thirdBody}>{after.body}</p>
      </div>
    </section>
  );
}
