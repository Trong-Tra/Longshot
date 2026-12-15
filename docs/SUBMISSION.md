# Submission kit

## One-liner

Every token in the long tail is a longshot. Longshot tells you the real odds: it prices young Solana tokens like a
sportsbook, from what actually happened to their closest historical twins in CoinGecko on-chain data.

## Demo video (2:00)

| Time | Screen | Say |
|---|---|---|
| 0:00 | Black screen, then the Longshot icon | "We always root for the underdog. That's what makes the game interesting. A long shot." |
| 0:08 | Home, scroll the board card | "But in the long tail, nobody tells you the odds. Everything is 'next 100×'." |
| 0:15 | Tap **Shoot** → Today. The odds count up, the 100 dots fill in | "Longshot gives every young Solana token a price. This one: plus two thousand to hit 10× within a month. Of 100 tokens that looked like it at the same age, 5 hit 10×, half lost 80%." |
| 0:35 | Tap **see what they did** → Twins. The paths sweep in, lime winners last | "Those odds aren't vibes. They come from its twins: thousands of real Solana pools from CoinGecko, followed hour by hour through their first month. Grey died. Lime hit 10×." |
| 0:55 | Stat tiles, then scroll the closest twins | "Hitting 10× and keeping it are different bets. Of the tokens that touched 10×, 80% gave it back, so a Longshot hit sells at 10×." |
| 1:05 | Back to Today, **swipe right**, the TAKEN stamp | "Swipe right to take the shot, left to pass. Paper by default, stake capped at 1% of your bag." |
| 1:15 | Profile → **Connect wallet app** (or paste address) → Home wallet value → Assets | "Connect your Seeker wallet. Read-only: Longshot never signs. Your bag sizes the stake." |
| 1:30 | My shots → Practice: swipe a past day, the reveal, Brier score | "Shots resolve in 30 days, so practice on history with no lookahead. You're scored on calibration, not P&L: can you guess better than the base rate?" |
| 1:45 | Market tab, the board | "And it's built not to become a signal: everyone gets a different shot from a daily board, odds reprice live, and you can only share a result after it resolves." |
| 1:55 | Icon | "A longshot doesn't have to be a blind shot. Longshot." |

Recording tips: record on the release APK, not Expo Go. Open the app once a minute before recording so the server is
awake.

## Submission form answers

**What it does.** Prices long-tail Solana tokens like a sportsbook. For any 2–6 day old pool, Longshot finds its
nearest historical twins (same age, similar volume, momentum, volatility and drawdown), reads what happened to them
30 days later, and shows fair odds, the outcome spread and a capped Kelly stake. Users take or pass; shots are scored
on calibration (Brier score) against the base rate.

**How it uses CoinGecko.** The on-chain megafilter sweeps every Solana pool created in 6-hour windows over five months
(dead pools included), pool OHLCV builds each twin's hourly price path, and live pool data, trades and OHLCV
fingerprint today's tokens. Token prices and info price the user's wallet.

**Why Seeker.** Mobile-first daily ritual (one shot a day, swipe to decide), Mobile Wallet Adapter to connect the
Seeker wallet read-only, built as a native Android app for the Solana dApp Store.

**Links.** Repo: https://github.com/Trong-Tra/Longshot · APK: (GitHub release) · Video: (link)
