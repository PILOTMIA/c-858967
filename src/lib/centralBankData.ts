// Verified central bank policy data, transcribed from each bank's official
// website. Update VERIFIED_AS_OF and the affected entry whenever a bank
// publishes a new decision. Never add forecasts or probabilities here.
export const CENTRAL_BANK_VERIFIED_AS_OF = "2026-12-02";

export type PolicyBias = "tightening" | "easing" | "on hold";

export interface CentralBankDecision {
  date: string; // decision / effective date (YYYY-MM-DD)
  rate: number; // policy rate after the decision (upper bound for ranges)
  change: number; // percentage points
}

export interface VerifiedCentralBank {
  country: string;
  currency: string;
  centralBank: string;
  shortName: string;
  rateLabel: string; // how the bank itself states the rate
  currentRate: number;
  decisionsUrl: string;
  calendarUrl: string;
  /** Next scheduled decision date, or null when the official page gives none */
  nextMeeting: string | null;
  nextMeetingNote?: string;
  bias: PolicyBias;
  guidance: string; // paraphrase of the latest official statement
  latest: {
    date: string;
    title: string;
    vote?: string;
    keyPoints: string[];
    link: string;
    tone: "hawkish" | "dovish" | "neutral";
  };
  recentChanges: CentralBankDecision[];
  affectedPairs: string[];
}

export const VERIFIED_CENTRAL_BANKS: VerifiedCentralBank[] = [
  {
    country: "United States", currency: "USD", centralBank: "Federal Reserve (Fed)", shortName: "Federal Reserve",
    rateLabel: "3.75–4.00% target range", currentRate: 4.0,
    decisionsUrl: "https://www.federalreserve.gov/monetarypolicy/openmarket.htm",
    calendarUrl: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm",
    nextMeeting: "2026-12-09", nextMeetingNote: "FOMC meeting December 8–9, 2026",
    bias: "on hold",
    guidance: "Held in October after a September hike; two members voted for another 0.25 point increase. Inflation described as elevated.",
    latest: {
      date: "2026-10-28", title: "FOMC Statement — October 27–28, 2026", vote: "10–2",
      keyPoints: [
        "Target range maintained at 3.75–4.00%",
        "Cook and Hammack dissented in favour of a 0.25 point hike",
        "Economic activity described as expanding at a strong pace",
        "Inflation remains elevated; 2% goal reaffirmed",
      ],
      link: "https://www.federalreserve.gov/newsevents/pressreleases/monetary20261028a.htm", tone: "hawkish",
    },
    recentChanges: [
      { date: "2026-10-28", change: 0, rate: 4.0 },
      { date: "2026-09-16", change: 0.25, rate: 4.0 },
    ],
    affectedPairs: ["EURUSD", "GBPUSD", "USDJPY", "AUDUSD", "USDCAD", "USDCHF", "NZDUSD"],
  },
  {
    country: "United Kingdom", currency: "GBP", centralBank: "Bank of England (BoE)", shortName: "Bank of England",
    rateLabel: "Bank Rate 4.00%", currentRate: 4.0,
    decisionsUrl: "https://www.bankofengland.co.uk/boeapps/database/Bank-Rate.asp",
    calendarUrl: "https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates",
    nextMeeting: "2026-12-17", bias: "tightening",
    guidance: "Raised Bank Rate in November as energy prices push CPI higher; says policy is not on a pre-set path.",
    latest: {
      date: "2026-11-05", title: "Monetary Policy Summary — November 2026", vote: "8–1 (one member wanted +0.50)",
      keyPoints: [
        "Bank Rate increased by 0.25 points to 4.00%",
        "UK CPI inflation rose to 3.5% in September",
        "CPI expected to rise to around 5% by mid-2027",
        "Activity data generally stronger than expected",
      ],
      link: "https://www.bankofengland.co.uk/monetary-policy-summary-and-minutes/2026/november-2026", tone: "hawkish",
    },
    recentChanges: [
      { date: "2026-11-05", change: 0.25, rate: 4.0 },
      { date: "2025-12-18", change: -0.25, rate: 3.75 },
      { date: "2025-08-07", change: -0.25, rate: 4.0 },
    ],
    affectedPairs: ["GBPUSD", "EURGBP", "GBPJPY", "GBPAUD"],
  },
  {
    country: "Eurozone", currency: "EUR", centralBank: "European Central Bank (ECB)", shortName: "ECB",
    rateLabel: "Deposit facility 2.50%", currentRate: 2.5,
    decisionsUrl: "https://www.ecb.europa.eu/stats/policy_and_exchange_rates/key_ecb_interest_rates/html/index.en.html",
    calendarUrl: "https://www.ecb.europa.eu/press/calendars/mgcgc/html/index.en.html",
    nextMeeting: "2026-12-17", bias: "tightening",
    guidance: "Two increases in 2026 (June and September); no change to key rates since 16 September 2026.",
    latest: {
      date: "2026-09-16", title: "Key ECB interest rates — effective 16 September 2026",
      keyPoints: [
        "Deposit facility 2.50%",
        "Main refinancing operations 2.65%",
        "Marginal lending facility 2.90%",
        "Previous increase effective 17 June 2026",
      ],
      link: "https://www.ecb.europa.eu/stats/policy_and_exchange_rates/key_ecb_interest_rates/html/index.en.html", tone: "hawkish",
    },
    recentChanges: [
      { date: "2026-09-16", change: 0.25, rate: 2.5 },
      { date: "2026-06-17", change: 0.25, rate: 2.25 },
      { date: "2025-06-11", change: -0.25, rate: 2.0 },
    ],
    affectedPairs: ["EURUSD", "EURGBP", "EURJPY", "EURCHF", "EURAUD"],
  },
  {
    country: "Japan", currency: "JPY", centralBank: "Bank of Japan (BoJ)", shortName: "Bank of Japan",
    rateLabel: "Overnight call rate around 1.25%", currentRate: 1.25,
    decisionsUrl: "https://www.boj.or.jp/en/mopo/mpmdeci/index.htm",
    calendarUrl: "https://www.boj.or.jp/en/mopo/mpmsche_minu/index.htm",
    nextMeeting: "2026-12-18", nextMeetingNote: "Meeting December 17–18, 2026",
    bias: "on hold",
    guidance: "Kept the policy rate around 1.25% in October by an 8–1 vote and sped up ETF sales.",
    latest: {
      date: "2026-10-30", title: "Statement on Monetary Policy — October 30, 2026", vote: "8–1",
      keyPoints: [
        "Overnight call rate kept around 1.25%",
        "ETF sales pace raised to about 860 billion yen per year",
        "Outlook Report published the same day",
      ],
      link: "https://www.boj.or.jp/en/mopo/mpmdeci/mpr_2026/k261030a.pdf", tone: "neutral",
    },
    recentChanges: [
      { date: "2026-10-30", change: 0, rate: 1.25 },
      { date: "2026-09-18", change: 0, rate: 1.25 },
    ],
    affectedPairs: ["USDJPY", "EURJPY", "GBPJPY", "AUDJPY", "CHFJPY"],
  },
  {
    country: "Canada", currency: "CAD", centralBank: "Bank of Canada (BoC)", shortName: "Bank of Canada",
    rateLabel: "Policy rate 2.50%", currentRate: 2.5,
    decisionsUrl: "https://www.bankofcanada.ca/core-functions/monetary-policy/key-interest-rate/",
    calendarUrl: "https://www.bankofcanada.ca/press/upcoming-events/",
    nextMeeting: "2026-12-09", bias: "tightening",
    guidance: "Raised the policy rate in October; inflation expected to stay around 3% through much of 2027.",
    latest: {
      date: "2026-10-28", title: "Interest rate announcement — October 28, 2026",
      keyPoints: [
        "Policy rate raised 0.25 points to 2.50%",
        "Inflation higher than anticipated",
        "Inflation projected near 3% through much of 2027, back near 2% by mid-2028",
      ],
      link: "https://www.bankofcanada.ca/2026/10/fad-press-release-2026-10-28/", tone: "hawkish",
    },
    recentChanges: [
      { date: "2026-10-28", change: 0.25, rate: 2.5 },
      { date: "2026-09-02", change: 0, rate: 2.25 },
      { date: "2026-07-15", change: 0, rate: 2.25 },
    ],
    affectedPairs: ["USDCAD", "CADJPY", "EURCAD", "AUDCAD"],
  },
  {
    country: "Australia", currency: "AUD", centralBank: "Reserve Bank of Australia (RBA)", shortName: "RBA",
    rateLabel: "Cash rate target 4.85%", currentRate: 4.85,
    decisionsUrl: "https://www.rba.gov.au/statistics/cash-rate/",
    calendarUrl: "https://www.rba.gov.au/schedules-events/board-meeting-schedules.html",
    nextMeeting: null, nextMeetingNote: "December 2026 board meeting — see RBA schedule",
    bias: "tightening",
    guidance: "Fourth increase of 2026 in November; the Board says inflation is elevated and broadly based.",
    latest: {
      date: "2026-11-04", title: "Statement by the Monetary Policy Board — November 2026",
      keyPoints: [
        "Cash rate target raised 0.25 points to 4.85%",
        "Inflation elevated and broadly based",
        "Upside risks to inflation expectations noted",
      ],
      link: "https://www.rba.gov.au/media-releases/2026/mr-26-30.html", tone: "hawkish",
    },
    recentChanges: [
      { date: "2026-11-04", change: 0.25, rate: 4.85 },
      { date: "2026-09-30", change: 0.25, rate: 4.6 },
      { date: "2026-08-12", change: 0, rate: 4.35 },
    ],
    affectedPairs: ["AUDUSD", "AUDJPY", "AUDNZD", "EURAUD"],
  },
  {
    country: "New Zealand", currency: "NZD", centralBank: "Reserve Bank of New Zealand (RBNZ)", shortName: "RBNZ",
    rateLabel: "OCR 2.75%", currentRate: 2.75,
    decisionsUrl: "https://www.rbnz.govt.nz/monetary-policy/official-cash-rate-decisions",
    calendarUrl: "https://www.rbnz.govt.nz/monetary-policy/official-cash-rate-decisions",
    nextMeeting: null, nextMeetingNote: "Next date not listed on the RBNZ decisions page",
    bias: "on hold",
    guidance: "Held in October by a 4–3 vote; the committee agreed tighter policy is likely to be required.",
    latest: {
      date: "2026-10-28", title: "OCR held at 2.75 percent", vote: "4–3",
      keyPoints: [
        "OCR held at 2.75%",
        "Annual CPI 3.7% in the September quarter",
        "Inflation expected to rise to 4.4% in the December quarter",
        "Tighter policy likely required, conditional on the outlook",
      ],
      link: "https://www.rbnz.govt.nz/news-and-events/news/2026/10/ocr-held-at-2-75-percent", tone: "hawkish",
    },
    recentChanges: [
      { date: "2026-10-28", change: 0, rate: 2.75 },
      { date: "2026-09-02", change: 0.25, rate: 2.75 },
      { date: "2026-07-08", change: 0.25, rate: 2.5 },
    ],
    affectedPairs: ["NZDUSD", "AUDNZD", "EURNZD", "GBPNZD"],
  },
  {
    country: "Switzerland", currency: "CHF", centralBank: "Swiss National Bank (SNB)", shortName: "SNB",
    rateLabel: "SNB policy rate 0%", currentRate: 0,
    decisionsUrl: "https://www.snb.ch/en/the-snb/mandates-goals/monetary-policy/decisions",
    calendarUrl: "https://www.snb.ch/en/services-events/digital-services/event-schedule",
    nextMeeting: "2026-12-10", bias: "on hold",
    guidance: "Left the rate at 0% in September and remains willing to act in the FX market.",
    latest: {
      date: "2026-09-24", title: "Monetary policy assessment of 24 September 2026",
      keyPoints: [
        "SNB policy rate unchanged at 0%",
        "Inflation rose to 0.8% in August, driven by oil prices",
        "Willing to be active in the foreign exchange market as necessary",
      ],
      link: "https://www.snb.ch/en/publications/communication/press-releases-restricted/pre_20260924", tone: "neutral",
    },
    recentChanges: [
      { date: "2026-09-24", change: 0, rate: 0 },
      { date: "2026-06-18", change: 0, rate: 0 },
    ],
    affectedPairs: ["USDCHF", "EURCHF", "GBPCHF", "CHFJPY"],
  },
];
