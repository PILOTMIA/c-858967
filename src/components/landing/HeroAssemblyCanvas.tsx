import { forwardRef, useEffect, useRef, type ReactNode, type RefObject } from "react";
import { motion, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { AnimatedNumber } from "./LandingReveal";
import { LANDING_SAMPLE_METRICS, formatSampleMetric } from "@/lib/landing/chapters";
import { useDesktopMotion } from "./useDesktopMotion";

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const easeOutCubic = (value: number) => 1 - Math.pow(1 - value, 3);
const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** Deterministic random so the swirl looks identical on every visit. */
const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const HERO_CURVE =
  "M6 118 C 58 110, 92 126, 136 104 S 214 78, 258 90 S 338 44, 392 54 S 452 22, 494 30";

type Particle = {
  originX: number;
  originY: number;
  angle: number;
  radius: number;
  speed: number;
  size: number;
  targetX: number;
  targetY: number;
};

type Candle = {
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  height: number;
  drift: number;
};

type HeroAssemblyCanvasProps = {
  progress: MotionValue<number>;
  panelRef: RefObject<HTMLElement>;
  className?: string;
};

/**
 * Thin glowing candlesticks and data particles that swirl, then converge into
 * the dashboard panel below them. Scroll position drives the assembly.
 */
export const HeroAssemblyCanvas = ({ progress, panelRef, className }: HeroAssemblyCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduceMotion = useReducedMotion();
  const desktop = useDesktopMotion();
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const particlesRef = useRef<Particle[]>([]);
  const candlesRef = useRef<Candle[]>([]);
  const visibleRef = useRef(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const tokens = getComputedStyle(canvas);
    const blue = tokens.getPropertyValue("--landing-blue").trim();
    const gold = tokens.getPropertyValue("--landing-gold").trim();

    const particleCount = desktop ? 130 : 55;
    const candleCount = desktop ? 16 : 9;
    const random = mulberry32(20261208);

    particlesRef.current = Array.from({ length: particleCount }, () => ({
      originX: random(),
      originY: random(),
      angle: random() * Math.PI * 2,
      radius: 24 + random() * 90,
      speed: 0.00012 + random() * 0.00035,
      size: 0.7 + random() * 1.5,
      targetX: 0,
      targetY: 0,
    }));

    candlesRef.current = Array.from({ length: candleCount }, () => ({
      originX: random(),
      originY: random(),
      targetX: 0,
      targetY: 0,
      height: 14 + random() * 42,
      drift: (random() - 0.5) * 120,
    }));

    const measure = () => {
      const host = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(host.width));
      const height = Math.max(1, Math.round(host.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      sizeRef.current = { width, height, dpr };

      const panel = panelRef.current?.getBoundingClientRect();
      const left = panel ? panel.left - host.left : width * 0.1;
      const top = panel ? panel.top - host.top : height * 0.2;
      const panelWidth = panel ? panel.width : width * 0.8;
      const panelHeight = panel ? panel.height : height * 0.6;

      // Particles settle along the panel border and inside its card row.
      const borderRandom = mulberry32(7717);
      particlesRef.current.forEach((particle) => {
        const pick = borderRandom();
        if (pick < 0.55) {
          const t = borderRandom();
          const perimeter = 2 * (panelWidth + panelHeight);
          const distance = t * perimeter;
          if (distance < panelWidth) {
            particle.targetX = left + distance;
            particle.targetY = top;
          } else if (distance < panelWidth + panelHeight) {
            particle.targetX = left + panelWidth;
            particle.targetY = top + (distance - panelWidth);
          } else if (distance < 2 * panelWidth + panelHeight) {
            particle.targetX = left + panelWidth - (distance - panelWidth - panelHeight);
            particle.targetY = top + panelHeight;
          } else {
            particle.targetX = left;
            particle.targetY = top + panelHeight - (distance - 2 * panelWidth - panelHeight);
          }
        } else {
          particle.targetX = left + panelWidth * (0.08 + borderRandom() * 0.84);
          particle.targetY = top + panelHeight * (0.55 + borderRandom() * 0.4);
        }
      });

      // Candlesticks line up across the panel's chart band.
      const candleRandom = mulberry32(4409);
      candlesRef.current.forEach((candle, index, all) => {
        const t = all.length === 1 ? 0.5 : index / (all.length - 1);
        candle.targetX = left + panelWidth * (0.07 + 0.86 * t);
        candle.targetY = top + panelHeight * (0.3 + 0.16 * Math.sin(t * Math.PI * 1.6));
        candle.originX = candleRandom();
        candle.originY = candleRandom();
      });
    };

    const draw = (time: number) => {
      const { width, height, dpr } = sizeRef.current;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);

      const value = reduceMotion ? 1 : progress.get();
      const assemble = easeOutCubic(clamp01((value - 0.18) / 0.55));
      const swirl = clamp01(value / 0.55);

      candlesRef.current.forEach((candle) => {
        const x = lerp(candle.originX * width + candle.drift, candle.targetX, assemble);
        const y = lerp(candle.originY * height, candle.targetY, assemble);
        const alpha = (0.16 + 0.42 * swirl) * (1 - assemble * 0.72);
        if (alpha <= 0.01) return;

        const half = candle.height * (0.4 + 0.6 * assemble) * 0.5;
        context.strokeStyle = `hsl(${blue} / ${alpha * 0.55})`;
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(x, y - half * 1.7);
        context.lineTo(x, y + half * 1.7);
        context.stroke();

        context.fillStyle = `hsl(${blue} / ${alpha})`;
        context.fillRect(x - 1.6, y - half * 0.55, 3.2, half * 1.1);
      });

      particlesRef.current.forEach((particle) => {
        const orbit = particle.angle + value * 12 + time * particle.speed * 0.15;
        const swirlX = particle.originX * width + Math.cos(orbit) * particle.radius;
        const swirlY = particle.originY * height + Math.sin(orbit) * particle.radius * 0.62;
        const x = lerp(swirlX, particle.targetX, assemble);
        const y = lerp(swirlY, particle.targetY, assemble);
        const alpha = (0.2 + 0.5 * swirl) * (1 - assemble * 0.8);
        if (alpha <= 0.01) return;

        context.fillStyle = `hsl(${gold} / ${alpha})`;
        context.beginPath();
        context.arc(x, y, particle.size, 0, Math.PI * 2);
        context.fill();
      });

      // Faint connecting curve that hands off to the panel's own equity curve.
      const curveAlpha = 0.22 * (1 - assemble);
      if (curveAlpha > 0.01) {
        context.strokeStyle = `hsl(${blue} / ${curveAlpha})`;
        context.lineWidth = 1.4;
        context.beginPath();
        for (let step = 0; step <= 40; step += 1) {
          const t = step / 40;
          const x = width * (0.04 + 0.92 * t);
          const y = height * (0.62 - 0.3 * t + 0.07 * Math.sin(t * 9));
          if (step === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.stroke();
      }
    };

    measure();

    if (reduceMotion) {
      draw(0);
      const onResize = () => {
        measure();
        draw(0);
      };
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(canvas);

    let frame = 0;
    const loop = (time: number) => {
      if (visibleRef.current) draw(time);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const onResize = () => measure();
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [desktop, panelRef, progress, reduceMotion]);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
};

/**
 * The dashboard the hero data assembles into: an equity curve plus sample
 * stat cards. Every figure carries its sample label.
 */
export const HeroDashboardPanel = forwardRef<HTMLDivElement>((_, ref) => {
  return (
    <div
      ref={ref}
      className="landing-glass landing-hero-panel rounded-2xl border border-border/70 bg-card/70 p-5 shadow-2xl"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-3">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />
          <span className="h-2 w-2 rounded-full bg-muted-foreground/30" />
          <span className="h-2 w-2 rounded-full bg-primary/60" />
        </span>
        <span className="landing-sample-badge">{LANDING_SAMPLE_METRICS[0].sampleLabel}</span>
      </div>

      <div className="market-hero-strength mt-4" aria-hidden="true">
        {["EUR", "GBP", "JPY", "USD"].map((currency, index) => <div key={currency} className="flex items-center gap-3"><span className="w-8 text-[10px] text-muted-foreground">{currency}</span><div className="h-1.5 flex-1 bg-muted/40"><span className={`market-hero-strength-bar market-strength-${index}`} /></div></div>)}
      </div>
      <svg viewBox="0 0 500 140" className="market-blue mt-4 h-24 w-full" aria-hidden="true">
        <path d={`${HERO_CURVE} L494 136 L6 136 Z`} fill="currentColor" opacity="0.09" />
        <path
          d={HERO_CURVE}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>

      <div className="mt-4 grid grid-cols-3 gap-3">
        {LANDING_SAMPLE_METRICS.filter((metric) => metric.id !== "edge-leak").map((metric) => (
          <div key={metric.id} className="rounded-lg border border-border/60 bg-background/60 p-3">
            <span className="block text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              {metric.caption}
            </span>
            <span className="mt-1 block text-lg font-bold text-foreground">
              <AnimatedNumber value={metric.value} format={(value) => formatSampleMetric(metric, value)} />
            </span>
            <span className="mt-1 block text-[9px] text-muted-foreground/70">{metric.sampleLabel}</span>
          </div>
        ))}
      </div>
    </div>
  );
});

HeroDashboardPanel.displayName = "HeroDashboardPanel";

/** Panel that fades in as the hero data finishes assembling. */
export const HeroDashboardFade = ({
  progress,
  children,
  className,
}: {
  progress: MotionValue<number>;
  children: ReactNode;
  className?: string;
}) => {
  const reduceMotion = useReducedMotion();
  const desktop = useDesktopMotion();
  const animated = desktop && !reduceMotion;
  const opacity = useTransform(progress, [0.3, 0.72], [0, 1]);
  const scale = useTransform(progress, [0.3, 0.78], [0.94, 1]);
  const y = useTransform(progress, [0.3, 0.78], [26, 0]);

  return (
    <motion.div
      className={className}
      style={animated ? { opacity, scale, y } : undefined}
    >
      {children}
    </motion.div>
  );
};
