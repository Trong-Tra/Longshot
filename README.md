# Longshot

**Every token in the long tail is a longshot. Longshot tells you the real odds.**

Entry for the Superteam × CoinGecko **Long Tail** hackathon, **Seeker (Solana Mobile) track**.

> **Heads up:** the API runs on Render's free plan, which sleeps when idle. The first load after a quiet spell can
> take a couple of minutes while the server wakes up. After that it's fast.

Longshot doesn't tell you what's pumping. It prices a young Solana token the way a sportsbook prices an underdog:

> Of the past tokens that looked like this one at the same age, **5 in 100 touched 10×** within a month, 51 fell 80% or more.
> Fair odds: **+2000**.

That's calculated risk instead of hype. Every price comes from what actually happened to the token's closest historical
twins, in CoinGecko on-chain data.

## The numbers behind it

We followed **7,808 Solana tokens** (launched Jun–Nov 2026) hour by hour through their first 33 days, buying at
the day-3 price:

| | |
|---|---|
| Touched 10× within 30 days | **4.0%** (base odds +2400) |
| Of those, still 10× at day 33 | **65 of 316** (about 80% gave it back) |
| Ended below entry, after touching 10× | **92** |
| Median token after a month | **−31%** |
| Dead within a month | **17%** |

Hitting 10× and keeping it are different bets, which is why a Longshot "hit" means touching 10× with an auto-sell.

## How it works

1. **Fingerprint.** A live pool is reduced to 7 features at its current age: return since launch, last-24h return,
   volume, volume acceleration, volatility, drawdown, share of active hours.
2. **Twins.** Robust-normalised nearest neighbours (median/IQR) find the 30–250 most similar historical pools *at the
   same age*.
3. **Price.** The twins' 30-day outcomes, shrunk toward the base rate, give the probabilities (10×+ / 2–10× / flat /
   −80%) and American odds.
4. **Size.** Quarter-Kelly on the twins' realised multiples, hard-capped at 1% of the bag. Most tokens get "no edge".
5. **Score.** Every shot resolves after 30 days. Your Brier score is compared with the base rate alone: can you
   guess better than "4%, always"?

## Designed not to become a signal

If everyone took the same longshot, Longshot would move the market it prices. So:

- **It prices, it doesn't pick.** A daily *board* of young pools; each user is dealt **one** of them, different per
  user per day. There is no "top pick".
- **Live repricing.** Odds update as the pool moves ("odds moved +2000 → +1500").
- **Paper by default**, stakes capped, and you can only share a shot **after it resolves**, so there's no hype loop.
- **Scored on calibration, not P&L.**

## Built for Seeker

- Android-first Expo (React Native) app, swipe right to take a shot, left to pass.
- **Mobile Wallet Adapter**: connect the wallet app on the phone (Seed Vault on Seeker) to read your public key.
  Read-only: Longshot never asks to sign. You can also paste any address.
- Wallet value and holdings via Solana RPC, priced with CoinGecko.
- **Practice mode** replays the last month on history with no lookahead, so the Brier score works from day one.

## CoinGecko endpoints used

| Endpoint | For |
|---|---|
| `/onchain/pools/megafilter` | sweep every Solana pool created in 6h windows (dead ones included), plus today's young pools |
| `/onchain/networks/solana/pools/{address}/ohlcv/hour` | twin outcomes and live fingerprints |
| `/onchain/networks/solana/pools/{address}` | live pool info |
| `/onchain/networks/solana/trending_pools`, `/onchain/search/pools`, `/onchain/networks/solana/tokens/{address}/pools` | fallback discovery, search |
| `/onchain/simple/networks/solana/token_price/{addresses}`, `/onchain/networks/solana/tokens/multi/{addresses}` | wallet holdings |
| `/coins/markets` | majors on Home |

About 11,400 calls built the dataset; the server caches everything and never ships the key to the app.

## Honesty notes

- **Survivorship.** The megafilter sweep includes dead pools (17% are dead by day 33), but rugs that vanished from
  the index entirely can be missing, so odds lean slightly optimistic. The app says so under the twins chart.
- **Entry is day 3**, not launch. The odds are for buying a 2–6 day old token, which is what the board shows.
- Not financial advice. Paper mode is the default.

## Repo

```
pipeline/   build the twins table from CoinGecko (discover.ts -> build.ts -> data/twins.json)
server/     Hono API: /board, /deal, /pool/:address/odds, /pool/:address/twins, /practice, /wallet, /search
app/        Expo app (expo-router, Reanimated, react-native-svg, Mobile Wallet Adapter)
scripts/    build-apk.sh: signed release APK, built locally
```

### Run it

```bash
# server (needs COINGECKO_API_KEY in server/.env)
cd server && npm install && npm run dev            # http://localhost:8788

# refresh the twins (new launches become usable once they are 34 days old)
cd pipeline && node --env-file=../server/.env discover.ts && node --env-file=../server/.env build.ts

# app
cd app && npm install && npx expo start            # set EXPO_PUBLIC_API_URL in app/.env to use a hosted server

# release APK
./scripts/build-apk.sh                             # -> dist/longshot.apk
```

The hosted API runs on Render (`render.yaml`).
