import { describe, expect, it } from "bun:test";
import { journalPath, journalViewForPath, nextJournalStep } from "../src/lib/journal/journalFlow";

describe("Journal workspace flow", () => {
  it("opens a guided home at the Journal root", () => {
    expect(journalViewForPath("/journal")).toBe("home");
    expect(journalViewForPath("/journal/")).toBe("home");
  });

  it("keeps direct links for every existing Journal tool", () => {
    expect(journalViewForPath("/journal/review")).toBe("review");
    expect(journalViewForPath("/journal/reviews")).toBe("journal");
    expect(journalViewForPath("/journal/accounts")).toBe("accounts");
    expect(journalViewForPath("/journal/compounding")).toBe("compounding");
  });

  it("uses a real review route instead of changing only local state", () => {
    expect(journalPath("review")).toBe("/journal/review");
    expect(journalPath("journal")).toBe("/journal/reviews");
  });

  it("recommends a first chart review when no reviews exist", () => {
    expect(nextJournalStep({ reviewCount: 0, accountCount: 0, hasRoadmap: false })).toBe("review");
  });

  it("recommends account setup after a review when no account is connected", () => {
    expect(nextJournalStep({ reviewCount: 1, accountCount: 0, hasRoadmap: false })).toBe("accounts");
  });

  it("recommends a roadmap after reviews and an account are present", () => {
    expect(nextJournalStep({ reviewCount: 1, accountCount: 1, hasRoadmap: false })).toBe("compounding");
  });

  it("does not claim setup is incomplete while status is loading", () => {
    expect(nextJournalStep({ reviewCount: 1, accountCount: null, hasRoadmap: null })).toBe("journal");
  });
});
