import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

type LandingRevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

export const LandingReveal = ({ children, className, delay = 0 }: LandingRevealProps) => {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 30 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
};

type AnimatedNumberProps = {
  value: number;
  format: (value: number) => string;
};

export const AnimatedNumber = ({ value, format }: AnimatedNumberProps) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduceMotion = useReducedMotion();
  const displayedRef = useRef(0);
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    if (reduceMotion) {
      displayedRef.current = value;
      setDisplayed(value);
      return;
    }
    if (!inView) return;

    const from = displayedRef.current;
    const difference = value - from;
    const startedAt = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min((now - startedAt) / 950, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + difference * eased;
      displayedRef.current = next;
      setDisplayed(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduceMotion, value]);

  return <span ref={ref} className="inline-block tabular-nums">{format(displayed)}</span>;
};
