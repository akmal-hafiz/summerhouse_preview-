"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { FiPlus } from "react-icons/fi";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import EditorialImage from "../EditorialImage";
import { stagePhoto, type Photo } from "./stagePhoto";
import styles from "./StayCare.module.css";

type StayCareContent = {
  heading?: string;
  before_title?: string;
  before_body?: string;
  during_title?: string;
  during_body?: string;
  after_title?: string;
  after_body?: string;
  before_image?: string;
  before_image_alt?: string;
  during_image?: string;
  during_image_alt?: string;
  after_image?: string;
  after_image_alt?: string;
  image?: string;
  image_alt?: string;
};
type Point = { x: number; y: number };
type Layer = { key: number; photo: Photo; from: Point | null };

const GlassCursor = dynamic(() => import("./GlassCursor"), { ssr: false });
const PhoneGlass = dynamic(() => import("./PhoneGlass"), { ssr: false });
const PHOTO = "/homepage_villa/curated-1-main.webp";
const EASE_OPEN = "cubic-bezier(0.65, 0, 0.2, 1)";

/** One photograph in the frame. A new one opens over the last through a growing circle. */
function FramePhoto({ layer, reduced, onOpen }: { layer: Layer; reduced: boolean; onOpen: (key: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!, from = layer.from;
    if (!from) return;
    const img = el.querySelector("img")!;
    const running: Animation[] = [];
    let off = false;
    const at = `${from.x}px ${from.y}px`;
    el.style.clipPath = `circle(0px at ${at})`;
    const open = () => {
      if (off) return;
      const finish = () => { el.style.clipPath = "none"; ring.current!.hidden = true; onOpen(layer.key); };
      if (reduced) {
        el.style.clipPath = "none";
        const fade = el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
        running.push(fade);
        fade.onfinish = finish;
        return;
      }
      const w = el.offsetWidth, h = el.offsetHeight;
      const r = Math.hypot(Math.max(from.x, w - from.x), Math.max(from.y, h - from.y)) + 2;
      const time = { duration: 900, easing: EASE_OPEN, fill: "both" as const };
      ring.current!.style.left = `${from.x}px`;
      ring.current!.style.top = `${from.y}px`;
      const iris = el.animate([{ clipPath: `circle(0px at ${at})` }, { clipPath: `circle(${r}px at ${at})` }], time);
      running.push(
        iris,
        ring.current!.animate([{ width: "0px", height: "0px" }, { width: `${r * 2}px`, height: `${r * 2}px` }], time),
        img.animate([{ scale: 1.22 }, { scale: 1 }], { duration: 1250, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }),
      );
      iris.onfinish = () => { iris.cancel(); finish(); };
    };
    // Open onto the photograph, not onto an empty circle; a slow connection still opens after a moment.
    Promise.race([img.decode().catch(() => {}), new Promise((done) => setTimeout(done, 1500))]).then(open);
    return () => { off = true; running.forEach((animation) => animation.cancel()); };
    // Each photograph opens once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div ref={ref} className={styles.layer} data-glass-layer>
      {/* Wider than the frame: a landscape photograph is cropped to a square. */}
      <EditorialImage fallbackSrc={PHOTO} src={layer.photo.src} alt={layer.photo.alt} fill sizes="440px" loading={layer.from ? "eager" : "lazy"} className={styles.image} style={{ objectPosition: layer.photo.focus }} />
      <span ref={ring} className={styles.ring} aria-hidden="true" />
    </div>
  );
}

export default function StayCare({ content }: { content?: StayCareContent }) {
  const stages = [
    {
      title: content?.before_title || "Before you arrive",
      body: content?.before_body || "We check the villa, get it ready, and send you clear arrival details.",
      photo: stagePhoto(content?.before_image, content?.before_image_alt, { src: "/homepage_villa/CactusEstate.webp", alt: "Pool and open living room at Cactus Estate", focus: "74% 50%" }),
    },
    {
      title: content?.during_title || "While you stay",
      body: content?.during_body || "Our local team is a message away for questions, plans, and anything that needs attention.",
      photo: stagePhoto(content?.during_image, content?.during_image_alt, { src: "/homepage_villa/curated-4-pool.webp", alt: "Fruit, water, and an open book beside a pool", focus: "50% 58%" }),
    },
    {
      title: content?.after_title || "After you leave",
      body: content?.after_body || "Our team cleans the villa and prepares it for the next guests.",
      photo: stagePhoto(content?.after_image, content?.after_image_alt, { src: "/homepage_villa/villaarta.webp", alt: "Lit rooms and still pool at Villa Arta after dark", focus: "62% 50%" }),
    },
  ];
  // The built-in description fits only the built-in photograph.
  const alt = content?.image_alt || (content?.image ? "" : "Shaded terrace beside the pool at a Summerhouses villa");

  const reduced = usePrefersReducedMotion();
  const frame = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const [pressed, setPressed] = useState(0);
  const [glass, setGlass] = useState<"mouse" | "touch" | null>(null);
  const lens = useRef<Point>({ x: 0, y: 0 });
  const [over, setOver] = useState<number | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [near, setNear] = useState<number | null>(null);
  const [warm, setWarm] = useState(false);
  const [layers, setLayers] = useState<Layer[]>([{ key: 0, photo: { src: content?.image || PHOTO, alt }, from: null }]);

  // One glass follows a mouse, another rests under a thumb. Each is downloaded only where it is used, once the section is close.
  useEffect(() => {
    const kind = matchMedia("(hover: hover) and (pointer: fine)").matches ? "mouse" : matchMedia("(pointer: coarse)").matches ? "touch" : null;
    if (!kind) return;
    const near = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setGlass(kind); near.disconnect(); } }, { rootMargin: "300px" });
    near.observe(section.current!);
    return () => near.disconnect();
  }, []);

  const inFrame = (x: number, y: number) => {
    const box = frame.current!.getBoundingClientRect(), within = (value: number, size: number) => Math.min(Math.max(value, 0), size);
    return { x: within(x - box.left, frame.current!.offsetWidth), y: within(y - box.top, frame.current!.offsetHeight) };
  };
  const markAt = (index: number) => {
    const box = section.current!.getBoundingClientRect(), mark = section.current!.querySelector(`[data-mark="${index}"]`)!.getBoundingClientRect();
    return { x: mark.left - box.left + mark.width / 2, y: mark.top - box.top + mark.height / 2 };
  };
  const show = (index: number, from: Point = markAt(index)) => {
    if (index === active) return;
    // The circle starts at the edge of the frame nearest the stage that was chosen, or where the glass was let go.
    const box = section.current!.getBoundingClientRect(), start = inFrame(from.x + box.left, from.y + box.top);
    setActive(index);
    setLayers((all) => [...all, { key: all[all.length - 1].key + 1, photo: stages[index].photo, from: start }]);
  };
  const opened = (key: number) => setLayers((all) => all.filter((layer) => layer.key >= key));

  const row = (index: number, className: string) => (
    <button
      type="button" className={className} aria-pressed={active === index} aria-label={`Show the photo for ${stages[index].title}`}
      onPointerEnter={(event) => { setWarm(true); if (event.pointerType === "mouse") { lens.current = { x: event.clientX, y: event.clientY }; setOver(index); } }}
      onPointerMove={(event) => { if (event.pointerType === "mouse") lens.current = { x: event.clientX, y: event.clientY }; }}
      onPointerLeave={() => setOver(null)}
      onFocus={() => setWarm(true)}
      onClick={() => { setPressed((n) => n + 1); show(index); }}
    />
  );
  const title = (index: number) => {
    const words = stages[index].title.trim(), last = words.lastIndexOf(" ") + 1;
    return <h3>{words.slice(0, last)}<span className={styles.keep}>{words.slice(last)}<span className={styles.mark} data-mark={index} data-active={(near ?? active) === index} aria-hidden="true"><FiPlus /></span></span></h3>;
  };

  return (
    <section ref={section} id="stay-care" className={styles.section} aria-labelledby="stay-care-title">
      <div className={styles.inner}>
        <h2 id="stay-care-title" className={styles.heading}>{content?.heading || "How every stay is cared for"}</h2>
        <div className={styles.first} data-glass-rule>{title(0)}</div>
        <p className={styles.firstBody}>{stages[0].body}</p>
        {row(0, styles.firstRow)}
        <div ref={frame} className={styles.imageFrame} data-about-reveal data-glass-photo>
          {layers.map((layer) => <FramePhoto key={layer.key} layer={layer} reduced={reduced} onOpen={opened} />)}
          {/* The same files, fetched once a visitor shows interest, so the circle opens without a wait. */}
          {warm ? <div className={styles.warm} aria-hidden="true">{stages.map(({ photo }, index) => <EditorialImage key={index} fallbackSrc={PHOTO} src={photo.src} alt="" fill sizes="440px" loading="eager" />)}</div> : null}
        </div>
        <div className={styles.second} data-glass-rule>
          {title(1)}
          <p>{stages[1].body}</p>
          {row(1, styles.secondRow)}
        </div>
        <div className={styles.third} data-glass-rule>{title(2)}</div>
        <p className={styles.thirdBody}>{stages[2].body}</p>
        {row(2, styles.thirdRow)}
      </div>
      {glass === "mouse" ? <GlassCursor shown={over !== null && over !== active} target={lens} section={section} photos={layers.map(({ key }) => key).join()} still={reduced} pressed={pressed} /> : null}
      {glass === "touch" && !reduced ? <PhoneGlass section={section} photo={frame} active={active} near={near} opening={layers.length > 1} onTouch={() => setWarm(true)} onNear={setNear} onChoose={show} /> : null}
    </section>
  );
}
