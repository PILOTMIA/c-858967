import { useEffect } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, type MotionValue } from "motion/react";
import { useDesktopMotion } from "./useDesktopMotion";

type LandingAtmosphereProps = {
  backgroundY?: MotionValue<number>;
};

const LandingAtmosphere = ({ backgroundY }: LandingAtmosphereProps) => {
  const reduceMotion = useReducedMotion();
  const desktop = useDesktopMotion();
  const cursorX = useMotionValue(-600);
  const cursorY = useMotionValue(-600);
  const cursorOpacity = useMotionValue(0);
  const smoothX = useSpring(cursorX, { stiffness: 90, damping: 24, mass: 0.7 });
  const smoothY = useSpring(cursorY, { stiffness: 90, damping: 24, mass: 0.7 });
  const spotlightEnabled = desktop && !reduceMotion;

  useEffect(() => {
    if (!spotlightEnabled) {
      cursorOpacity.set(0);
      return;
    }

    const move = (event: PointerEvent) => {
      cursorX.set(event.clientX - 240);
      cursorY.set(event.clientY - 240);
      cursorOpacity.set(1);
    };
    const hide = () => cursorOpacity.set(0);

    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("mouseleave", hide);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("mouseleave", hide);
    };
  }, [cursorOpacity, cursorX, cursorY, spotlightEnabled]);

  return (
    <div className="landing-atmosphere" aria-hidden="true">
      <motion.div
        className="absolute inset-0"
        style={backgroundY && desktop && !reduceMotion ? { y: backgroundY } : undefined}
      >
        <div className="landing-glow landing-glow-one" />
        <div className="landing-glow landing-glow-two" />
        <div className="landing-glow landing-glow-three" />
      </motion.div>
      <div className="landing-dot-grid" />
      <div className="landing-noise" />
      {spotlightEnabled && (
        <motion.div
          className="landing-cursor-spotlight"
          style={{ x: smoothX, y: smoothY, opacity: cursorOpacity }}
        />
      )}
    </div>
  );
};

export default LandingAtmosphere;
