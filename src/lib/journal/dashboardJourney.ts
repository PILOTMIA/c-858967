import { netProfit, type AccountTrade } from "./accountAnalytics";

/** Close-date grouping stays UTC; local time is presentation only. */
export function dayTrades(trades: AccountTrade[], day: string) {
  return trades.filter(trade => new Date(trade.closeTime).toISOString().slice(0, 10) === day)
    .sort((a, b) => Date.parse(a.closeTime) - Date.parse(b.closeTime));
}

export function dailySummary(trades: AccountTrade[]) {
  return {
    net: trades.reduce((sum, trade) => sum + netProfit(trade), 0),
    volume: trades.reduce((sum, trade) => sum + trade.volume, 0),
    wins: trades.filter(trade => netProfit(trade) > 0).length,
    losses: trades.filter(trade => netProfit(trade) < 0).length,
    flat: trades.filter(trade => netProfit(trade) === 0).length,
  };
}

/** Bounded quality milestones: importing more trades or earning more never adds XP. */
export function accountJourney(trades: AccountTrade[]) {
  const reflected = trades.some(trade => trade.notes.trim().length >= 20);
  const tagged = trades.some(trade => trade.tags.some(tag => tag.trim().length > 0));
  const lossReviewed = trades.some(trade => netProfit(trade) < 0 && trade.notes.trim().length >= 20);
  const quests = [
    { id: "reflect", title: "Reflector", task: "Add a thoughtful trade note", done: reflected, xp: 40 },
    { id: "tag", title: "Pattern Finder", task: "Tag a trade for later comparison", done: tagged, xp: 30 },
    { id: "learn", title: "Resilient Learner", task: "Reflect on a losing trade", done: lossReviewed, xp: 50 },
  ];
  const xp = quests.reduce((sum, quest) => sum + (quest.done ? quest.xp : 0), 0);
  return { quests, xp, maxXp: 120, completed: quests.filter(quest => quest.done).length };
}

/** This is closed-trade P&L, never a reconstructed balance or account equity. */
export function closedProfitCurve(trades: AccountTrade[]) {
  let cumulative = 0;
  return [...trades].sort((a, b) => Date.parse(a.closeTime) - Date.parse(b.closeTime)).map(trade => {
    cumulative += netProfit(trade);
    return { syncedAt: trade.closeTime, net: cumulative };
  });
}