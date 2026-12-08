import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { Building, Newspaper } from "lucide-react";
import { useDesktopMotion } from "./useDesktopMotion";
import { ProgressNumber } from "./ProgressNumber";
import ScrollScrubVideo from "./ScrollScrubVideo";

const CURVE = "M8 168 C58 162 76 120 120 132 S182 94 222 110 S286 54 328 68 S388 30 452 20";

/** Decorative samples only. This layer never requests or substitutes market data. */
function DrawnLine({ progress, gold = false, reverse = false }: { progress: MotionValue<number>; gold?: boolean; reverse?: boolean }) {
  const reduce = useReducedMotion();
  const desktop = useDesktopMotion();
  const scaleX = useTransform(progress, [0.08, 0.75], [0, 1]);
  return (
    <motion.div className={`market-line ${gold ? "market-gold" : "market-blue"}`} style={reduce || !desktop ? undefined : { scaleX }}>
      <svg viewBox="0 0 460 190" className={reverse ? "market-line-reverse" : ""} aria-hidden="true">
        <path d={`${CURVE} L452 184 L8 184 Z`} fill="currentColor" opacity="0.07" />
        <path d={CURVE} stroke="currentColor" strokeWidth="2" fill="none" />
      </svg>
    </motion.div>
  );
}

function SampleFrame({ children }: { children: ReactNode }) {
  return <div className="market-sample landing-glass"><span className="landing-sample-badge">Sample data</span>{children}<p className="mt-5 text-xs text-muted-foreground">A sample figure for illustration only — not a measured result.</p></div>;
}

function SequenceCard({ index, progress, news }: { index: number; progress: MotionValue<number>; news: boolean }) {
  const reduce = useReducedMotion();
  const desktop = useDesktopMotion();
  const opacity = useTransform(progress, [0.06 + index * 0.15, 0.24 + index * 0.15], [0, 1]);
  const y = useTransform(progress, [0.06 + index * 0.15, 0.24 + index * 0.15], [36, 0]);
  const Icon = news ? Newspaper : Building;
  return <motion.div className="market-sequence-card" style={desktop && !reduce ? { opacity, y } : undefined} whileHover={reduce ? undefined : { y: -5 }}>
    <Icon className="market-blue mb-5 h-5 w-5" />
    <span className="block text-sm font-semibold text-foreground">{news ? "Market News" : "Central Banking"}</span>
    <span className="mt-2 block text-xs leading-relaxed text-muted-foreground">{news ? "Sentiment analysis & fundamental news" : "Rate forecasts, minutes & CB news"}</span>
    <div className="market-placeholder mt-6" aria-hidden="true"><span /><span /><span /></div>
    <span className="mt-5 block text-[10px] text-muted-foreground">Sample data</span>
  </motion.div>;
}

function MarketChapter({ id, title, index, kind }: { id: string; title: string; index: string; kind: "yield" | "gold" | "banks" | "news" }) {
  const ref = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const desktop = useDesktopMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 70%"] });
  const { scrollYProgress: clipProgress } = useScroll({ target: ref, offset: ["start 46px", "end end"] });
  const count = useTransform(scrollYProgress, [0.08, 0.7], [0, 1]);
  const textureY = useTransform(scrollYProgress, [0, 1], [35, -35]);
  return <section id={id} ref={ref} className={`market-scroll-chapter market-chapter-${kind}`}>
    {kind === "gold" && <motion.div className="market-gold-texture" aria-hidden="true" style={desktop && !reduce ? { y: textureY } : undefined} />}
    <div className="market-scroll-pin">
      {kind !== "news" && <ScrollScrubVideo clipId={kind === "gold" ? "gold" : "rates-yields"} progress={clipProgress} sectionRef={ref} panelRef={panelRef} />}
      <div className="market-chapter-heading"><span className="landing-chapter-index">{index} / 05</span><h2 className="mt-3 text-4xl font-extrabold leading-tight text-foreground sm:text-5xl">{title}</h2></div>
      <div ref={panelRef} className="market-chapter-visual">
        {kind === "yield" && <SampleFrame><div className="my-6 market-blue text-6xl font-light tabular-nums">{reduce || !desktop ? "5.00%" : <ProgressNumber progress={count} from={0} to={5} format={value => `${value.toFixed(2)}%`} />}</div><DrawnLine progress={scrollYProgress} /></SampleFrame>}
        {kind === "gold" && <SampleFrame><div className="grid gap-8 sm:grid-cols-2"><div><span className="market-gold text-xs">Gold</span><DrawnLine progress={scrollYProgress} gold /></div><div><span className="market-blue text-xs">US Dollar Index (DXY)</span><DrawnLine progress={scrollYProgress} reverse /></div></div></SampleFrame>}
        {(kind === "banks" || kind === "news") && <div className="grid gap-3 sm:grid-cols-3">{[0, 1, 2].map(i => <SequenceCard key={i} index={i} progress={scrollYProgress} news={kind === "news"} />)}</div>}
      </div>
    </div>
  </section>;
}

export default function MarketScrollVisuals() {
  return <>
    <MarketChapter id="yield-impact" title="US 10Y yield impact" index="02" kind="yield" />
    <MarketChapter id="gold-usd" title="Gold vs USD" index="03" kind="gold" />
    <MarketChapter id="bank-rates" title="Central bank rates" index="04" kind="banks" />
    <MarketChapter id="daily-news" title="Daily news" index="05" kind="news" />
  </>;
}