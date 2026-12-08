import { useEffect, useState } from "react";
import { LANDING_SECTIONS, type LandingSectionId } from "@/lib/landing/chapters";

/**
 * Slim side rail: one tick per section plus the name of the section in view.
 */
const LandingSectionHud = () => {
  const [active, setActive] = useState<LandingSectionId>("overview");

  useEffect(() => {
    const elements = LANDING_SECTIONS.map((section) => document.getElementById(section.id)).filter(
      (element): element is HTMLElement => Boolean(element),
    );
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const winner = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (winner?.target.id) setActive(winner.target.id as LandingSectionId);
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: [0, 0.25, 0.6] },
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const activeName = LANDING_SECTIONS.find((section) => section.id === active)?.name ?? "";

  return (
    <div className="landing-hud" aria-hidden="true">
      <span className="landing-hud-ticks">
        {LANDING_SECTIONS.map((section) => (
          <span
            key={section.id}
            className={`landing-hud-tick${active === section.id ? " is-active" : ""}`}
          />
        ))}
      </span>
      <span className="landing-hud-current">{activeName}</span>
    </div>
  );
};

export default LandingSectionHud;
