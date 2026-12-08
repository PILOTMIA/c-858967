import { useState } from "react";
import { useMotionValueEvent, type MotionValue } from "motion/react";

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

type ProgressNumberProps = {
  progress: MotionValue<number>;
  from: number;
  to: number;
  format: (value: number) => string;
  className?: string;
};

/**
 * Counts a figure while the visitor scrolls a pinned chapter. The state only
 * changes when the rendered text changes, so scroll frames stay cheap.
 */
export const ProgressNumber = ({ progress, from, to, format, className }: ProgressNumberProps) => {
  const [text, setText] = useState(() => format(from));

  useMotionValueEvent(progress, "change", (value) => {
    const next = format(from + (to - from) * clamp01(value));
    setText((previous) => (previous === next ? previous : next));
  });

  return <span className={className}>{text}</span>;
};
