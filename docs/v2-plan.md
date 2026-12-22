# StockScout v2 Plan

*Draft for review, 24 Nov 2026. Decisions recorded the same day.*

How StockScout becomes the place Indian students check before they invest: everything they need in one calm place, simple on top, with depth for those who want it. Based on research into student investors, SEBI rules, Indian market data, what pro terminals show, and the TradeWise terminal.

## Build status

Phase 1, in the agreed order. Ticked items are built (24 Nov 2026).

- [x] Wording pass: rank facts instead of verdicts, split calculator, landing example on 19 Oct 2026 closes
- [x] Start here (/start): three questions, Nifty 50 facts from our own data, Nifty 50 ETFs from three fund houses
- [x] Tip checker (/check): hype phrases, companies named, red flags from real numbers, names outside the Nifty 500
- [x] Stock page v2: TradingView Lightweight Charts (line, candles, vs Nifty 50, 50/200-day averages), worst-case line, "above its 50-day average since"
- [x] Practice mode (/practice): ₹1,00,000 of pretend money, buy and sell at the latest close, "try this idea with practice money"
- [x] Market today (/market): one-line summary, industry map, big movers, breadth
- [x] AI explainer (25 Nov 2026): "In 3 lines" under the summary on stock pages (from our own numbers, cached a day per company, loads after the page) and a 2-sentence summary on the tip checker. Any answer with a buy, sell, hold, target or prediction word outside quotes is thrown away (`factsOnly` in lib/llm.ts); both are labelled as written by AI and disappear when AI is off. Needs `GROQ_API_KEY` in Vercel.

Phase 2, built 25 Nov 2026:

- [x] Mutual funds (/funds): 1,731 Direct-Growth funds from AMFI nightly, weekly history since 2019, plain groups, fund pages
- [x] Compare (/compare): up to three companies or ETFs, chart and numbers side by side
- [x] Events: expected results dates, dividends, splits (weekly from Yahoo) on stock pages, Portfolio and Market today
- [x] Tax helper: "if you sold everything today" on Portfolio (July 2024 rates); holdings now record a "bought on" date
- [x] Lessons (/learn): twelve 2-minute lessons incl. demat and KYC; numbers link to their lesson
- [x] Results and owners: 4 years and 6 quarters of results, P/E against its own past, insiders vs institutions
- [x] Delivery % from NSE's daily file, on stock pages and as a tip-checker flag
- [ ] Weekly email: built, then switched off on 25 Nov 2026 (opt-in removed from Home; no sender domain yet). The Saturday job skips it while the RESEND_API_KEY secret is unset; the code is in backend/app/services/email_service.py
- [x] Pledged shares and fund flows: moved to Phase 3 and built there (see below)

Phase 3, started 25 Nov 2026 (sources and how data is shown):

- [x] NSE's end-of-day file is the main price source (Step 1a in the nightly job). Yahoo is now only a fallback for days NSE doesn't publish or we can't fetch. Prices are only ever appended after a stock's latest stored day, so split adjustments are never undone.
- [x] Index values from NSE's daily index file: close, P/E, P/B, dividend yield and India VIX for 16 indices, history since 2016 (table `market_daily`).
- [x] Market today: the main indices (last day, 1 year, 5 years a year) and "what the market costs against its own past" (Nifty 50 P/E chart with its middle line, P/B, dividend yield, VIX).
- [x] Sources: every data page ends with a line naming its sources and data date; /sources lists each source, how often it updates, its limits and our nightly checks.
- [x] Supabase load: market data is cached for an hour in Vercel (one database read an hour instead of one per page view).
- [x] Company results, ownership and pledges from NSE's XBRL filings, parsed ourselves (decided 25 Nov 2026: build it, free). See "Filings" below.
- [x] Ratios (P/E, P/B, ROE, profit margin, debt to equity, market value) worked out from the filings, Yahoo as fallback
- [x] Tip checker flags promoter pledges (amber from 5%, red from 25% of the promoter's shares)
- [x] Fund flows (built 25 Nov 2026, Step 1c, weekday nights): foreign (FII) and Indian (DII) institutions' net buying each day from NSE (table `fund_flows`; NSE shows only the latest day, so our history starts 23 Nov 2026), and foreign investors' net investment in shares each month since 2016 from NSDL (table `fpi_monthly`, 130 months loaded; NSDL has it back to 2002). Shown on Market today as "Big investors: buying or selling" with a monthly chart. Checked: March 2020 shows −₹61,973 Cr, the sell-off reported at the time.
- [x] Results dates from the company's own board-meeting notice to NSE (Step 1d, weekday nights, one call for the next 60 days). An announced date replaces Yahoo's estimate; pages mark the rest "estimate". Replaying October 2026: 406 of 409 Nifty 500 companies filed results within a day of the announced date. Dividends and splits still come from Yahoo (splits feed the EPS and price adjustments, so they stay on one source).
- [x] Operating margin from the filings (profit before one-offs and tax, interest added back except for lenders, other income taken out), profit and operating margins on sales net of excise duty (ITC 17.9% → 24.4%), dividend yield = dividends paid in the past year ÷ price. Checked: Infosys 21%, TCS 24.6%, Reliance 11.2% operating margin. All results filings re-read 25 Nov 2026 (500 companies), 0 errors. One known oddity: MMTC has almost no sales, so its margins read as thousands of percent.
- [x] Installable on phones: web app manifest and icons, opens full-screen from the home screen (Android: "Install app"; iPhone: Share, "Add to Home Screen"). No offline mode, since every page needs fresh data.

Usable and premium pass (9 Dec 2026):

- [x] Watchlist: "Watch" on every company and ETF page; Home lists them with the last day's move and the change since you started watching (table `watchlist`, migration 20261209100000, applied).
- [x] Home: a market strip (Nifty 50, Midcap 150, Smallcap 250 with a 3-month line), then "For you" (portfolio, watchlist, saved ideas) above the three doors once there's something to show. ETF holdings now count in Home's portfolio value (they were left out).
- [x] Portfolio, "How it's going": a yearly return (XIRR, shown only after a year), the same money in the Nifty 50 on the same days, and the worst case from the past year. "Since you bought": the latest results each company filed after your purchase, against the same quarter a year before.
- [x] Sales are now shown after excise duty on stock pages and in check-ins. ITC's excise tripled in 2026, so its sales read +44% when the real change was +4%.
- [x] Every page shows a loading skeleton at once, a friendly error with "Try again", and a "couldn't find that" page for unknown companies.
- [x] Stock page Results: a full yearly statement (sales, operating profit and margin, interest, profit before tax, one-offs, profit, EPS, cash from the business, owners' money, ROE, debt, debt to owners' money), up to six years, oldest first; and "Price against profit, over the years", a chart of the monthly P/E against its own low, middle and high. The P/E history now leaves out one-off items, as the snapshot already did (ITC's FY25 demerger gain had pulled its low down to 10; now 15).
- [x] Ideas, "Go deeper: how bumpy has this group been?": equal amounts in today's matches, held, against the Nifty 50: worst fall, worst 12 months, and how often a 12-month hold lost money. Deliberately no gains figure (no return claims about our lists), with a plain warning that today's list looked backwards flatters the idea. Companies with under three years of prices with us are left out and named.
- [x] Look: crisper card edges, one page width for dashboards, icons instead of emoji on ready-made ideas, richer empty states, the phone Portfolio summary in two columns, and a landing section showing the six other tools.

New-visitor check (22 Dec 2026). I signed up on the live site as a stranger would, on a phone-sized screen, with a throwaway inbox, and used every screen with that empty account.

What works: landing, create account, the confirmation email (arrived in seconds), first-run setup, Home, Start here, an idea in your own words (under 4 seconds, AI included), ready-made ideas, the split calculator, search, stock pages with "In 3 lines", Watch, the tip checker, add a holding, practice trades, Market, Funds, Compare, Learn, Sources, sign out and log in. No page overflowed sideways and none threw an error.

What was broken, and is fixed in code (on v1, not live until it is merged to main):

- [x] Opening the confirmation link in a different browser from the one you signed up in said "That link has expired". The email had in fact been confirmed. It now says "Your email is confirmed. Log in to get started." This is the usual path for someone who signs up inside WhatsApp's or Instagram's browser and opens the email in Gmail.
- [x] In Practice and Add Holding, the list of suggestions reopened a moment after you picked a company and covered the Shares field and the Buy button. It now stays closed, and typing a name we don't cover says so instead of showing nothing.
- [x] Search showed 37 rows with names like `C_GROWW_E4B8D0`: companies outside the Nifty 500 created by one person's holdings import, with prices stuck in July. Search now lists only Nifty 500 companies and ETFs.
- [x] An amount written in the idea sentence ("I have ₹5,000…", the landing page's own example) was ignored unless you also typed it in the amount box. It is now read from the sentence.
- [x] "Worst fall in a year: −11.7% (higher than 97% of the Nifty 500)" read as a bigger fall. It now says "a smaller fall than 97%".
- [x] The first-run screen asked for "Risk Appetite: Conservative (focus on capital preservation)". It now asks "When prices fall, which sounds like you?" with three plain answers, in the same look as the sign-up page.
- [x] The "too many emails" message said to wait a minute; the real limit is hourly, and it now says so.

Data, fixed in the live database:

- [x] 180 of the 500 companies had prices only from 21 Jul 2026 (an early history load had stopped part-way, mostly at names from K to Z). Their "worst fall in a year" was measured on five months and ranked against companies with a full year, which put them at the top of every "steady" list (LIC and Marico led "Steady big companies"). 178 now have history from Jan 2021, from Yahoo, added only before each company's first stored day and only where Yahoo's prices matched ours on the days both had (all 178 matched). Yahoo has nothing for Maharashtra Scooters or the old Tata Motors symbol. `backend/scripts/backfill_short_history.py`.
- [x] "Worst fall in a year" now needs about ten months of prices (it was computed from as little as two days), so a newly listed company is left out of that ranking instead of winning it.

Built the same day, from your answers (ship it all; keep everything behind login; next: Google sign-in, then settings and feedback):

- [x] Settings (/settings, in the sidebar and the phone's More menu): change your name and your answer to "When prices fall, which sounds like you?", change password, sign out, and delete your account. Deleting removes the account with its holdings, saved ideas, practice trades and watchlist (database function `delete_my_account`, migration 20261222120000, applied).
- [x] "Something confusing? Tell us" at the foot of every page: a short note saved with the page it was sent from (table `feedback`). To read them: Supabase, Table Editor, `feedback`. People can add notes but not read them.
- [ ] "Continue with Google" on the log-in and sign-up pages: built, and hidden until Google sign-in is switched on (see "Waiting on you", item 5). A person who comes in with Google skips the confirmation email, and the first-run screen already has their name filled in.
- [x] The email-link return page no longer follows a `next` address that points to another site.

After the backfill (checked 22 Dec 2026): 456 companies have three years or more of prices, 41 have one to three, 3 have under a year (Maharashtra Scooters, the old Tata Motors symbol, and Kwality Walls, a new listing). LIC's worst fall in a year now reads −19.5%, a smaller fall than 88% of the Nifty 500 (it read −11.7% and 97% on five months of prices). The database is at 351 MB of the free 500 MB.

Still open after this check:

- Six companies have a hole inside their price history that Yahoo can't fill either: Gujarat Gas and JB Chemicals (23 Feb to 22 Jul 2026), HEG and ICICI Prudential Life (23 Feb to 17 Jul 2026), GSPL (23 Feb to 11 May 2026) and Force Motors (6 Dec 2023 to 7 Feb 2024). Their charts show a blank stretch and their "worst fall in a year" can be wrong (Gujarat Gas shows a false 35% drop across its hole). The fix is to read those days from NSE's daily archive files; HEG also needs its split handled.

- The confirmation email is Supabase's stock one: it comes from noreply@mail.app.supabase.io, says "an application powered by Supabase" and never names StockScout. Supabase's built-in sender is also limited to 2 emails an hour for the whole project, so the third friend to sign up in the same hour gets an error. Both go away with the Resend sender (see "Waiting on you").
- The disclaimer page still describes an older product ("StockScout AI", "AI-generated insights, scores, and strategies"). It should be rewritten with the lawyer's opinion.
- Nothing can be seen without an account: a shared link to a company page or the tip checker lands on the log-in page.
- Only two accounts have ever existed (yours and the QA one), so no outsider has used the app yet.

### Waiting on you (25 Nov 2026)

1. ~~Supabase: move StockScout into its own organization~~ Done 25 Nov 2026; database and site checked afterwards.
2. **Groq key in Vercel:** add `GROQ_API_KEY` (Settings, Environment Variables, Production), then redeploy. It's the only AI variable; the model defaults to openai/gpt-oss-120b (`LLM_MODEL` overrides it).
3. **Phone app:** menu, "Install the app" (opens the install prompt, or shows the steps on iPhone).
4. **Sign-up emails through Resend (blocks inviting more than two people an hour).** In Supabase: Authentication, Emails, SMTP Settings, switch on "Enable custom SMTP". Host `smtp.resend.com`, port `465`, username `resend`, password = your Resend API key, sender name `StockScout`, sender email an address at golash.in (for example `hello@golash.in`). Then Authentication, Rate Limits: set emails per hour to 100. Then Authentication, Emails, Templates:
   - "Confirm signup": subject `Confirm your StockScout account`, and make the link `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`
   - "Reset password": subject `Reset your StockScout password`, link `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/auth/reset`
   - Authentication, URL Configuration: Site URL must be `https://stockscout-five.vercel.app`.
   These links work in any browser, not only the one used to sign up. Tell me when it's done and I'll run the sign-up test again.
   My recommendation: send as `StockScout <stockscout@golash.in>` now (any address at golash.in works, since the domain is verified), and move to a StockScout domain when you buy one. The least work for you: create a Supabase access token (supabase.com, your avatar, Account preferences, Access Tokens, Generate new token), add it to `backend/.env` as `SUPABASE_ACCESS_TOKEN=...`, and I do every step above and test it. The same token lets me switch on Google sign-in in Supabase once you have the two values from item 5.
5. **Google sign-in (about 10 minutes, once).** In console.cloud.google.com: create a project called StockScout. APIs & Services, OAuth consent screen: External, app name StockScout, your support email; then publish it ("In production") so anyone can sign in, which needs no review for name and email only. Credentials, Create credentials, OAuth client ID, Web application: authorised JavaScript origin `https://stockscout-five.vercel.app`, authorised redirect URI `https://xbrzsspffzkqyeppohoy.supabase.co/auth/v1/callback`. Copy the Client ID and Client secret into Supabase (Authentication, Sign In / Providers, Google, enable), or give them to me with the token from item 4. Then I set `NEXT_PUBLIC_GOOGLE_SIGNIN=1` in Vercel, redeploy and test. Until you own a domain, Google's screen will say "continue to xbrzsspffzkqyeppohoy.supabase.co"; it works, it just looks plain.
6. **Before going public:** a securities lawyer's opinion on the wording and features, a written request to NSE about showing its data, and a decision on research analyst registration.

### Filings: how they're read (backend/app/services/filings_service.py, Saturday Step 2d)

- **Listings** come from NSE's website API, which blocks plain scripts; we use `curl_cffi` (a browser-like client). A test run confirmed GitHub's servers can reach it. **Files** are plain downloads from nsearchives, 8 at a time.
- **Three feeds:** "Integrated Filing - Financials" (Mar 2025 onwards), the older quarterly results feed, and the annual feed (2023 to early 2025 the full-year numbers are only there). Plus the quarterly shareholding pattern.
- **Consolidated only** when a company files group results; a period with only a standalone filing on NSE is skipped, never mixed in.
- **Formats handled:** companies, banks (interest earned, capital plus reserves), insurers, NBFCs (debt includes bonds, subordinated debt and deposits); older files that point at undeclared contexts or declare the full year with the quarter's dates (the stated reporting-period dates win).
- **EPS** is stored as filed with the filing date; the app divides by splits and bonus issues after the filing date (a split before it is already in the filed EPS, e.g. Kotak's Jan 2026 split).
- **One-off items** (exceptional items plus profit from discontinued businesses, e.g. ITC Hotels, HUL ice cream) are stored separately, marked in the results tables and taken out of the profit used for P/E.
- **Ratios** in `stock_snapshot`: market value = price x share count implied by the latest quarter; P/E on the last four consecutive quarters (must end within 200 days); ROE, P/B, debt to equity against the latest yearly balance sheet. Used only when the share count is within 1.5x of Yahoo's; `ratios_source` says which applies.
- **Checked against published results:** Infosys FY24 sales ₹1,53,670 Cr and profit ₹26,233 Cr; HDFC Bank FY24 profit ₹64,062 Cr; Reliance FY24 profit ₹69,621 Cr; ITC FY21 ₹53,155 Cr and ₹13,161 Cr; JSW Steel promoter 44.3% with 12.3% pledged.
- Parsed files are recorded in `filings`, so each weekly run only reads new ones.
- **Checks against bad filings** (some companies file wrong numbers):
  - When profit lines disagree, EPS × share count picks the right one (Apar, BEML).
  - A 0 in the owners' line falls through to the next line (Nestlé, HPCL).
  - After each run, every period's implied share count (profit ÷ EPS) is compared with the company's latest four quarters:
    - Off by 20× or more, or profit and EPS of opposite sign: the row is set aside as `nse_unusual` (29 rows, e.g. Coromandel Mar 2026 filed 100× too small, Kaynes FY23).
    - Off by 5× to 20×: only that EPS is cleared (e.g. Bajaj Finance before its 2025 bonus and split).
- **First full load (25 Nov 2026):** 500 companies, 10,136 results filings and 6,586 shareholding filings, 0 errors. Results for 488 companies, ownership for 491; ratios from filings for 454, Yahoo for 46. Database 289 MB.
- [ ] Legal opinion, NSE display rights, RA registration, Pro mode, community (unchanged)

### Supabase: sharing one account with the intern prep project (checked 25 Nov 2026)

- Database size is counted **per project** (500 MB each on Free). StockScout uses 274 MB, mostly price history (199 MB) and fund NAVs (46 MB). Filling it can't fill the other project.
- Egress (data sent out, 5 GB a month), storage and monthly users are counted **per organization**. If an organization keeps going over, Supabase's fair-use policy "is generally applied to all projects of the restricted organization": paused projects, read-only databases or every API call returning 402. So StockScout going over could take the intern prep project down with it.
- Biggest StockScout egress was every page view reading the whole 500-company table (about 350 KB). That is now cached. The nightly job reads roughly 30 to 40 MB a night (about 1 GB a month).
- To remove the risk completely: create a second free organization and move StockScout into it (Project settings, General, Transfer project). The project keeps its data, URL and API keys, and the two-free-projects limit still holds since it's still two projects.

Data fixes made along the way:

- Filled a hole in price history: 235 stocks were missing 23 Feb to 21 Jul 2026 (22,314 days added).
- Nightly price repair (backend/app/services/price_cleaning.py): drops empty and bad rows, adjusts splits and bonus issues Yahoo left unadjusted. Rows changed on 24 Nov are backed up in the table `daily_prices_backup_20261124`.
- The Nifty 500 universe no longer includes 37 custom rows created by CSV imports.
- Added the Nifty 50 index and six ETFs to the nightly sync.

## Decisions (24 Nov 2026)

- **Calls:** StockScout will register its own research analyst licence later. No calls until then.
- **Phase 1 order:** as below.
- **Mutual funds:** full coverage from AMFI's daily file in Phase 2. Phase 1 adds a handful of ETFs for "Start here".
- **AI:** Groq. Key and model name to follow; the AI explainer waits for them.
- **Friend's terminal:** TradeWise ([tradewise-v1.duckdns.org](https://tradewise-v1.duckdns.org/welcome)). We take ideas, not code. See "What to bring in from TradeWise" below.

## Five decisions this plan rests on

- **Build for the nervous first-time student, delivery-only.** No futures and options on the main path. Long-term buying and holding is the whole product.
- **Every screen has three layers.** A one-line answer anyone can read, an explained card, and a full pro view behind "Go deeper".
- **No buy or sell "calls" until a SEBI-registered research analyst stands behind them.** Until then StockScout matches companies to the student's own criteria and says so.
- **All data is collected nightly into our own database,** and we move to sources that allow display to other people before going public.
- **Build next:** a wording pass on what exists, a "Start here" path, a tip checker, a richer stock page with real charts, a practice mode, and a market-today page.

## Why this can work

Young Indians are arriving in the market in large numbers, but most of them are scared, underinformed and learning from group chats. Brokers earn when people trade, so a calm, neutral guide that never executes trades has a real gap to fill.

- **59%** of new investor registrations in Apr to Jun 2026 were under 30. Under-30s are now about 38% of India's 13.2 crore investors.
- **63% vs 9.5%:** households that know about stocks and funds versus those that actually invest. Fear of loss, complexity and low trust are the top reasons (SEBI survey 2025).
- **About 7.8 crore of 23.4 crore** demat accounts made a trade in the last 12 months. Many people open an account and then freeze.
- **88 to 91%** of individual F&O traders lose money year after year. Under-30s are about 43% of those traders (SEBI studies FY22 to FY26).
- **82 stocks,** mostly small SME companies, were pumped and dumped through X, Telegram and WhatsApp in a case SEBI acted on in May 2026.
- **79%** of Gen Z households describe themselves as risk-averse. The product should lower fear, not add excitement.

Several figures come from news summaries of SEBI and NSE reports. Check them against the primary documents before quoting them publicly.

## Who it's for

Three students, often the same person at different moments.

- **The starter.** Has ₹500 to ₹5,000 a month from pocket money or a stipend. Maybe just opened a demat account. Asks: what do I do with my first money, and how do I not lose it?
- **The tip follower.** Has a demat account and buys what the group chat or a finfluencer says. Asks: is this tip safe, and how bad could it get?
- **The curious one.** Knows the basics, has read some Varsity, wants depth without a trader's terminal. Asks: show me the real numbers, charts and comparisons, explained.

## What students need, and what StockScout does about it

Ranked by importance from the research.

| # | The student's question | What StockScout does | Phase |
| --- | --- | --- | --- |
| 1 | I have my first ₹500 to ₹5,000. Index fund, ETF or a stock? | "Start here": goal, timeline and emergency-money check, then an index-ETF-first path with optional stocks on top. | 1 |
| 2 | Is this tip from my group safe? | Tip checker: type a name or paste the message, get red flags in plain words (tiny company, sudden spike, losses, heavy debt, not in the Nifty 500, hype words). | 1 |
| 3 | What does this number mean? | Tap-to-explain on every number (already built), plus 2-minute lessons linked where the number appears. | 1 and 2 |
| 4 | How bad can it get? | Worst-case line on every stock and on the portfolio: "₹1,000 here fell to ₹680 at its worst point last year." | 1 |
| 5 | Should I hold or sell? I'm panicking. | Check-ins: what changed since you bought, and whether the reasons you bought still hold. Facts, never a sell call. | 2 |
| 6 | How do I open a demat account and finish KYC? | A step-by-step guide that doesn't favour any broker, with real costs. | 2 |
| 7 | What tax do I pay on small gains? | Tax helper on holdings: short- and long-term gains explained with your own numbers. | 2 |
| 8 | Can I practise first? | Practice mode: a virtual ₹1,00,000 portfolio with real prices. | 1 |
| 9 | Keep track of it all for me. | Portfolio (built) plus a weekly 3-line email. | 2 |
| 10 | Compare two companies simply. | Side-by-side compare of 2 to 3 companies, same three layers. | 2 |

## Three layers on every screen

Layer 1 is one sentence a beginner can read. Layer 2 is a small explained card or chart. Layer 3 is the full pro view, opened only when someone taps "Go deeper". The beginner never has to see Layer 3, and the curious student never hits a wall.

| Screen | Layer 1: glance | Layer 2: understand | Layer 3: go deeper |
| --- | --- | --- | --- |
| Stock | "Profitable, borrows little, priced below its own 5-year average." | Scorecard for business, price and trend with plain percentiles; 1-year chart and 52-week range; similar companies; worst-case line. | Candle chart with volume, moving averages and RSI; compare to Nifty; financial statements; valuation history bands; ownership and pledges; events and deals. |
| Market | "Nifty up 0.6% today. Banks led, IT lagged." | Sector heatmap, biggest movers among large companies, foreign and domestic fund flows by month. | Market breadth, daily flows history, sector rotation over time, India VIX. |
| Portfolio | "Worth ₹42,300, up ₹1,200 this month." | Industry spread, health check, worst case for the whole portfolio. | Per-holding history, buy lots, annual return (XIRR), tax view. |
| Ideas | "9 companies match what you asked for." | Each company with its reasons; the rules in words; a split calculator you control. | Edit the rules yourself; historical test with honest warnings. |
| Learn | The one-line meaning next to each number. | A 2-minute lesson card with a real example. | Links to the matching Zerodha Varsity chapter for the full story. |

Patterns to copy: word labels like Tickertape's scorecard, one glanceable visual like Simply Wall St's snowflake, inline help at the moment of decision. Patterns to avoid: a single score that reads as "buy", all-green dashboards that nudge action, jargon in Layer 1.

## About "calls": what we can do and when

Buy, sell and hold views, price targets and stop-losses are "research services" under SEBI's Research Analyst rules, and giving them needs registration. Being free does not exempt us, because SEBI counts any economic benefit, direct or indirect, as payment. AI doesn't change this: if our AI says "buy X, target ₹Y", that is our call.

**Recent enforcement shows SEBI means it.** An unregistered trading "academy" was ordered to give up ₹546 crore in Dec 2025 for calls dressed up as education. Telegram channel operators were barred in Apr 2026 for a "free" channel that fed paid tips.

### The path (decided: our own licence)

- **Now (closed friend group).** No calls. StockScout shows companies that match the student's own criteria, with factual comparisons ("profit on owners' money: top 20% of the Nifty 500") instead of verdicts. The budget split is a calculator the student controls.
- **Before going public.** A wording audit across the app, data dates everywhere, a clear "information, not a recommendation" line, and one opinion from a securities lawyer.
- **Calls through our own registration.** Register the company as a research analyst once the principal officer has a graduate degree and the NISM Series XV certificate. Costs: ₹20,000 application and ₹30,000 registration for a company, plus a ₹1 lakh deposit for up to 150 clients. Ongoing work: client KYC, audits, record keeping. The part-time route probably doesn't fit a founder who also runs a stock app.
- **Fallback:** partner with a registered research analyst whose research appears under their name and number (the Smallcase, Univest and Dhan model). For this to stay possible, the platform must stay free of unregistered tips.

### Words we use and words we avoid

| Avoid | Use instead |
| --- | --- |
| Buy / sell / hold / accumulate | Matches the filters you set |
| Target ₹X, stop-loss ₹Y | Alert me if it falls below ₹Y (a level the student sets) |
| Top picks for you, best stocks to buy | Companies matching what you asked for |
| Strong business (as a verdict) | Profit on owners' money: top 20% of the Nifty 500 |
| Your plan: buy 6 ITC | Split calculator: you picked these 3, here is how ₹5,000 divides |
| AI advisor | AI explainer |
| BUY since 3 Nov (a signal) | Price above its 50-day average since 3 Nov (a fact) |
| Up 40% since we found it | (no return claims about our lists, ever) |

Community features need care too. Since Aug 2024 SEBI-registered firms may not associate with anyone giving unregistered tips or making return claims. Any community must forbid stock-specific calls and return claims.

## Data: what we use now, and what we switch to before going public

The key finding: **free to download is not the same as free to show other people.** Yahoo Finance data is for personal use. NSE's website terms forbid automated scraping, and NSE owns the market data. For a closed friend group the risk is low. Before a public launch we move to official download files and ask NSE in writing.

| Need | Now (closed group) | Before going public | Notes |
| --- | --- | --- | --- |
| Daily prices and corporate actions | Yahoo, nightly (working) | NSE and BSE end-of-day "bhavcopy" files, nightly; Yahoo as fallback | Official download files. Showing them to users still needs NSE's confirmation. |
| Delivery % (shares actually taken home) | Not yet | NSE's full bhavcopy file, which carries delivery quantity | TradeWise is built on this. Useful for the tip checker. |
| Company numbers and statements | Yahoo, weekly | Quarterly results filings (XBRL) from NSE and BSE, parsed ourselves, or a licensed vendor such as IndianAPI (from about ₹399 a month) | Screener.in, Tickertape and Trendlyne have no public API. We won't scrape them. |
| Ownership, pledges | Not yet | Quarterly shareholding filings (XBRL) | Promoter, foreign and domestic fund stakes, pledged shares. |
| Events: results dates, dividends, splits | Yahoo corporate actions | NSE and BSE announcements, cached nightly | Low volume, cached, never real-time. |
| Market: fund flows, VIX, sectors | Sector averages from our own snapshot | NSE daily reports, stored nightly to build our own history | NSE shows only the latest day, so we keep the history ourselves. |
| ETFs and mutual funds | ETF prices via Yahoo | AMFI's free daily NAV file for every fund; ETF prices from bhavcopy | Full fund coverage in Phase 2. |
| News | Yahoo news | Headline, source and link only, from publisher feeds and NSE announcements | Always link to the original. No full-article copying. |
| Charts | Recharts | TradingView Lightweight Charts, fed from our own data | Open source (Apache 2.0); shows a small TradingView credit. |
| Real-time prices | Never. Everything is labelled "as of close, date". | | NSE's delayed-data display licence reportedly costs about ₹60,000 to ₹1,10,000 a year per medium. To confirm with NSE. |

## What to bring in from TradeWise

TradeWise is an end-of-day NSE terminal with ten desks (Monitor, Research, Quant lab, Scanner, Long term, News, Edge, Portfolio, Compare, Learn). Its core idea: weight each day's price by delivery volume, and mark the day a stock's trend turns. It is built for people who study charts every evening. StockScout's student wants one answer first, so each useful panel moves into Layer 2 or 3, rewritten as facts.

| TradeWise panel | In StockScout | Where | When |
| --- | --- | --- | --- |
| Trigger status ("T50 BUY since 3 Nov") | "Price has been above its 50-day average since 3 Nov." A fact with a date, not a signal. | Stock page, trend line | Phase 1 |
| Price Chart (candles, EMA overlays, flip markers) | Candle chart with volume and 50- and 200-day averages | Stock page, Go deeper | Phase 1 |
| Alpha vs Index | "Over 1 year this share rose 12%; Nifty 50 rose 8%." Line chart rebased to 100. | Stock page, Layer 2 | Phase 1 |
| Market Monitor, Trigger Flips | Market today: day's move, sector heatmap, biggest movers among large companies | Market page | Phase 1 |
| Delivery Spikes, delivery % pane | "Lots of trading, few shares taken home" as a tip-checker flag | Tip checker, stock Layer 3 | Phase 2 (needs bhavcopy) |
| Results Calendar, NSE announcements | Events calendar on stock pages and holdings | Stock page, Portfolio | Phase 2 |
| Compare (rebased charts, worst fall, beta) | Compare 2 to 3 companies | Compare page | Phase 2 |
| Portfolio (XIRR), Exposure | Annual return and concentration in the portfolio health check | Portfolio, Layer 3 | Phase 2 |
| Learn (ten short lessons) | 2-minute lessons linked from the numbers they explain | Learn | Phase 2 |
| Market News, Stock News | Headlines with source and link | Market page, stock page | Phase 2 |
| Strategy Lab, Saved Runs | Historical test of an idea with honest warnings | Ideas, Go deeper | Phase 3 |
| Long-Term Signals with odds, Long Buy Check, reversal patterns with targets | Not included. These read as buy and sell calls. | | Only after RA registration |
| Volume Profile, TPO, drawing tools, bar replay, breakout scanner | Not included. Trader tools. | | Possible opt-in Pro mode |

A note worth passing to your friend: TradeWise's disclaimer says it isn't SEBI-registered, but labels like "BUY since" and buy/sell signals with odds on named stocks are the kind of output SEBI treats as research. A disclaimer doesn't change that once other people use it.

Also never on the main path: option chain, open interest, put-call ratio, market depth, tick-by-tick data, live gainers and losers. If ever offered, only as an opt-in Pro mode with SEBI's loss figures shown first.

## Roadmap

Effort is a rough size: S about a day, M two to four days, L a week or more.

### Phase 1: Trust and a clear start (about 2 to 3 weeks)

- **Wording pass** (S). Factual labels instead of verdicts on the stock page, a split calculator instead of "Your plan", a landing example on prices more than 30 days old, data dates everywhere.
- **Start here** (M). Goal, timeline and emergency-money check. Short-term money gets a plain explainer on savings, FDs and liquid funds. Long-term money starts with an index ETF, then optional stocks. Adds broad ETFs (Nifty 50, Nifty Next 50, gold, liquid) to our data.
- **Tip checker** (M). Type a company name or paste a forwarded message; get red flags in plain words with the numbers behind them.
- **Stock page v2** (M). Candle chart with volume and averages, compare to Nifty 50, factual scorecard, worst-case line, trend-since date, "Go deeper" for the rest.
- **Practice mode** (M). A virtual ₹1,00,000 portfolio using real prices, kept separate from the real one.
- **Market today** (S). One sentence on the day, a sector heatmap from our own data, the biggest movers among large companies.
- **AI explainer** (S). Once the Groq key is in: typed ideas, "explain this company in 3 lines", and the tip-checker summary. Always written from our numbers, never a call.

### Phase 2: Depth (about 3 to 4 weeks)

- **Mutual funds, full coverage** (M) from AMFI's daily file, with the same three layers.
- **Ownership and pledges** (M) from quarterly filings.
- **Events calendar and announcements** (M).
- **Delivery % and fund flows** (S) from NSE's daily files.
- **Compare companies** (S).
- **Tax helper** (M) on holdings.
- **Weekly email** (S) through Resend.
- **Demat and KYC guide, and 2-minute lessons** (M).
- **Valuation history bands and full financial statements** (M) once quarterly filings are parsed.

### Phase 3: Ready for the public (when the friend group is happy)

- **Data switch** (L) to bhavcopy and filings, and a written answer from NSE on display rights.
- **Legal opinion** from a securities lawyer on the final wording and features.
- **Research analyst registration**, then calls under that licence (L).
- **Opt-in Pro mode** (M) for the deeper terminal panels.
- **Moderated community** (L) with no stock-specific tips or return claims.
- **Installable phone app** (M), a progressive web app first.

## Tech changes

The architecture stays the same: Next.js on Vercel, Supabase with row-level security, and a nightly GitHub Actions job that fills the database. The app only ever reads our own database.

| Change | Why |
| --- | --- |
| ETFs added to `stocks` with an `ETF` sector, excluded from ideas | Start here, and Nifty 50 for comparisons |
| A `portfolio_kind` column on holdings (real or practice) | Practice mode without a second portfolio system |
| `lightweight-charts` package (about 35 KB) | Candles, volume, averages, with TradingView attribution |
| New tables in Phase 2: `stock_events`, `shareholding`, `fund_nav`, `market_daily` | Events, ownership, mutual funds, fund flows |
| Groq key in Vercel (`GROQ_API_KEY`) | Typed ideas and plain-language explanations |

## Sources

- [SEBI Research Analyst Regulations, consolidated to 25 Nov 2025](https://www.sebi.gov.in/sebi_data/attachdocs/aug-2026/1785912002778.pdf) and [RA FAQs, Jul 2025](https://www.sebi.gov.in/sebi_data/faqfiles/jul-2025/1753269723942.pdf)
- [SEBI guidelines for research analysts, 8 Jan 2025](https://www.sebi.gov.in/legal/circulars/jan-2025/guidelines-for-research-analysts_90634.html) (AI disclosure)
- [SEBI circular on price data for educational purposes, May 2026](https://www.sebi.gov.in/legal/circulars/may-2026/norms-for-sharing-and-usage-of-price-data-for-educational-purposes_101293.html)
- [Business Standard on the ₹546 crore order, Dec 2025](https://www.business-standard.com/amp/markets/news/avadhut-sathe-finfluencer-sebi-ban-disgorgement-unregistered-advisory-125120500178_1.html) and [ANI on the May 2026 pump-and-dump case](https://aninews.in/news/business/sebi-cracks-down-on-finfluencer-pump-and-dump-network-warns-retail-investors-against-social-media-stock-tips20260523110908/)
- [NSE Market Pulse, Jan 2026](https://nsearchives.nseindia.com/web/mediaattachment/2026-01/Market_Pulse_January_2026_FINAL.pdf) and [SEBI Investor Survey 2025 coverage](https://www.business-standard.com/markets/news/two-thirds-of-domestic-households-aware-of-securities-products-sebi-survey-126012100349_1.html)
- [SEBI F&O loss study coverage, FY25](https://www.business-standard.com/amp/markets/news/net-losses-of-traders-in-fo-widens-in-fy25-sebi-study-125070701221_1.html)
- [NSE terms of use](https://www.nseindia.com/static/nse-terms-of-use) and [NSE delayed-data tariff](https://archives.nseindia.com/content/press/Snapshot_15_delayed_data.pdf)
- [AMFI daily NAV file](https://portal.amfiindia.com/spages/NAVAll.txt)
- [TradingView Lightweight Charts](https://github.com/tradingview/lightweight-charts)
- [CMU: design patterns of trading apps and their effect on investing behaviour](https://www.cs.cmu.edu/~chinmayk/assets/pdfs/Design_Patterns_of_Trading_Apps_and_Their_Effects_on_Investing_Behaviors_accepted.pdf)

The SEBI analysis is a careful reading of the rules, not legal advice; get a securities lawyer's opinion before a public launch or any calls.
