/**
 * Landing-page scroll narrative data.
 *
 * Every figure shown in the cinematic sections is sample data: `sampleLabel`
 * must stay non-empty so an invented number can never render unlabelled.
 */

export type LandingSectionId =
  | "overview"
  | "market-data"
  | "yield-impact"
  | "gold-usd"
  | "bank-rates"
  | "daily-news"
  | "features"
  | "upload"
  | "edge-leak"
  | "coach"
  | "sync"
  | "pricing"
  | "faq"
  | "waitlist";

export type LandingSection = {
  id: LandingSectionId;
  name: string;
};

/** Order the side HUD follows as the visitor scrolls. */
export const LANDING_SECTIONS: LandingSection[] = [
  { id: "overview", name: "Overview" },
  { id: "market-data", name: "COT positioning" },
  { id: "yield-impact", name: "US 10Y yield impact" },
  { id: "gold-usd", name: "Gold vs USD" },
  { id: "bank-rates", name: "Central bank rates" },
  { id: "daily-news", name: "Daily news" },
  { id: "features", name: "What's inside" },
  { id: "upload", name: "Upload a chart" },
  { id: "edge-leak", name: "Edge leak" },
  { id: "coach", name: "Weekly coach" },
  { id: "sync", name: "Verified sync" },
  { id: "pricing", name: "Pricing" },
  { id: "faq", name: "Questions" },
  { id: "waitlist", name: "Waitlist" },
];

export type LandingChapterId = "upload" | "edge-leak" | "coach" | "sync";

export type LandingChapter = {
  id: LandingChapterId;
  name: string;
  title: string;
  copy: string;
};

export const LANDING_CHAPTERS: LandingChapter[] = [
  {
    id: "upload",
    name: "Upload a chart",
    title: "Upload a chart, get a trade",
    copy: "Drop in a chart image and the review fills in pair, direction, entry, stop and target before you confirm anything.",
  },
  {
    id: "edge-leak",
    name: "Edge leak",
    title: "Edge leak in US dollars",
    copy: "See what one repeated mistake costs when the same leak runs across every trade you take.",
  },
  {
    id: "coach",
    name: "Weekly coach",
    title: "Weekly coach",
    copy: "Three weekly notes: what worked, what leaked, and what to practise next.",
  },
  {
    id: "sync",
    name: "Verified sync",
    title: "Verified sync",
    copy: "MT4/MT5 reads stay private to your account until you choose to share a report.",
  },
];

export type SampleMetric = {
  id: string;
  value: number;
  prefix: string;
  suffix: string;
  decimals: number;
  caption: string;
  sampleLabel: string;
};

/** Sample figures used by the hero dashboard and the edge-leak chapter. */
export const LANDING_SAMPLE_METRICS: SampleMetric[] = [
  {
    id: "hero-equity",
    value: 18.4,
    prefix: "+",
    suffix: "%",
    decimals: 1,
    caption: "Equity curve",
    sampleLabel: "Sample data",
  },
  {
    id: "hero-trades",
    value: 42,
    prefix: "",
    suffix: "",
    decimals: 0,
    caption: "Trades reviewed",
    sampleLabel: "Sample data",
  },
  {
    id: "hero-setups",
    value: 76,
    prefix: "",
    suffix: "%",
    decimals: 0,
    caption: "Setups in plan",
    sampleLabel: "Sample data",
  },
  {
    id: "edge-leak",
    value: 1240,
    prefix: "$",
    suffix: "",
    decimals: 0,
    caption: "Edge leak in US dollars",
    sampleLabel: "Sample data",
  },
];

export const formatSampleMetric = (metric: SampleMetric, value: number) =>
  `${metric.prefix}${value.toFixed(metric.decimals)}${metric.suffix}`;
