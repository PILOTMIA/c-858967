export type JournalView = "home" | "review" | "journal" | "accounts" | "compounding";

export function journalViewForPath(pathname: string): JournalView {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/journal/review") return "review";
  if (path === "/journal/reviews") return "journal";
  if (path === "/journal/accounts") return "accounts";
  if (path === "/journal/compounding") return "compounding";
  return "home";
}

export function journalPath(view: JournalView): string {
  if (view === "review") return "/journal/review";
  if (view === "journal") return "/journal/reviews";
  if (view === "accounts") return "/journal/accounts";
  if (view === "compounding") return "/journal/compounding";
  return "/journal";
}

export function nextJournalStep({ reviewCount, accountCount, hasRoadmap }: {
  reviewCount: number;
  accountCount: number | null;
  hasRoadmap: boolean | null;
}): Exclude<JournalView, "home"> {
  if (reviewCount === 0) return "review";
  if (accountCount === 0) return "accounts";
  if (hasRoadmap === false) return "compounding";
  if (accountCount === null || hasRoadmap === null) return "journal";
  return "accounts";
}
