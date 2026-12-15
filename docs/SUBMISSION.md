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

## Submission form answers (Long Tail track)

**Link to your submission:** https://longshot-docs.onrender.com

**Tweet link:** (your X post)

**Public GitHub repository:** https://github.com/Trong-Tra/Longshot

**Installable APK:** https://github.com/Trong-Tra/Longshot/releases/latest/download/longshot.apk

**Demo video:** (YouTube / Loom / X link, must show the wallet connect flow)

**Project name and one-line pitch:**
Longshot: every token in the long tail is a longshot, so Longshot gives young Solana tokens real sportsbook odds, priced from what their closest historical twins actually did.

**What role does the CoinGecko API play in your project?**
It is the whole dataset and the live feed. We swept ~80,000 historical Solana pools with the on-chain megafilter, pulled hourly OHLCV for each, and built 7,808 "twins": each pool's fingerprint at day 3 and its outcome at day 33 (dead pools included). Live, CoinGecko pool data, OHLCV and trending pools fingerprint today's tokens so we can match them to their twins and price them; top_holders gives a holder-concentration chip, and coins/markets plus token prices power Home and the wallet value. A walk-forward backtest on 4,649 tokens the model never saw shows the tokens it rates highest hit 10× about ten times as often as the ones it rates lowest. The key stays on our server; the app never sees it.

**How does your app use Solana (Mobile Wallet Adapter or Seeker Connect)?**
Mobile Wallet Adapter: "Connect wallet app" authorizes with the Seeker wallet (or any MWA wallet), read-only, and Longshot reads the SOL and token balances over Solana RPC, priced with CoinGecko. The bag size sets the suggested stake (quarter-Kelly, capped at 1%). Longshot never asks to sign. It is a native Android app built for Seeker and the Solana dApp Store, around a daily ritual: one shot a day, swipe to take or pass.

**Team members' X handles:** (your handles)

**Any feedback on building with the CoinGecko API?**
The on-chain data made this possible: OHLCV still returns for dead pools, which let us count rugs instead of only survivors. Three wishes: (1) megafilter takes relative windows ("hours ago"), so a historical sweep shifts while it runs and is hard to cache; absolute timestamps would fix that. (2) Large megafilter pages occasionally time out (408); we added retries. (3) top_holders on Solana caps at 40 holders; a precomputed top-10 share would save a call.

**Anything else?**
How it works, with formulas, the backtest and how it avoids crowding everyone into the same token: https://longshot-docs.onrender.com. The API runs on a free Render plan, so the first load can take a minute while the server wakes. Paper mode is the default; nothing here is financial advice.
