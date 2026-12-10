# Longshot roadmap (deadline 15 Dec 2026, 23:59 UTC)

Principle: **Longshot prices tokens, it doesn't pick them.** No shared call, no crowd, score calibration not P&L.

## Decisions (11 Dec)
- **10× = touched within 30 days, auto-sell at 10×.** A twin counts as a hit if an hourly close reached 10× its
  day-3 price before day 33. Its realised multiple is 10 if it hit, otherwise its day-33 price.
- **Daily board + personal deal.** Every day the server prices 10–20 young pools (the board). Each user is dealt one
  shot from it, fixed per user per day. Market tab shows the whole board; search prices any pool you bring.
- **Live repricing.** A shot is priced when dealt; opening it later shows current odds ("odds moved since dealt").
- **Paper only for the demo.** Live toggle shows the caps and "coming soon".
- **Share resolved shots only** (anti-hype card with the full outcome bar).
- **Practice mode.** Play the past ~60 days on history: decide Take/Pass, the shot resolves instantly. Priced only from
  twins whose outcome was known on that day (no lookahead). Feeds the Brier score from day one.
- **Brier.** Take = model p × 1.5, Pass = model p × 0.5 (clamped), event = hit 10×. Benchmark = base rate alone.

## Build 1: "X update" (target 12 Dec), stable on a phone via Expo Go
- [x] Twins outcome: touched-10× + realised multiple (rebuilt from cache, 0 API calls)
- [x] Server: `/board`, `/deal?user=`, repricing, `/search?q=` (token or pool address)
- [x] Server: `/practice?user=` (no-lookahead replay)
- [x] App: Today uses the personal deal, shows "odds moved since dealt"
- [x] App: Market tab = today's board
- [x] App: search on Home → odds for any pool
- [x] App: practice mode + Brier score in My shots
- [ ] Deploy server to Render (needs a GitHub remote)
- [ ] Record on phone, post on X

## Build 2: wallet (target 13 Dec)
- [ ] Dev build (EAS / local gradle) with Mobile Wallet Adapter, Seed Vault on Seeker
- [ ] Wallet value on Home, Assets tab = holdings priced with CoinGecko
- [ ] Bag size from wallet feeds the stake

## Build 3: submission (14–15 Dec)
- [ ] Share card for resolved shots
- [ ] Icon, splash, polish (match %, colours, empty/error states)
- [ ] Signed APK, dApp Store submission
- [ ] Demo video (pitch story), Superteam Earn submission

## Later / slide only
- Live swaps via Jupiter with caps: liquidity floor $100k, stake ≤ min(Kelly, 1% bag, 0.1% pool liquidity),
  per-pool daily Longshot flow cap ~1% of liquidity, crowd-affected pools excluded from calibration
- Top-10 holders chip, notifications for the daily deal, pinned tokens
