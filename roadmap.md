## Directly embedded scroll video
- [x] Prepare muted currentTime scrubbing, hero-first bounded loading, section-near loading, persistent canvas fallbacks and loading indicator without touching copy, routes, auth or market reads.
- [x] Inspect and compress the three newly rendered 7-second clips: sampled originals and compressed frames contain abstract charts rather than readable prices or rates; all three compressed files decode successfully. Muted 960x540, 24 FPS, six-frame keyframe copies measure hero 727,230 bytes, gold 1,272,877 bytes and rates/yields 1,295,543 bytes, within their respective caps. Temporary copies are under /tmp/mia-integrate; originals remain in Files. No new footage was generated.
- [x] Embed all three clips via Lovable website assets as requested December 11, bypassing public-bucket settings without committing binaries. Hero 813,367 bytes, gold 1,252,922 bytes and rates/yields 1,498,341 bytes remain within download caps; live data, copy, routes and auth are unchanged. Real-asset browser checks at 969px confirm hero-first loading and advancing seeks in hero/yield/gold/bank sections with no runtime errors; phone and reduced-motion make no video requests. Nine tests and changed-file lint pass; preview build OK.
- [x] Verify persistent canvases, zero missing-media requests, desktop/phone/data-saver/reduced-motion behavior and existing Playbook link; temporary decoder fixture verifies hero-first loading, forward/reverse seeks, lazy section loading, loading indicator and failed-load fallback. Nine tests, changed-file lint and preview build pass. Test footage stays outside the repository and storage.
- [ ] Measure total production initial transfer under 3 MB after publication. The compressed hero is 813,367 bytes and lower clips never preload on initial page load; development transfer is not a production measurement.

## Blue and gold cinematic market presentation
- [x] Update homepage atmosphere, letter reveals, dashboard assembly and gold progress/HUD without changing existing copy, routes, authentication or feeds.
- [x] Animate existing COT bars and add explicitly labelled sample yield/gold/rates/news illustrations; preserve all existing content. Keep sample visuals separate from real market observations.
- [x] Verify 1440px desktop, 390px phone and 1065px reduced-motion layouts, canvas response, all five section names and existing Playbook destination; no overflow or browser errors. Resolve hero button/dashboard overlap and soften gold texture after visual review. Changed-file lint, 15 regressions and preview build pass. Reuse existing Motion and Lenis; no new libraries.

## December 1 COT reconciliation and US dollar display
- [x] Reconcile six reports: all 28 tracked markets and 112 fields already matched December 1; protect confirmed rows as verified uploads, populate contract shares and preserve November 24 history and category-matched changes.
- [x] Replace the homepage pound sample with a clearly labelled US dollar sample; preserve original broker-account currencies.
- [x] Verify database readback and all 28 public COT API results, healthy 28/28 checks, December COT/Playbook pages and the dollar sample; 26 regression tests pass, no browser errors, build clean. Refresh 17 quotes, 30 news articles, 15 rhythm markets, VIX and BLS feeds; FRED-backed observations remain unavailable under the existing credential limitation below.

## Cinematic landing scroll experience (MIA FX Labs name kept)
- [x] Rebuild the homepage as a scroll-driven experience: the hero canvas where candlesticks and data particles assemble into the MIA FX Labs dashboard, the letter-by-letter "Beyond the trade." tagline, four pinned chapters (upload, edge leak, weekly coach, verified sync), Free vs Pro at $49 per month, the FAQ accordion and a waitlist CTA that reuses the existing VIP request flow.
- [x] Keep copy, routes and authentication unchanged; label every invented figure as sample data; add Lenis smooth scroll, the side section HUD and the progress bar; green brand accent with the blue cinematic layer.
- [x] Pass the landing chapter tests plus desktop, reduced-motion and 390px browser checks with no overflow or console errors; phone chapter cards render at full visibility.
- [ ] Verify the 85+ Lighthouse target on the published production build (the unthrottled desktop development audit scored 48).

## Landing page visual upgrade
- [x] Add the navy/blue atmosphere, progress bar, hero word reveals, staggered sections, animated market figures and pinned desktop feature story without changing copy, routes or auth.
- [x] Verify desktop/phone scrolling and destinations, real-value counters, reduced-motion behavior, mobile parallax/blur removal, clean lint/build and no overflow or browser errors.
- [ ] Verify the 85+ Lighthouse target on the published production build: the unthrottled desktop development audit scored 48 (2.3s FCP, 3.4s LCP, 10ms blocking, 0.366 CLS); development module loading and CSS-injected glow movement dominate that result.

## Simpler Journal flow
- [x] Add a guided Journal home that separates chart reviews, connected-account analytics and compounding into clear tasks.
- [x] Reduce competing panels, preserve gamification in collapsed detail, and make routes/next steps consistent on desktop and phones.
- [x] Pass 90 Journal tests and isolated mock-data browser checks without touching trader records or creating accounts; real signed-in persistence remains covered by the existing access limitation below.

## Lot-size assumptions and signed-in persistence check
- [x] Clarify the balance, pip-cost, fee and broker-limit assumptions; place a prominent non-guarantee risk warning directly below the estimated size.
- [ ] Verify real signed-in plan/session save and reload: temporary test accounts are disallowed and no auth account matches the requesting user. No other trader's data may be used.

## Private 60-session compounding roadmap
- [x] Audit all 549 workbook formulas and add an adjustable 60-session growth/withdrawal schedule, actual session balances and broker-cost lot sizing; omit stale caches, tax estimates and typed lot/leverage recommendations.
- [x] Add owner-only plan persistence, observed account balance resizing, opt-in foreground refresh, confirmed session recording and a Journal Compounding view.
- [x] Pass 39 tests and changed-file lint; preview build clean. Isolated desktop/390px test-data walkthrough verifies growth inputs, rising/falling lot size, confirmation, simulated save/reload, zero-balance/loss records, checkpoint browsing, CSV and undo/restart without overflow or runtime errors.
- [ ] Verify authenticated private save/readback and second-account isolation: no matching owner session; temporary test-account creation was declined. Simulated persistence is not a database verification.

## Journal focus and learning quests
- [x] Simplify account analytics into Overview, Performance & COT, and Trade Log; add pair focus and daily trade inspector.
- [x] Add reflection-based quests without rewarding profits, risk or trading frequency; 57 tests and lint pass, preview build clean. Isolated test-data desktop/390px checks cover day totals, pair filters, review opening, search and rendered chart without overflow/errors.
- [ ] Verify signed-in account data and note-save readback: no matching owner session; temporary test-account creation was declined.

## Performance-based improvement plans
- [x] Add evidence-based strengths, weak spots, strategy experiments, holding-time guidance and historical pip context, including losing/limited data.
- [x] Add user-controlled risk/stop-cost lot sizing without invented execution levels or promised returns; 54 tests pass, lint/build clean, isolated desktop/390px controls verify sizing, timeframe selection and positive/loss/empty states without overflow or errors. Signed-in own-account walkthrough unavailable: no matching account session.

## Journal behavior and COT alignment
- [x] Add button-based custom tags, tag filtering/performance, valid stop/target risk-reward metrics, win/loss streaks and closed-trade drawdown insights.
- [x] Match trades to historical shared COT reports available at entry; summarize aligned/opposed outcomes, a transparent 60/40 behavior score and improvement guidance without claiming actual institutional status or entry signals.
- [x] Pass 59 journal tests and changed-file lint; populated real-COT desktop/390px checks cover 24 matched trades, tag filtering/editing, private-safe exports and no overflow/errors. No signed-in save or second-account walkthrough was run; ingestion and access controls were unchanged.

## MT4 Publisher
- [x] Add supplied MT4 binary alongside MT5, platform-specific Windows/Mac setup and MT4 Live sync eligibility without changing ingestion or private records.
- [x] Pass 34 Journal tests and lint; isolated desktop/390px MT4 guide, matching download filename, Mac tab, enabled sync and preserved MT5 source/download checked with no overflow. Hosted download readback was unavailable; no signed-in or real-terminal flow exercised.
- [ ] Verify supplied MT4 EA inputs and real terminal publishing on Windows/macOS: blocked by unavailable MT4 source and terminals.

## Windows and Mac Publisher
- [x] Review latest uploads, refresh compiled download without regressing reviewed source, and add Windows/Mac desktop installation, sleep and WebRequest guidance.
- [x] Pass 32 journal regressions and lint; preview builds cleanly. Isolated desktop/390px setup tabs and download filename verified, with readable phone screenshot and no horizontal overflow; no private account or terminal flow exercised.
- [ ] Independently verify the latest binary in Windows and macOS MT5: blocked by unavailable operating-system terminals and matching build evidence.

## Local trading sessions
- [x] Replace fixed UTC windows with London, New York, Asia (Tokyo) and Sydney sessions, with DST-aware local hours and explicit overlaps.
- [x] Add country/state/city time zone selection, device detection, retained preference and matching performance CSV.
- [x] Pass 32 tests for session boundaries, DST changes, overnight dates, exports and analytics regressions; isolated populated desktop/phone selection has no overflow or page errors. Signed-in connected-account flow remains unverified because temporary test-member creation was declined.

## Journal performance and publication
- [x] Add entry-time session/hour win rates, holding-time breakdowns and filtered performance-summary CSV.
- [x] Pass 21 tests and populated test-data desktop/phone views, filters and downloaded CSV; no overflow or page errors. Signed-in real-data walkthrough was not verified because temporary test-member creation was declined.
- [ ] Publish the updated site: basic security checks passed, but the publish request was declined; awaiting permission.

## Pair-tool calculation audit
- [x] Check all 72 currency orientations: preserve selected price direction, compose exact relative/inverse returns, use shared COT score scales and measured contract shares, and match history by full report dates.
- [x] Fix missing-input scoring, inconsistent net labels, pip conversion and negative/blank inputs. All 67 tests passed; browser checks verified JPYUSD/USDJPY prices, GBPJPY 58.1% measured share, EURUSD and JPY pip/stop values, invalid inputs and readable phone calculator; no page errors. FRED observations remain unavailable and excluded.

## November 17 COT and API update
- [x] Reconcile all six uploads: 28 markets, 112 fields and November 10 deltas match; mark rows verified without changing values.
- [x] Refresh price (17 quotes), dated news, COT, rhythm, VIX, BLS payroll/inflation and AI connections. FRED replacement declined; remove substitute macro values and unsupported scorecard evidence.
- [x] All 60 tests passed; populated November 17 COT/Playbook, chart labels, news source links, ticker refresh and phone layout checked with no page errors. Current-week mover cards exclude older report weeks.

## Current COT consistency
- [x] Remove older editorial scenarios and unsupported fixed gold/yield claims from current COT guidance; preserve real market conflicts and risk warnings.
- [x] Verify all 28 November 3 positions against the upload and populated public COT/Playbook views; distinguish report age from missing data. Tests passed and no browser errors observed.

## November 3 COT and feed update
- [x] Reconcile six November 3 reports: all 28 markets and 112 position/change fields matched; protect rows as verified uploads.
- [x] Refresh price, news, rhythm, VIX, COT, health and macro feeds; remove invented news, gold/yield histories and unverified summary yields.
- [x] Verify November 3 COT and Playbook, observed gold quotes, dated news, Jobs/Inflation charts, GDP/Bond unavailable states and mobile news; all 55 tests passed.

## Ticker and API refresh
- [x] Update the top ticker with source observation timestamps; verify all 17 instruments return API prices.
- [x] Invoke price, news, rhythm, VIX, COT, health, and BLS macro feeds; add mounted-query refreshes at Arizona checkpoints.
- [ ] Restore FRED-backed macro feeds: blocked by invalid saved FRED key; secure replacement was declined again November 21. Failed observations return null; scorecard excludes missing evidence. GDP/Bond and Treasury summaries show unavailable states; FRED data is not certified current.
- [x] Remove synthetic forex history and gold comparison history, test freshness rules, and verify ticker refresh and narrow-screen fit.

## October 27 COT update
- [x] Reconcile all six supplied reports; all 28 tracked markets already matched, now protected as verified uploads.
- [x] Improve COT freshness labels, tooltip contrast, and chart spacing without changing trade rules.
- [x] Test all stored positions and weekly changes; verify populated October 27 COT and Playbook views.

## Compounding planner
- [x] Simplify lot sizing, hide technical broker settings by default, and verify calculations remain unchanged.
- [x] Add stop-based lot sizing and per-session lots using verified currency conversions and broker contract settings.
- [x] Test sizing and verify the populated lot-sizing flow and exports.
- [x] Move the planner to its own navigable page and confirm existing production analytics provides page-path breakdowns; new-page traffic will appear after publication and visits.
- [x] Add adjustable session-based projection, risk amounts, chart, and downloadable session sheet to Trading Tools.
- [x] Test the supplied example and verify calculator interactions and dark-mode readability.

## Bitcoin ending-diagonal scenario
- [x] Add the nearer-term pullback diagram and confirmation sequence, preserving the distinction from the later pullback.
- [x] Test new supplied levels and verify the pullback chart opens.
- [x] Add an original two-week Bitcoin diagram, attributed thesis, three-stage path and invalidation.
- [x] Test supplied levels and verify chart enlargement and preview rendering.

## USDCHF conditional chart setup
- [x] Replace the uploaded public-facing chart with an original, clearly labelled scenario diagram and verify it opens.
- [x] Add the supplied chart and plain-language entry, invalidation, targets, and wait conditions to the Playbook.
- [x] Verify the chart opens and scenario levels remain attributed rather than live signals (local browser used uploaded bytes because hosted asset serving is unavailable on localhost).

## October 13 COT and entry timing
- [x] Reconcile uploaded October 13 reports and persist matching positions and weekly changes.
- [x] Unify trade direction and present conditional timing, wait reasons, and honest source confidence.
- [x] Test decision rules and verify populated pages and preview status.

## Weekly Playbook and automatic COT refresh
- [x] Build a unified Weekly Playbook with top COT squeezes, sentiment, and upcoming reports.
- [x] Make all COT panels refresh from the shared database feed every morning.
- [x] Schedule the upstream COT synchronization and verify both UI and data flow.

## September 15 COT update and full-site redesign
- [x] Import and validate the September 15 financial, metals, energy, agriculture, index, and volatility positioning.
- [x] Replace stale and duplicated COT data paths with the shared stored feed.
- [x] Build the Hyper-Quant tactical design system and shared freshness, change, conviction, and conflict controls.
- [x] Redesign all primary trading and research pages with consistent responsive information hierarchy.
- [x] Verify trade guidance, history, charts, mobile layouts, edge functions, and data-health states.

## Connected-account analytics
- [x] Add opt-in Live sync with safe foreground polling, pause, observed Publisher status and refresh error preservation; no terminal control or trading commands.
- [x] Replace the Publisher placeholder with reviewed MT5 source and download/setup instructions; keep MT4 on CSV and disclose timestamp/reversal limitations.
- [x] Add supplied publisher.ex5 through the asset flow and simplify installation; download matches all 20,612 uploaded bytes, 19 journal tests pass, and preview builds cleanly. Signed-in guide remains unverified; reviewed source stays separate from the unverified binary.
- [ ] Verify Publisher binary/source equivalence and sync in a real MT5 demo terminal: blocked by unavailable MetaEditor/terminal and matching build evidence.
- [x] Add private MT4/MT5 accounts, one-time hashed connection keys, setup guide and sync status.
- [x] Build authenticated/API-key ingestion with duplicate-safe trades, balance/equity snapshots and CSV column mapping.
- [x] Add per-account and same-currency combined analytics, filters, history, calendar, notes/tags and optional shared reports; shared reports include notes/tags but never account numbers, tickets, comments, magic numbers or credentials.
- [x] Pass 24 journal tests; verify live duplicate imports, note preservation, disabled/enabled share links, sanitized responses, cleanup and dark phone/desktop report layout. Publisher MT5 source download now verified; 19 journal regression tests pass.
- [ ] Signed-in account-creation/browser walkthrough: blocked because temporary test-member creation was declined; unauthenticated creation correctly returned 401.

## Trading Journal (in progress)
- [x] Account cleanup: daily sweep removes trades and chart images of deleted accounts
- [x] Bring-your-own Anthropic key (tab memory only, header per request); no site-wide key
- [x] Manual journal mode (no AI), including outcome field
- [x] Keep per-minute limit; drop daily cap
- [x] Two-account isolation test
