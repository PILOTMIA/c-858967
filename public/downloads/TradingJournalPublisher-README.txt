MIA FX Labs — Trading Journal Publisher (MT5)

COMPILED DOWNLOAD: publisher.ex5 is the supplied MT5 binary. No compilation is needed.
In MT5 open File > Open Data Folder > MQL5 > Experts, save publisher.ex5 there, then refresh Expert Advisors in the Navigator or restart MT5. Follow connection steps 4–7 below.
The binary has NOT been executed, audited, or matched to the reviewed source. Its build version and behavior are unverified; do not assume it includes the source fixes described below. Test on a demo account first. No MT4 binary is supplied.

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
