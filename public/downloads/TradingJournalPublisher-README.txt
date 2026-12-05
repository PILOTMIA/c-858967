MIA FX Labs — Trading Journal Publishers (MT4 and MT5)

COMPILED DOWNLOAD: publisher.ex5 is the supplied MT5 binary. No compilation is needed.
The download now uses the most recently supplied publisher-2.ex5, presented as publisher.ex5 for installation. The uploaded publisher.mq5 is v1.00; the separate reviewed source remains v1.01 with its existing safety fixes. Neither source has been established as the matching build for this binary.
In MT5 open File > Open Data Folder > MQL5 > Experts, save publisher.ex5 there, then refresh Expert Advisors in the Navigator or restart MT5. Follow connection steps 4–7 below.
The binary has NOT been executed, audited, or matched to the reviewed source. Its build version and behavior are unverified; do not assume it includes the source fixes described below. Test on a demo account first. MT4 now has a separate supplied binary; see below.

MT4 COMPILED DOWNLOAD: PUBLISHER_MT4.ex4
Select an MT4 account in the journal and open its Setup guide to download the supplied binary. This file does not work in MT5; the .ex5 download does not work in MT4.
Windows: in desktop MT4 use File > Open Data Folder > MQL4 > Experts and save PUBLISHER_MT4.ex4 there. Refresh Expert Advisors in the Navigator or restart MT4.
Mac: install the official desktop MT4 macOS/Wine application, then use the same in-terminal Open Data Folder > MQL4 > Experts steps. Do not open the .ex4 directly in Finder or guess a Wine path.
Official Mac installation: https://www.metatrader4.com/en/trading-platform/help/userguide/install_mac
In MT4 Tools > Options > Expert Advisors, allow WebRequest to the journal endpoint. Attach the EA to one chart on the matching account, enable AutoTrading, and configure its connection key and endpoint fields if provided. Never enter a trading password. Input names, defaults, request format, permissions and terminal behavior cannot be verified from this compiled upload; no .mq4 source was supplied. If configuration fields are absent or Last sync does not advance, use CSV import until configuration is confirmed.
Keep desktop MT4 connected and the computer awake. Web/mobile terminals cannot run this EA. Journal Live sync refreshes private records every 15 seconds while visible/online; it does not start or command either terminal EA.
Test on a demo account first. Windows/macOS MT4 execution and compatibility with the ingestion endpoint remain independently unverified.

MT5 WINDOWS AND MAC SETUP
Windows: use desktop MT5. File > Open Data Folder > MQL5 > Experts opens the correct folder; do not use the Windows program installation folder.
Mac: use the official MetaQuotes MT5 macOS installer, which configures Wine automatically. MetaQuotes lists macOS Catalina 10.15.7 or later and Apple Silicon support. The same .ex5 loads inside MT5, not directly in Finder. Inside MT5 use File > Open Data Folder > MQL5 > Experts to find the correct Wine folder, then copy publisher.ex5 there. Refresh Expert Advisors in the Navigator or restart MT5. Use the in-terminal Tools > Options > Expert Advisors menu for WebRequest permission on either OS.
Official Mac installation: https://www.metatrader5.com/en/terminal/help/start_advanced/install_mac
Official data folder guide: https://www.metatrader5.com/en/terminal/help/start_advanced/structure
MT5 Web, iPhone and Android cannot run this EA. Keep desktop MT5 connected with the EA attached and keep the computer awake; sleep or closing MT5 stops publishing. The journal website and CSV import can be used from Windows and Mac browsers.
After setup, check the EA's terminal status and confirm the journal's Last sync advances. If Mac WebRequest fails, check the allowed URL, internet connection and current official MT5/Wine installation; do not disable HTTPS or certificate checks. Test on a demo account first. This environment has no Windows/macOS MT5 terminal, so platform-specific execution is not independently verified.

OPTIONAL REVIEWED SOURCE: TradingJournalPublisher.mq5 (v1.01)

MT5 only. This is .mq5 source, not a compiled .ex5 and not an MT4 EA.
1. Download TradingJournalPublisher.mq5.
2. In MT5 open File > Open Data Folder > MQL5 > Experts. Save the file there.
3. Open it in MetaEditor and click Compile (F7) to create .ex5. Resolve any compiler errors before attaching it.
4. In MT5 Tools > Options > Expert Advisors, allow WebRequest to the publisher endpoint copied from the journal setup guide.
5. Attach to one chart on the matching MT5 account. Set ApiKey to that account's one-time journal connection key and EndpointURL to the copied endpoint. Keep keys private.
6. Default publish interval is 60 seconds (minimum 15). BatchSize must be 1–1000. StartDate defaults to January 1, 2020.
7. Check the terminal status and the journal's Last sync. Never enter trading passwords.

Reviewed source behavior (not verified for the supplied binary): the source contains no trading commands. It sends fully closed positions and current balance/equity over HTTPS; partially open positions are deferred. Repeated tickets are upserted without overwriting journal notes/tags. The one-day overlap catches recent changes, not all historical broker corrections. Use one publisher per connection.

Compatibility fixes to supplied source: valid batch bounds, HTTPS requirement, UTF-8 payload without trailing null, connection-scoped progress, volume-weighted entry/exit prices, higher volume precision, and no response body in terminal errors. Incomplete/reversal position histories pause sync rather than inventing a trade; use CSV import for those histories. Individual executions are aggregated into one closed-position record. Fee amounts are included with commission. Stop/target are those recorded on the closing deal, not a reconstruction of earlier changes.

Timestamp limitation: source approximates historical UTC using the current broker offset; broker daylight-saving/offset changes can shift older times. Verify historical timestamps against your broker records, or import CSV with explicit correct UTC times. No price, P&L, or account history is seeded.

Verification: source reviewed for the journal request format. MetaEditor compilation and a real MT5 terminal sync have NOT been verified in this environment. The supplied publisher.ex5 is available separately and is not a verified build of this source. Test on a demo account first.
