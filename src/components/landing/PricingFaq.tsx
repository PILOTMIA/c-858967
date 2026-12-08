import { useNavigate } from "react-router-dom";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import ClientSignup from "@/components/ClientSignup";
import { ArrowRight, Check, Crown } from "lucide-react";
import { LANDING_SAMPLE_METRICS } from "@/lib/landing/chapters";

const TIERS = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    cadence: "forever",
    note: "Everything the site publishes today.",
    features: [
      "Live market analysis and heat maps",
      "COT positioning and the Pair Analyzer",
      "Central bank rates, minutes and news",
      "Education and the free MT4 indicator",
    ],
    cta: "market-analysis" as const,
  },
  {
    id: "pro",
    name: "Pro",
    price: "$49",
    cadence: "per month",
    note: "The guided workspace, opening to the waitlist.",
    features: [
      "Weekly Playbook focus market",
      "Trading Journal with AI chart reviews",
      "Private compounding roadmap",
      "VIP signal access",
    ],
    cta: "waitlist" as const,
  },
];

const FAQ_ITEMS = [
  {
    question: "Is MIA FX Labs a signal service?",
    answer:
      "It is an analysis and education workspace. COT positioning is delayed weekly evidence from public reports, and nothing published here is a guaranteed trade instruction.",
  },
  {
    question: "Where do the numbers come from?",
    answer:
      "Positioning comes from CFTC Commitments of Traders reports, macro figures from published official series, and prices from live quote providers. Each panel shows its own source and timestamp.",
  },
  {
    question: "Does it place trades for me?",
    answer:
      "No. The platform never opens, modifies or closes an order. Journal sync only reads your own account history, and you choose what to share.",
  },
  {
    question: "What happens to my account data?",
    answer:
      "Journal records stay private to your account. Shared reports are opt-in and leave out account numbers, tickets, comments and credentials.",
  },
  {
    question: "When does Pro open?",
    answer:
      "Pro is priced at $49 per month and opens to waitlist members first. The waitlist uses the existing VIP request flow, so no new account or payment details are collected here.",
  },
];

const PricingFaq = () => {
  const navigate = useNavigate();
  const sampleLabel = LANDING_SAMPLE_METRICS[0].sampleLabel;

  return (
    <div className="space-y-10">
      <section id="pricing">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-3xl font-extrabold tracking-[-0.035em] text-foreground sm:text-4xl">
            Free and Pro
          </h2>
          <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
            Pro opens to the waitlist first
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {TIERS.map((tier) => {
            const highlighted = tier.id === "pro";
            return (
              <div
                key={tier.id}
                className={`landing-glass relative rounded-2xl border p-6 ${
                  highlighted ? "landing-tier-pro border-primary/50" : "border-border/70"
                }`}
              >
                {highlighted && (
                  <span className="landing-tier-flag">
                    <Crown className="mr-1.5 h-3.5 w-3.5" /> Pro
                  </span>
                )}

                <span className="block text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  {tier.name}
                </span>
                <span className="mt-3 flex items-baseline gap-2">
                  <span className="text-4xl font-black tracking-[-0.04em] text-foreground">{tier.price}</span>
                  <span className="text-sm text-muted-foreground">{tier.cadence}</span>
                </span>
                <span className="mt-2 block text-sm text-muted-foreground">{tier.note}</span>

                <ul className="mt-5 space-y-2.5">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                      <Check className={`mt-0.5 h-4 w-4 shrink-0 ${highlighted ? "text-primary" : "text-muted-foreground/60"}`} />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                {highlighted ? (
                  <Button
                    className="mt-6 w-full"
                    onClick={() => {
                      document.getElementById("waitlist")?.scrollIntoView({ behavior: "smooth", block: "center" });
                    }}
                  >
                    Join the waitlist <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    className="mt-6 w-full"
                    onClick={() => navigate(`/${tier.cta}`)}
                  >
                    Open market analysis <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section id="faq">
        <h2 className="mb-4 text-3xl font-extrabold tracking-[-0.035em] text-foreground sm:text-4xl">
          Questions
        </h2>
        <Accordion type="single" collapsible className="landing-glass rounded-2xl border border-border/70 px-5">
          {FAQ_ITEMS.map((item, index) => (
            <AccordionItem key={item.question} value={`item-${index}`} className="border-border/60">
              <AccordionTrigger className="text-left text-base font-semibold text-foreground hover:no-underline">
                {item.question}
              </AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <section id="waitlist">
        <div className="landing-glass landing-waitlist relative overflow-hidden rounded-2xl border border-primary/40 p-8 text-center sm:p-12">
          <span className="landing-sample-badge absolute right-5 top-5">{sampleLabel}</span>
          <h2 className="text-3xl font-extrabold tracking-[-0.035em] text-foreground sm:text-4xl">
            Join the waitlist
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-base text-muted-foreground">
            Pro opens to waitlist members first. Requests go through the same VIP access flow you
            already know.
          </p>
          <div className="mt-7 flex justify-center">
            <ClientSignup />
          </div>
          <button
            type="button"
            onClick={() => navigate("/risk-disclaimer")}
            className="mt-6 text-xs text-muted-foreground underline underline-offset-4 transition-colors hover:text-destructive"
          >
            Read the risk disclaimer first
          </button>
        </div>
      </section>
    </div>
  );
};

export default PricingFaq;
