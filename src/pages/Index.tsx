import { useEffect, useRef } from "react";
import MarketStats from "@/components/MarketStats";
import ClientSignup from "@/components/ClientSignup";
import ChatBot from "@/components/ChatBot";
import CustomerServiceChat from "@/components/CustomerServiceChat";
import { useNavigate } from "react-router-dom";
import { TrendingUp, BookOpen, Users, BarChart3, Building, Newspaper, ArrowRight, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import COTMarketSnapshot from "@/components/COTMarketSnapshot";
import DataTrustBadge from "@/components/DataTrustBadge";
import LandingAtmosphere from "@/components/landing/LandingAtmosphere";
import LandingFeatureStory from "@/components/landing/LandingFeatureStory";
import { LandingReveal } from "@/components/landing/LandingReveal";
import { useDesktopMotion } from "@/components/landing/useDesktopMotion";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

const Index = () => {
  const navigate = useNavigate();
  const heroRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const desktopMotion = useDesktopMotion();
  const { scrollYProgress } = useScroll();
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroY = useTransform(heroProgress, [0, 1], [0, 70]);
  const backgroundY = useTransform(heroProgress, [0, 1], [0, 150]);

  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = reduceMotion ? "auto" : "smooth";
    return () => {
      root.style.scrollBehavior = previous;
    };
  }, [reduceMotion]);

  const sections = [
    { path: '/market-analysis', icon: TrendingUp, title: 'Market Analysis', desc: 'Real-time charts, heat maps & forex analysis' },
    { path: '/cot-analysis', icon: BarChart3, title: 'COT Analysis', desc: 'Institutional positioning & Pair Analyzer' },
    { path: '/central-bank-rates', icon: Building, title: 'Central Banking', desc: 'Rate forecasts, minutes & CB news' },
    { path: '/news', icon: Newspaper, title: 'Market News', desc: 'Sentiment analysis & fundamental news' },
    { path: '/education', icon: BookOpen, title: 'Education', desc: 'Learn forex from beginner to advanced' },
    { path: '/community', icon: Users, title: 'Community', desc: 'Trading community & premium signals' },
  ];

  return (
    <div className="landing-page min-h-screen overflow-x-clip bg-background">
      <LandingAtmosphere backgroundY={backgroundY} />
      {!reduceMotion && <motion.div className="landing-scroll-progress" style={{ scaleX: scrollYProgress }} />}

      <div className="relative z-10">
        <section ref={heroRef} className="hq-page flex min-h-[76vh] items-center pb-16 pt-14 sm:pt-20">
          <motion.div
            className="grid w-full gap-8 border-b border-border/70 py-8 lg:grid-cols-[1fr_auto] lg:items-end"
            style={reduceMotion || !desktopMotion ? undefined : { y: heroY }}
          >
            <div>
              <motion.div
                className="hq-kicker"
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.5 }}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" /> Live decision desk
              </motion.div>
              <h1 aria-label="MIA FX Labs" className="mt-4 max-w-4xl text-6xl font-black uppercase leading-[0.88] tracking-[-0.055em] text-foreground sm:text-8xl lg:text-9xl">
                <span aria-hidden="true">
                  {["MIA", "FX", "Labs"].map((word, index) => (
                    <motion.span
                      key={word}
                      className={`inline-block ${word === "Labs" ? "text-primary" : ""}`}
                      initial={reduceMotion ? false : { opacity: 0, y: 42 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: reduceMotion ? 0 : 0.5, delay: reduceMotion ? 0 : 0.06 + index * 0.08, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {word}{index < 2 ? "\u00A0" : ""}
                    </motion.span>
                  ))}
                </span>
              </h1>
              <motion.p
                className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
                initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : 0.28 }}
              >
                Institutional positioning, live market confirmation, macro catalysts and risk conditions in one tactical workspace.
              </motion.p>
            </div>
            <motion.div
              className="flex max-w-xl flex-wrap gap-2 lg:justify-end"
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : 0.34 }}
            >
              <DataTrustBadge />
              <Button onClick={() => navigate('/weekly-playbook')}>Open weekly playbook <ArrowRight className="ml-2 h-4 w-4" /></Button>
              <Button variant="outline" onClick={() => navigate('/cot-analysis')}>Inspect COT data</Button>
              <Button variant="outline" onClick={() => navigate('/education#free-indicator')}><Download className="mr-2 h-4 w-4" />Get free MT4 indicator</Button>
            </motion.div>
          </motion.div>
        </section>

        {/* Content */}
        <div className="hq-page space-y-10 pt-0">
          <LandingReveal><COTMarketSnapshot /></LandingReveal>
          {/* Market Stats */}
          <LandingReveal><MarketStats /></LandingReveal>

          {/* Section Grid */}
          <LandingFeatureStory sections={sections} />

          {/* VIP CTA */}
          <LandingReveal>
            <div className="landing-vip relative overflow-hidden rounded-2xl border border-border/70 bg-card/90 p-8 text-center shadow-2xl sm:p-12">
              <div className="relative z-10">
                <h2 className="font-display-hero text-3xl sm:text-4xl font-bold text-foreground mb-4">VIP Signal Access</h2>
                <p className="text-muted-foreground text-base sm:text-lg mb-8 max-w-lg mx-auto font-light">
                  Premium trading signals and expert analysis delivered directly to you
                </p>
                <ClientSignup />
              </div>
            </div>
          </LandingReveal>

          {/* MidasFX Banner */}
          <LandingReveal className="flex justify-center">
            <a
              href="https://www.midasfx.com/?ib=1127736"
              target="_blank"
              rel="noopener noreferrer"
              className="opacity-50 hover:opacity-100 transition-opacity duration-500"
            >
              <img
                src="https://my.midasfx.com/themes/midasfx/img/b/468x60.png"
                alt="MidasFX Trading"
                className="max-w-[468px] rounded-xl"
                loading="lazy"
              />
            </a>
          </LandingReveal>

          {/* Footer */}
          <LandingReveal>
            <footer className="border-t border-border/20 pt-12 text-center">
              <p className="mb-2 text-sm uppercase tracking-wide text-muted-foreground">Men In Action LLC</p>
              <p className="mb-4 text-xs text-muted-foreground">© 2024–2026 · Professional Trading Education & Analysis</p>
              <button
                onClick={() => navigate('/risk-disclaimer')}
                className="text-xs text-muted-foreground underline underline-offset-4 transition-colors hover:text-destructive"
              >
                Risk Disclaimer
              </button>
            </footer>
          </LandingReveal>
        </div>
      </div>

      <ChatBot />
      <CustomerServiceChat />
    </div>
  );
};

export default Index;
