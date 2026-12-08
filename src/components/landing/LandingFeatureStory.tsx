import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, type LucideIcon } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";

export type LandingFeature = {
  path: string;
  icon: LucideIcon;
  title: string;
  desc: string;
};

type LandingFeatureStoryProps = {
  sections: LandingFeature[];
};

const PreviewGraphic = ({ index, Icon }: { index: number; Icon: LucideIcon }) => {
  if (index === 0 || index === 3) {
    return (
      <div className="relative flex h-40 items-end px-5 sm:h-48">
        <svg className="h-full w-full text-primary" viewBox="0 0 440 170" fill="none" aria-hidden="true">
          <path d="M10 142C50 132 68 98 100 110C136 124 146 66 184 82C224 99 240 42 278 60C316 78 334 25 374 42C399 53 414 27 430 18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <path d="M10 142C50 132 68 98 100 110C136 124 146 66 184 82C224 99 240 42 278 60C316 78 334 25 374 42C399 53 414 27 430 18V160H10V142Z" fill="currentColor" opacity="0.08" />
        </svg>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className="flex h-40 flex-col justify-center gap-4 px-8 sm:h-48">
        {[72, 48, 84, 60, 38].map((width, barIndex) => (
          <div key={width} className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-primary" style={{ opacity: 0.45 + barIndex * 0.1 }} />
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted/70">
              <div className="h-full rounded-full bg-primary/70" style={{ width: `${width}%` }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (index === 2 || index === 4) {
    return (
      <div className="flex h-40 items-center justify-center gap-5 px-8 sm:h-48">
        <div className="flex h-24 w-24 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
          <Icon className="h-10 w-10" />
        </div>
        <div className="grid flex-1 grid-cols-3 items-end gap-3">
          {[46, 72, 58, 88, 66, 80].map((height, barIndex) => (
            <div key={`${height}-${barIndex}`} className="flex h-28 items-end rounded-md bg-muted/40 p-1">
              <div className="w-full rounded-sm bg-primary/60" style={{ height: `${height}%` }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-40 items-center justify-center sm:h-48">
      <div className="absolute h-px w-3/4 bg-border" />
      <div className="absolute h-3/4 w-px bg-border" />
      {[0, 1, 2, 3, 4].map((node) => (
        <span
          key={node}
          className="absolute flex h-12 w-12 items-center justify-center rounded-full border border-primary/30 bg-card text-primary shadow-lg"
          style={{ transform: `translate(${(node - 2) * 56}px, ${node % 2 === 0 ? -34 : 34}px)` }}
        >
          {node === 2 ? <Icon className="h-5 w-5" /> : <span className="h-2 w-2 rounded-full bg-primary" />}
        </span>
      ))}
    </div>
  );
};

const LandingFeatureStory = ({ sections }: LandingFeatureStoryProps) => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const storyRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({
    target: storyRef,
    offset: ["start center", "end center"],
  });

  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    const next = Math.min(sections.length - 1, Math.max(0, Math.floor(progress * sections.length)));
    setActive(next);
  });

  const ActiveIcon = sections[active].icon;

  return (
    <>
      <div ref={storyRef} className="relative hidden lg:grid lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
        <div className="relative">
          <div className="sticky top-28 flex h-[calc(100vh-9rem)] items-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.button
                key={sections[active].path}
                type="button"
                onClick={() => navigate(sections[active].path)}
                className="group block w-full text-left"
                initial={reduceMotion ? false : { opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -16 }}
                transition={{ duration: reduceMotion ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
                  <ActiveIcon className="h-6 w-6" />
                </span>
                <span className="block max-w-md text-5xl font-extrabold leading-[1.02] tracking-[-0.04em] text-foreground xl:text-6xl">
                  {sections[active].title}
                </span>
                <span className="mt-5 block max-w-md text-lg leading-relaxed text-muted-foreground">
                  {sections[active].desc}
                </span>
                <span className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </motion.button>
            </AnimatePresence>
          </div>
        </div>

        <div>
          {sections.map((section, index) => {
            const Icon = section.icon;
            return (
              <div key={section.path} className="flex min-h-[78vh] items-center py-10">
                <motion.button
                  type="button"
                  aria-label={section.title}
                  onClick={() => navigate(section.path)}
                  onFocus={() => setActive(index)}
                  onMouseEnter={() => setActive(index)}
                  className="landing-feature-preview group block w-full overflow-hidden rounded-2xl border border-border/70 bg-card/90 text-left shadow-2xl"
                  animate={{ opacity: active === index ? 1 : 0.38, scale: active === index ? 1 : 0.96 }}
                  transition={{ duration: reduceMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  <span className="flex items-center justify-between border-b border-border/60 px-5 py-4">
                    <span className="flex gap-1.5" aria-hidden="true">
                      <span className="h-2 w-2 rounded-full bg-muted-foreground/40" />
                      <span className="h-2 w-2 rounded-full bg-muted-foreground/30" />
                      <span className="h-2 w-2 rounded-full bg-primary/60" />
                    </span>
                    <Icon className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                  </span>
                  <span className="landing-preview-grid block px-5 pb-5 pt-5">
                    <span className="mb-5 grid grid-cols-3 gap-3">
                      {[0, 1, 2].map((item) => (
                        <span key={item} className="rounded-lg border border-border/60 bg-background/60 p-3">
                          <span className="block h-1.5 w-2/3 rounded-full bg-muted-foreground/30" />
                          <span className="mt-3 block h-3 w-4/5 rounded-full bg-foreground/50" />
                        </span>
                      ))}
                    </span>
                    <PreviewGraphic index={index} Icon={Icon} />
                    <span className="mt-4 grid grid-cols-[1fr_0.65fr] gap-3">
                      <span className="h-2 rounded-full bg-muted/80" />
                      <span className="h-2 rounded-full bg-primary/30" />
                    </span>
                  </span>
                </motion.button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
        {sections.map((section, index) => {
          const Icon = section.icon;
          return (
            <motion.button
              type="button"
              key={section.path}
              onClick={() => navigate(section.path)}
              className="group relative cursor-pointer rounded-xl border border-border/60 bg-card/90 p-5 text-left shadow-xl"
              initial={reduceMotion ? false : { opacity: 0, y: 24 }}
              whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
            >
              <Icon className="mb-4 h-5 w-5 text-muted-foreground group-hover:text-primary" />
              <span className="mb-1 block text-base font-semibold text-foreground">{section.title}</span>
              <span className="block text-sm leading-relaxed text-muted-foreground">{section.desc}</span>
              <ArrowRight className="absolute right-6 top-6 h-4 w-4 text-muted-foreground/0 transition-[transform,opacity] duration-300 group-hover:translate-x-1 group-hover:text-muted-foreground" />
            </motion.button>
          );
        })}
      </div>
    </>
  );
};

export default LandingFeatureStory;
