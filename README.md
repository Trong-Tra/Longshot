<p align="center">
  <img src="docs/readme/banner.png" alt="Longshot" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/Trong-Tra/Longshot/releases/latest/download/longshot.apk"><b>Download the APK</b></a> ·
  <a href="https://longshot-docs.onrender.com"><b>Read the math</b></a> ·
  Solana · Seeker · CoinGecko on-chain data
</p>

---

Every new token on Solana is an underdog. Most of them go to zero, a few go 10×, and the apps you use to find them only show you the green candles.

Longshot shows you the odds instead. Give it a young Solana token and it finds the tokens that looked just like it at the same age, checks what happened to them over the next 30 days, and prices it like a sportsbook:

> **$UEI · +1700 to hit 10× in 30 days**
> Out of every 100 of its 250 twins: 5 hit 10×, 4 did 2–10×, 38 went flat, 53 lost 80% or more.

No vibes, no "next 100×". Just base rates from CoinGecko on-chain data, plus a stake size that tells you when to sit out. Most days it says sit out.

<p align="center">
  <img src="docs/readme/screens.png" alt="Home and Today's shot" width="88%" />
</p>

## How it works

1. **Fingerprint.** A live pool becomes 7 numbers at its current age: return since launch, last 24h return, volume, volume acceleration, volatility, drawdown, and how many hours it actually traded.
2. **Twins.** Robust-normalised nearest neighbours (median / IQR) pull the 30–250 closest historical pools *at the same age*. A 3-day-old token is only compared to tokens when they were 3 days old.
3. **Price.** The twins' 30-day outcomes, shrunk toward the base rate so a small twin set can't get loud, give the four buckets (10×+, 2–10×, flat, −80%) and American odds.
4. **Size.** Quarter-Kelly on what the twins actually returned, hard-capped at 1% of your bag. No edge, no stake.
5. **Score.** Every shot resolves after 30 days. Your Brier score goes up against the dumbest possible baseline, "4%, every time". Beat it and you're actually reading the tape.

A "hit" means the token **touched 10×** inside 30 days, as if you had a take-profit order there. Holding is a different bet: of the 316 tokens in our data that touched 10×, only 65 were still up 10× at day 33.

Full formulas, feature table and the backtest live in the docs: **[longshot-docs.onrender.com](https://longshot-docs.onrender.com)**.

## The data

7,808 Solana pools launched June to November 2026, followed hour by hour for their first 33 days, entering at the day-3 price. Dead pools included.

| | |
|---|---|
| Touched 10× within 30 days | **4.0%** (base odds +2400) |
| Lost 80% or more | **14.9%** |
| Median token after a month | **−31%** |
| Dead within a month | **17%** |

## Does it work?

Walk-forward backtest: every week, the model was rebuilt using only twins whose outcome was already known, then asked to price that week's launches blind. 4,649 tokens it had never seen.

| | Rated highest (top fifth) | Rated lowest (bottom fifth) |
|---|---|---|
| Actually hit 10× | **4.8%** | **0.5%** |

| | Flagged most likely to crash | Everything |
|---|---|---|
| Actually lost 80%+ | **70.7%** | **14.9%** |

Brier score: **0.0254** for the model vs **0.0262** for the base rate. A small edge, but a real one, on the hardest part of the market to call.

Honest caveat: it ranks better than it calibrates. Its top-rated tokens hit 10× about ten times as often as its bottom-rated ones, but it still expects more 10×s at the top than actually show up. Read the odds as "better than most" rather than "exactly 1 in 18".

## Built not to become a pump signal

If 10,000 people got the same "longshot" at the same time, it wouldn't be a longshot anymore, it would be exit liquidity. So:

- **It prices, it doesn't pick.** There's a daily board of young pools, and each user is dealt one of them, `hash(user + day) mod board.size`. No "top pick" to pile into.
- **Odds reprice live.** If a token runs, its odds shorten right there on the card.
- **Paper by default.** Stakes are capped at 1% of the bag and 0.5 SOL a shot.
- **You're scored on calibration, not P&L.** Lucky doesn't count.

## Built for Seeker

- Android-first Expo app. Swipe right to take, left to pass.
- **Mobile Wallet Adapter.** Connect Seed Vault, Phantom or Solflare. Your real SOL balance sizes the stake.
- **Live mode.** Flip Paper to Live and the same swipe becomes a real buy: a SOL to token swap routed by [Jupiter](https://jup.ag), signed in your own wallet. Longshot never holds keys or funds, and nothing moves until you approve it in the wallet.
- **Practice.** Replays the last month on real history with no lookahead, so you can build a track record on day one instead of waiting 30 days.
- **History.** Your resolved calls, hits vs misses, nowhere to hide.

## CoinGecko endpoints

| Endpoint | Used for |
|---|---|
| `/onchain/pools/megafilter` | sweeping every Solana pool launched in 6h windows (dead ones too), and today's board |
| `/onchain/networks/solana/pools/{address}/ohlcv/hour` | twin outcomes and live fingerprints |
| `/onchain/networks/solana/pools/{address}` | live pool info |
| `/onchain/networks/solana/tokens/{address}/top_holders` | the "Top 10 hold" chip (LP wallets excluded) |
| `/onchain/networks/solana/trending_pools`, `/onchain/search/pools`, `/onchain/networks/solana/tokens/{address}/pools` | discovery and search |
| `/onchain/simple/networks/solana/token_price/{addresses}`, `/onchain/networks/solana/tokens/multi/{addresses}` | pricing wallet holdings |
| `/coins/markets` | majors on Home, pinned coins |

Building the dataset took about 11,400 calls. The server caches everything, and the API key never leaves it.

## Known limits

- **Survivorship.** The megafilter sweep catches pools that died, but rugs that vanished from the index entirely can be missing, so the odds lean a little optimistic. The app says so under the twins chart.
- **Entry is day 3, not launch.** Odds are for buying a 2–6 day old token, which is what the board shows. Sniping block zero is a different game.
- **Not financial advice.** It's a pricing tool. Most longshots lose, which is the whole point.

## Repo

```
pipeline/   build the twins table from CoinGecko (discover.ts -> build.ts -> data/twins.json)
server/     Hono API: /board, /deal, /pool/:address/odds, /pool/:address/twins, /practice, /backtest, /wallet, /search, /market
app/        Expo app (expo-router, Reanimated, react-native-svg, Mobile Wallet Adapter, Jupiter swaps)
site/       the docs site (Next.js static export)
scripts/    build-apk.sh: signed release APK, built locally
```

## Run it

```bash
# server (needs COINGECKO_API_KEY in server/.env)
cd server && npm install && npm run dev            # http://localhost:8788

# refresh the twins (a launch becomes usable once it's 34 days old)
cd pipeline && node --env-file=../server/.env discover.ts && node --env-file=../server/.env build.ts

# app (set EXPO_PUBLIC_API_URL in app/.env to point at a hosted server)
cd app && npm install && npx expo start

# docs site
cd site && npm install && npm run dev

# release APK (arm64)
./scripts/build-apk.sh                             # -> dist/longshot.apk
```

Wallet signing needs a real build. Mobile Wallet Adapter doesn't run in Expo Go or on iOS. The hosted API runs on Render's free plan (`render.yaml`), so the first request after a quiet spell can take a minute while it wakes up.

---

<p align="center">
  <sub>Built for the Superteam × CoinGecko Long Tail hackathon, Seeker track. Data by CoinGecko API · Swaps powered by Jupiter.</sub>
</p>
