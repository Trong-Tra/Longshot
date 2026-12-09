# Longshot

Entry for the Superteam × CoinGecko **Long Tail** hackathon, **Seeker (Solana Mobile) track**.
Submission deadline: **15 Dec 2026, 23:59 UTC** on Superteam Earn. Scope every decision to that date.

## The idea

Every token in the long tail is a longshot. Longshot tells you the real odds.

Instead of showing what is pumping, Longshot prices a long-tail Solana token like a sportsbook:
"Of the past tokens that looked like this one at the same age, 4% went 10×, 61% fell 80% or more → fair odds +2400."
The risk is calculated, not hyped: odds come from historical base rates in CoinGecko on-chain data.

Core loop:
1. **Fingerprint** a live token (pool age, liquidity, volume acceleration, buy/sell ratio, unique traders, holder concentration).
2. **Find its twins**: past Solana pools with the closest fingerprint at the same age (nearest neighbours on 6–8 normalised features).
3. **Price it**: outcome distribution of the twins 30 days later → odds, e.g. +2400 for a 10×.
4. **Size it**: capped Kelly stake suggestion (never more than ~1% of bag).
5. **Score the user**: every shot (paper or live) resolves after 30 days; show the user's Brier score vs base rates alone.

One "Today's shot" per day: swipe/tap Take or Pass. That daily ritual is the Seeker hook.

## Screens (reference designs in `design/`)

The `.html` files in `design/` are visual references only (a custom templating format, not runnable React).
Read them for layout, copy, colours and spacing; rebuild them as React Native components.

- `home.html` (+ `home-sketch.png`, the founder's original sketch): header (profile, logo, bell), search, wallet value, Insights/Highlight card, Pinned/All token list, bottom tabs Home · Market · Shoot · Assets.
- `shoot-today.html`: Shoot tab, segment Today. Token card, big odds number, outcome bar (10×+ / 2–10× / flat / −80%), fingerprint chips, link to twins, suggested stake with Paper/Live toggle, Pass + Take buttons.
- `shoot-twins.html`: segment Twins. Spaghetti chart of twin price paths (log scale, entry line dashed; winners lime, losers grey), closest twins list, honesty footnote about survivorship bias.
- `shoot-my-shots.html`: segment My shots. Calibration card (user Brier vs base-rate Brier, shots, 10× hits, paper P&L), Open/Resolved list.

All numbers and tickers in the designs are sample data.

## Design tokens

- Background `#0E0F0C`, surface `#1A1B17`, border `#2A2C25`
- Text `#F2F1EA`, muted text `#A3A596`
- Accent (odds, primary CTA) `#D4FF3A`
- Up / win `#6CB8FF`, down / loss `#FF8A5C`, flat `#5A5C52`
- Fonts: Space Grotesk (UI), JetBrains Mono (all numbers)
- Radii: cards 20–24, buttons 18, chips 10. Touch targets ≥ 44 px.

## Stack (proposed, confirm before scaffolding)

- **App**: Expo (React Native, TypeScript, expo-router), Android first (Seeker). Solana Mobile Wallet Adapter for connect + signing (Seed Vault on Seeker). Target the Solana dApp Store.
- **Backend**: small TypeScript server (e.g. Hono) that holds the CoinGecko API key. Never ship the key in the app.
- **Data pipeline**: offline script that builds the twins table (JSON or SQLite) from CoinGecko history; the server loads it and does nearest-neighbour lookup.
- **Live swaps** (stretch): Jupiter swap API, signed via MWA. Paper mode is the default and the main demo.
- **Wallet balances**: Solana RPC (CoinGecko does not read wallets), priced with CoinGecko.

## CoinGecko endpoints (Analyst plan, free for registered builders until 31 Dec)

Base: `https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key`.
Verify params and response shapes against https://docs.coingecko.com before relying on them.

- `/onchain/networks/solana/new_pools`, `/trending_pools`, `/pools`: discovery
- `/onchain/pools/megafilter`: screen pools by volume, liquidity, age
- `/onchain/networks/solana/pools/{address}/ohlcv/{timeframe}`: price history (twin outcomes + live features)
- `/onchain/networks/solana/pools/{address}/trades`: buy/sell ratio, unique traders
- `/onchain/networks/solana/tokens/{address}/top_holders`: concentration (Solana max 40 holders, beta)
- `/onchain/networks/solana/tokens/{address}/holders_chart`: holder growth over time
- `/onchain/networks/solana/tokens/{address}/info`: metadata, holder distribution buckets
- `/simple/price`, `/coins/markets`: majors for the Home list

## Known risks

- **Survivorship bias**: check early whether dead/rugged pools still return OHLCV. If not, odds lean optimistic; say so in-app (Twins footnote).
- **Rate limits**: build the twins table once, cache everything server-side.
- Not financial advice: paper mode default, clear copy.

## Build order (6 days)

1. Data spike: pull ~2–5k historical Solana pools, compute fingerprints at day 3 and outcomes at day 33, check survivorship. Output `twins.json`.
2. Server: `/today` (pick + price today's shot), `/token/:address/odds`, `/token/:address/twins`.
3. App shell: tabs, theme, Home with real market data.
4. Shoot › Today and Twins wired to the server.
5. My shots: local storage of shots, resolution job, Brier score. MWA connect.
6. Polish, demo video, dApp Store APK, submission.
