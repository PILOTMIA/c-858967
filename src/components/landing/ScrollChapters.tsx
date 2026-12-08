import { useRef, type ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  LANDING_CHAPTERS,
  LANDING_SAMPLE_METRICS,
  formatSampleMetric,
  type LandingChapter,
} from "@/lib/landing/chapters";
import { ProgressNumber } from "./ProgressNumber";
import { useDesktopMotion } from "./useDesktopMotion";

const SampleBadge = ({ label }: { label: string }) => (
  <span className="landing-sample-badge">{label}</span>
);

const UploadVisual = ({ progress }: { progress: MotionValue<number> }) => {
  const reduceMotion = useReducedMotion();
  const desktop = useDesktopMotion();
  const animated = desktop && !reduceMotion;
  const cardX = useTransform(progress, [0, 0.3], [90, 0]);
  const cardOpacity = useTransform(progress, [0, 0.22], [0, 1]);
  const confirmOpacity = useTransform(progress, [0.7, 0.88], [0, 1]);
  const confirmScale = useTransform(progress, [0.7, 0.9], [0.95, 1]);

  const rows = ["Pair", "Direction", "Entry", "Stop", "Target"];
  const sample = LANDING_SAMPLE_METRICS.find((metric) => metric.id === "hero-setups");

  return (
    <div className="relative">
      <motion.div
        className="landing-glass rounded-2xl border border-border/70 bg-card/70 p-5 shadow-2xl"
        style={animated ? { x: cardX, opacity: cardOpacity } : undefined}
      >
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Chart review</span>
          <SampleBadge label={sample?.sampleLabel ?? "Sample data"} />
        </div>

        <svg viewBox="0 0 420 120" className="mt-4 h-24 w-full text-primary" aria-hidden="true">
          {[
            [30, 84, 40],
            [78, 62, 34],
            [126, 70, 44],
            [174, 48, 30],
            [222, 56, 38],
            [270, 34, 28],
            [318, 44, 36],
            [366, 24, 26],
          ].map(([x, top, height], index) => (
            <g key={`${x}-${index}`} opacity={0.35 + index * 0.08}>
              <line x1={x} y1={top - 12} x2={x} y2={top + height + 12} stroke="currentColor" strokeWidth="1" />
              <rect x={x - 6} y={top} width="12" height={height} rx="2" fill="currentColor" />
            </g>
          ))}
        </svg>

        <div className="mt-4 space-y-2">
          {rows.map((row, index) => (
            <RowHighlight key={row} progress={progress} index={index} label={row} />
          ))}
        </div>
      </motion.div>

      <motion.div
        className="landing-glass mt-3 rounded-xl border border-primary/40 bg-primary/10 px-4 py-3"
        style={animated ? { opacity: confirmOpacity, scale: confirmScale } : undefined}
      >
        <span className="text-sm font-semibold text-foreground">Confirm the plan</span>
        <span className="mt-1 block text-xs text-muted-foreground">
          Nothing is saved until you approve these levels.
        </span>
      </motion.div>
    </div>
  );
};

const RowHighlight = ({
  progress,
  index,
  label,
}: {
  progress: MotionValue<number>;
  index: number;
  label: string;
}) => {
  const reduceMotion = useReducedMotion();
  const desktop = useDesktopMotion();
  const animated = desktop && !reduceMotion;
  const start = 0.26 + index * 0.07;
  const highlight = useTransform(progress, [start, start + 0.08], [0, 1]);
  const valueOpacity = useTransform(progress, [start + 0.02, start + 0.12], [0.25, 1]);

  return (
    <div className="relative flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-background/50 px-3 py-2">
      <motion.span
        className="absolute inset-0 rounded-lg bg-primary/10"
        style={{ opacity: animated ? highlight : 0 }}
      />
      <span className="relative text-xs uppercase tracking-[0.14em] text-muted-foreground">{label}</span>
      <motion.span className="relative h-2 w-20 rounded-full bg-primary/50" style={{ opacity: animated ? valueOpacity : 1 }} />
    </div>
  );
};

const EdgeLeakVisual = ({ progress }: { progress: MotionValue<number> }) => {
  const reduceMotion = useReducedMotion();
  const desktop = useDesktopMotion();
  const animated = desktop && !reduceMotion;
  const metric = LANDING_SAMPLE_METRICS.find((item) => item.id === "edge-leak");
  const count = useTransform(progress, [0.12, 0.8], [0, 1]);
  const area = useTransform(progress, [0.18, 0.85], [0, 1]);

  if (!metric) return null;

  return (
    <div className="landing-glass rounded-2xl border border-border/70 bg-card/70 p-6 shadow-2xl">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{metric.caption}</span>
        <SampleBadge label={metric.sampleLabel} />
      </div>

      {animated ? (
        <ProgressNumber
          progress={count}
          from={0}
          to={metric.value}
          format={(value) => formatSampleMetric(metric, value)}
          className="mt-4 block text-6xl font-black tracking-[-0.05em] text-foreground sm:text-7xl"
        />
      ) : (
        <span className="mt-4 block text-6xl font-black tracking-[-0.05em] text-foreground sm:text-7xl">
          {formatSampleMetric(metric, metric.value)}
        </span>
      )}

      <svg viewBox="0 0 420 120" className="mt-4 h-28 w-full text-primary" aria-hidden="true">
        <path
          d="M6 112 C 60 108, 96 96, 140 88 S 214 70, 258 58 S 340 34, 414 12 L414 116 L6 116 Z"
          fill="currentColor"
          opacity="0.09"
        />
        <motion.path
          d="M6 112 C 60 108, 96 96, 140 88 S 214 70, 258 58 S 340 34, 414 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          style={animated ? { scaleX: area, transformOrigin: "left center" } : undefined}
        />
      </svg>

      <p className="mt-2 text-xs text-muted-foreground">
        A sample figure for illustration only — not a measured result.
      </p>
    </div>
  );
};

const CoachVisual = ({ progress }: { progress: MotionValue<number> }) => {
  const reduceMotion = useReducedMotion();
  const desktop = useDesktopMotion();
  const animated = desktop && !reduceMotion;
  const cards = [
    { title: "What worked", copy: "The setups that held their plan." },
    { title: "What leaked", copy: "Where the same mistake repeated." },
    { title: "What to practise", copy: "One focus for the week ahead." },
  ];

  return (
    <div className="grid gap-3">
      {cards.map((card, index) => (
        <CoachCard key={card.title} progress={progress} index={index} card={card} animated={animated} />
      ))}
    </div>
  );
};

const CoachCard = ({
  progress,
  index,
  card,
  animated,
}: {
  progress: MotionValue<number>;
  index: number;
  card: { title: string; copy: string };
  animated: boolean;
}) => {
  const start = 0.12 + index * 0.2;
  const opacity = useTransform(progress, [start, start + 0.16], [0, 1]);
  const y = useTransform(progress, [start, start + 0.18], [26, 0]);

  return (
    <motion.div
      className="landing-glass rounded-xl border border-border/70 bg-card/70 p-4"
      style={animated ? { opacity, y } : undefined}
    >
      <span className="block text-sm font-semibold text-foreground">{card.title}</span>
      <span className="mt-1 block text-xs text-muted-foreground">{card.copy}</span>
    </motion.div>
  );
};

const SyncVisual = ({ progress }: { progress: MotionValue<number> }) => {
  const reduceMotion = useReducedMotion();
  const desktop = useDesktopMotion();
  const animated = desktop && !reduceMotion;
  const line = useTransform(progress, [0.12, 0.66], [0, 1]);
  const dotX = useTransform(progress, [0.12, 0.66], [-132, 132]);
  const verified = useTransform(progress, [0.68, 0.86], [0, 1]);

  return (
    <div className="landing-glass rounded-2xl border border-border/70 bg-card/70 p-5 shadow-2xl">
      <div className="flex items-center justify-between text-xs uppercase tracking-[0.16em] text-muted-foreground">
        <span>MT4 / MT5</span>
        <span>Dashboard</span>
      </div>

      <svg viewBox="0 0 380 140" className="mt-3 h-32 w-full text-primary" aria-hidden="true">
        <rect x="10" y="46" width="96" height="48" rx="10" fill="currentColor" opacity="0.08" stroke="currentColor" strokeOpacity="0.35" />
        <rect x="274" y="46" width="96" height="48" rx="10" fill="currentColor" opacity="0.08" stroke="currentColor" strokeOpacity="0.35" />
        <motion.path
          d="M106 70 H274"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
          style={animated ? { scaleX: line, transformOrigin: "left center" } : undefined}
        />
        <motion.circle cy="70" r="4" fill="currentColor" cx="190" style={animated ? { x: dotX } : undefined} />
        <motion.g style={animated ? { opacity: verified } : undefined}>
          <circle cx="322" cy="70" r="12" fill="currentColor" opacity="0.16" />
          <path d="M316 70 l4 5 l8 -10" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
        </motion.g>
      </svg>

      <p className="mt-2 text-xs text-muted-foreground">
        Reads only. Nothing here starts, stops or commands a terminal.
      </p>
    </div>
  );
};

const ChapterShell = ({
  chapter,
  index,
  children,
}: {
  chapter: LandingChapter;
  index: number;
  children: (progress: MotionValue<number>) => ReactNode;
}) => {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const desktop = useDesktopMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const titleY = useTransform(scrollYProgress, [0, 1], [18, -18]);
  const titleOpacity = useTransform(
    scrollYProgress,
    [0, 0.12, 0.88, 1],
    [0.35, 1, 1, 0.35],
  );

  return (
    <section id={chapter.id} ref={ref} className="landing-chapter relative">
      <div className="landing-chapter-pin">
        <div className="hq-page grid w-full items-center gap-10 lg:grid-cols-[0.92fr_1.08fr]">
          <div>
            <span className="landing-chapter-index">
              {String(index + 1).padStart(2, "0")} / {String(LANDING_CHAPTERS.length).padStart(2, "0")}
            </span>
            <motion.div
              style={reduceMotion || !desktop ? undefined : { y: titleY, opacity: titleOpacity }}
            >
              <h2 className="mt-3 max-w-md text-4xl font-extrabold leading-[1.03] tracking-[-0.04em] text-foreground sm:text-5xl">
                {chapter.title}
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">{chapter.copy}</p>
            </motion.div>
          </div>
          <div className="w-full">{children(scrollYProgress)}</div>
        </div>
      </div>
    </section>
  );
};

const chapterVisual = (id: LandingChapter["id"], progress: MotionValue<number>) => {
  if (id === "upload") return <UploadVisual progress={progress} />;
  if (id === "edge-leak") return <EdgeLeakVisual progress={progress} />;
  if (id === "coach") return <CoachVisual progress={progress} />;
  return <SyncVisual progress={progress} />;
};

const ScrollChapters = () => (
  <>
    {LANDING_CHAPTERS.map((chapter, index) => (
      <ChapterShell key={chapter.id} chapter={chapter} index={index}>
        {(progress) => chapterVisual(chapter.id, progress)}
      </ChapterShell>
    ))}
  </>
);

export default ScrollChapters;
