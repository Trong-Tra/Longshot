import { CopyLink, MobileNav, Sidebar, Toc, TopNav, type NavGroup } from './Nav';

const GROUPS: NavGroup[] = [
  {
    title: 'The basics',
    items: [
      { id: 'in-short', label: 'In short' },
      { id: 'a-shot', label: 'Anatomy of a shot' },
    ],
  },
  {
    title: 'The model',
    items: [
      { id: 'fingerprint', label: 'Fingerprint' },
      { id: 'twins', label: 'Twins' },
      { id: 'odds', label: 'Odds' },
      { id: 'stake', label: 'Stake' },
      { id: 'score', label: 'Your score' },
    ],
  },
  {
    title: 'Why it works',
    items: [
      { id: 'backtest', label: 'Blind backtest' },
      { id: 'limits', label: 'Known limits' },
    ],
  },
  {
    title: 'Crowd safety',
    items: [
      { id: 'skew', label: 'The skew problem' },
      { id: 'dealing', label: 'One shot each' },
      { id: 'repricing', label: 'Live repricing' },
      { id: 'small', label: 'Small by design' },
    ],
  },
  {
    title: 'Data',
    items: [{ id: 'data', label: 'CoinGecko data' }],
  },
];

const REPO = 'https://github.com/Trong-Tra/Longshot';

function Logo({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" fill="none" stroke="#D4FF3A" strokeWidth={2} aria-hidden>
      <path d="M5 20 L22 4" strokeLinecap="round" />
      <path d="M14 4 H22 V12" />
      <circle cx="5" cy="20" r="3" fill="#D4FF3A" />
    </svg>
  );
}

function Formula({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="formula">
      <div className="label">{label}</div>
      <code>{children}</code>
    </div>
  );
}

function Bar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div className="bar">
      <span>{label}</span>
      <div className="track">
        <div className="fill" style={{ width: `${Math.max(3, (value / max) * 100)}%`, background: color }} />
      </div>
      <span className="v">{value.toFixed(1)}%</span>
    </div>
  );
}

const BASE = [
  { k: '10× or more', v: 4.0, c: 'var(--accent)' },
  { k: '2–10×', v: 1.7, c: 'var(--up)' },
  { k: 'Flat-ish', v: 79.3, c: 'var(--flat)' },
  { k: 'Lost 80%+', v: 14.9, c: 'var(--down)' },
];

export default function Page() {
  return (
    <>
      <header className="top">
        <a href="#in-short" className="brand">
          <Logo />
          <span>Longshot</span>
          <small>Docs</small>
        </a>
        <TopNav groups={GROUPS} />
        <div className="spacer" />
        <a className="gh" href={REPO}>
          GitHub ↗
        </a>
      </header>
      <MobileNav groups={GROUPS} />

      <div className="shell">
        <Sidebar groups={GROUPS} />

        <main>
          <div className="crumbs">
            <span>Docs</span>
            <span>›</span>
            <span>How Longshot works</span>
          </div>
          <h1>How Longshot works</h1>
          <p className="lede">
            Longshot prices a young Solana token like a sportsbook prices a horse: from what happened to every token that looked like it before.
          </p>
          <CopyLink />

          {/* ───────── basics ───────── */}
          <section id="in-short">
            <h2>In short</h2>
            <p>
              Most tokens launched on Solana go nowhere. A few go 10×. Nobody can tell you which one, but history can tell you <b>how often</b> a token like this one
              made it.
            </p>
            <p>
              Longshot takes a live token at about 3 days old, finds the past tokens whose first 3 days looked most like it (its <span className="accent">twins</span>), and
              looks at what those twins did over the next 30 days. That spread is the price.
            </p>
            <div className="callout">Longshot prices tokens. It never picks them.</div>
            <p className="muted">Across 7,808 past Solana pools, this is what a random token did in its next 30 days:</p>
            <div className="obar">
              {BASE.map((b) => (
                <div key={b.k} style={{ width: `${b.v}%`, background: b.c, minWidth: 6 }} />
              ))}
            </div>
            <div className="legend">
              {BASE.map((b) => (
                <span key={b.k}>
                  <i style={{ background: b.c }} />
                  {b.k} <span className="mono" style={{ color: 'var(--text)' }}>{b.v}%</span>
                </span>
              ))}
            </div>
          </section>

          <section id="a-shot">
            <h2>Anatomy of a shot</h2>
            <p>Every shot runs the same four steps, from raw trades to a number you can act on.</p>
            <div className="flow">
              <div className="box">
                <b>Fingerprint</b>
                <span>7 numbers from the token&apos;s first 3 days</span>
              </div>
              <div className="arrow" />
              <div className="box">
                <b>Twins</b>
                <span>the closest past tokens at the same age</span>
              </div>
              <div className="arrow" />
              <div className="box hl">
                <b className="accent">Odds</b>
                <span>how often the twins hit 10×</span>
              </div>
              <div className="arrow" />
              <div className="box">
                <b>Stake</b>
                <span>a small, capped bet size</span>
              </div>
            </div>
            <p>
              You Take or Pass. Thirty days later the shot resolves on its own, and your call is scored against the plain base rate. Paper mode is the default.
            </p>
          </section>

          <hr />

          {/* ───────── model ───────── */}
          <section id="fingerprint">
            <h2>Fingerprint</h2>
            <p>
              The fingerprint is built only from hourly price and volume candles before the entry time. The exact same code runs on historical pools and on live
              ones, so a live token and its twins are measured the same way.
            </p>
            <div className="tbl">
              <div className="head">
                Fingerprint <span>7 features</span>
              </div>
              <div className="row">
                <span>ret3d</span>
                <span>log return since launch</span>
              </div>
              <div className="row">
                <span>retLast24h</span>
                <span>log return over the last day</span>
              </div>
              <div className="row">
                <span>logVol3d</span>
                <span>total traded volume, log scale</span>
              </div>
              <div className="row hl">
                <span>volAccel</span>
                <span>last day&apos;s volume vs the daily rate before it</span>
              </div>
              <div className="row">
                <span>volatility</span>
                <span>std-dev of hourly log returns</span>
              </div>
              <div className="row">
                <span>drawdown</span>
                <span>how far below its peak it trades now</span>
              </div>
              <div className="row">
                <span>activeHours</span>
                <span>share of hours with any trade</span>
              </div>
            </div>
            <p>
              Each feature is scaled with robust statistics (median and interquartile range) and clipped, so one token that went 500× in a day cannot bend the whole
              space around it.
            </p>
            <Formula label="Normalise">
              z<sub>j</sub> = clip( (x<sub>j</sub> − median<sub>j</sub>) / (IQR<sub>j</sub> / 1.349), −4, 4 )
            </Formula>
          </section>

          <section id="twins">
            <h2>Twins</h2>
            <p>
              Twins are the nearest neighbours of the live token in that 7-dimensional space, drawn from past pools fingerprinted at the same age (day 3) and
              followed to day 33.
            </p>
            <Formula label="Distance and neighbourhood">
              d(a, b) = √ Σ<sub>j</sub> (z<sub>a,j</sub> − z<sub>b,j</sub>)²{'\n'}k = clamp( round(0.15 · N), <b>30</b>, <b>250</b> )
            </Formula>
            <p>
              A twin&apos;s outcome is what a real holder would have got: buy at day 3, sell automatically the first time an hourly close reaches 10×, otherwise hold to
              day 33. Closes, not wicks, so a one-candle spike does not count as a win.
            </p>
            <div className="tbl">
              <div className="head">
                Outcome buckets <span>day 3 → day 33</span>
              </div>
              <div className="row hl">
                <span>10×+</span>
                <span>an hourly close at 10× entry or more</span>
              </div>
              <div className="row">
                <span>2–10×</span>
                <span>ended between 2× and 10×</span>
              </div>
              <div className="row">
                <span>flat</span>
                <span>ended between −80% and 2×</span>
              </div>
              <div className="row">
                <span>rekt</span>
                <span>lost 80% or more</span>
              </div>
            </div>
          </section>

          <section id="odds">
            <h2>Odds</h2>
            <p>
              Count the twins in each bucket. With only a few hundred twins, raw counts are noisy, so they are pulled toward the overall base rate by 20 pseudo-counts.
              A token with unusual twins moves the odds; a token with ordinary twins stays near the base rate.
            </p>
            <Formula label="Probability, shrunk to the base rate">
              p<sub>b</sub> = ( n<sub>b</sub> + <b>20</b> · base<sub>b</sub> ) / ( k + <b>20</b> )
            </Formula>
            <p>The 10× probability is then written as American odds, the way a sportsbook would.</p>
            <Formula label="American odds">
              odds = p ≤ 0.5 ? +100 · (1 − p) / p : −100 · p / (1 − p){'\n'}
              {'\n'}p = 4% → <b>+2400</b> {'   '}p = 7% → <b>+1330</b>
            </Formula>
          </section>

          <section id="stake">
            <h2>Stake</h2>
            <p>
              The suggested stake is the growth-optimal (Kelly) fraction for the twins&apos; actual payoffs, after 3% round-trip costs and with any single twin capped at
              30× so one freak outcome cannot size the bet. Then it is cut to a quarter and capped at 1% of the bag.
            </p>
            <Formula label="Quarter-Kelly, capped">
              f* = argmax<sub>f</sub> (1/k) Σ<sub>i</sub> ln( 1 − f + f · min(m<sub>i</sub>, 30) · 0.97 ){'\n'}stake = min( f* / 4, <b>1%</b> ) · bag
            </Formula>
            <p>
              If no stake grows the bag, the answer is <span className="mono">no edge</span>. That is a real answer, not an error.
            </p>
          </section>

          <section id="score">
            <h2>Your score</h2>
            <p>
              Taking a shot means you think it beats its odds; passing means you think it falls short. Longshot turns each call into a forecast and scores it with the
              Brier score once it resolves. Lower is better.
            </p>
            <Formula label="Brier score">
              forecast = Take ? 1.5 · p : 0.5 · p{'\n'}Brier = (1/n) Σ ( forecast − hit )²
            </Formula>
            <p>
              Your Brier is shown next to the Brier of the base rate alone. Beating it means your Takes and Passes carry information the odds did not already have.
            </p>
          </section>

          <hr />

          {/* ───────── why ───────── */}
          <section id="backtest">
            <h2>Blind backtest</h2>
            <p>
              The model was tested walk-forward: for each week, it was rebuilt using only twins whose 30-day outcome was already known before that week began, then
              asked to price every token launched that week. 4,649 tokens, none of which it had seen.
            </p>
            <div className="bars">
              <h4>Hit 10× within 30 days</h4>
              <Bar label="rated highest" value={4.8} max={5} color="var(--accent)" />
              <Bar label="rated lowest" value={0.5} max={5} color="var(--flat)" />
              <div className="sep" />
              <h4>Lost 80% or more</h4>
              <Bar label="flagged" value={70.7} max={71} color="var(--down)" />
              <Bar label="all tokens" value={14.9} max={71} color="var(--flat)" />
            </div>
            <p>
              Tokens the model rated in its top fifth hit 10× about <b>ten times as often</b> as those in its bottom fifth. Of the tokens it flagged as most likely to
              crash, 71% lost 80% or more, against 15% overall. Its Brier score beats the base rate (0.0254 vs 0.0262).
            </p>
          </section>

          <section id="limits">
            <h2>Known limits</h2>
            <ul>
              <li>
                <b>Overconfident at the top.</b> Its highest-rated tenth predicted about 10% and delivered about 4%. The ranking holds; the top numbers run hot.
              </li>
              <li>
                <b>Survivorship.</b> Dead pools are counted, but pools delisted from the data entirely cannot be, so odds lean slightly optimistic.
              </li>
              <li>
                <b>Calibrated for day 2–5.</b> Twins are measured at day 3. A token far outside that age is priced anyway and marked as less reliable.
              </li>
              <li>
                <b>History is not a promise.</b> Odds are a base rate, not a prediction. Not financial advice.
              </li>
            </ul>
          </section>

          <hr />

          {/* ───────── crowd ───────── */}
          <section id="skew">
            <h2>The skew problem</h2>
            <p>
              A longshot only pays because few people hold it early. If an app shows thousands of users the same &quot;best&quot; token at the same moment, they all buy the same
              thin pool. The price jumps on their own buying, the early ones sell into the late ones, and the odds the app showed are no longer true. The app has
              turned its users into each other&apos;s exit liquidity.
            </p>
            <div className="callout">A signal that everyone follows stops being a longshot. So Longshot does not give one signal.</div>
            <p>Four rules keep it that way.</p>
          </section>

          <section id="dealing">
            <h2>One shot each</h2>
            <p>
              Every day Longshot prices a board of young pools. Each user is <b>dealt one</b> of them, chosen by a hash of their id and the date. Different users get
              different shots, spread evenly across the board, and nobody is told which pool is &quot;the one&quot;.
            </p>
            <Formula label="The deal">
              shot = board[ hash(user + day) mod board.size ]
            </Formula>
            <div className="deal">
              <div className="col">
                <div className="u">user a1f…</div>
                <div className="u">user 7c2…</div>
                <div className="u">user e90…</div>
                <div className="u">user 41b…</div>
              </div>
              <div className="mid">→</div>
              <div className="col">
                <div className="pool">
                  $BEAT<span>+1400</span>
                </div>
                <div className="pool">
                  $NOVA<span>+2400</span>
                </div>
                <div className="pool">
                  $SPEC<span>+3150</span>
                </div>
                <div className="pool">
                  $OCCAM<span>+1900</span>
                </div>
              </div>
            </div>
            <p className="muted">The deal is stateless: nothing about who got what is stored, so there is no list to leak.</p>
          </section>

          <section id="repricing">
            <h2>Live repricing</h2>
            <p>
              Odds are not frozen when the shot is dealt. When you open it, the token is fingerprinted again from fresh candles. If it already pumped, its fingerprint
              moves and its odds shorten. Latecomers pay the new price, so chasing a move never looks like a bargain.
            </p>
          </section>

          <section id="small">
            <h2>Small by design</h2>
            <ul>
              <li>
                <b>Tiny stakes.</b> Quarter-Kelly, never more than 1% of the bag. A crowd of small, spread-out bets cannot move a pool the way a crowd of all-in bets can.
              </li>
              <li>
                <b>Paper first, Live by choice.</b> Paper is the default. Live buys through Jupiter, signed in your own wallet over Mobile Wallet Adapter, and
                is capped at 1% of the bag and 0.5 SOL a shot.
              </li>
              <li>
                <b>Share after, not before.</b> Only resolved shots can be shared. A shot is never broadcast while it can still be bought.
              </li>
            </ul>
          </section>

          <hr />

          <section id="data">
            <h2>CoinGecko data</h2>
            <p>All market data comes from the CoinGecko on-chain API. The key stays on the server; the app never sees it.</p>
            <div className="tbl">
              <div className="head">
                Endpoints <span>/onchain/…</span>
              </div>
              <div className="row">
                <span>pools/megafilter</span>
                <span>finding ~80k historical Solana pools by age</span>
              </div>
              <div className="row hl">
                <span>pools/…/ohlcv</span>
                <span>hourly candles: fingerprints and outcomes</span>
              </div>
              <div className="row">
                <span>pools/{'{address}'}</span>
                <span>live price, liquidity, traders, buy/sell</span>
              </div>
              <div className="row">
                <span>tokens/…/top_holders</span>
                <span>top-10 holder concentration</span>
              </div>
              <div className="row">
                <span>trending_pools</span>
                <span>candidates for the daily board</span>
              </div>
              <div className="row">
                <span>coins/markets</span>
                <span>majors on the Home screen</span>
              </div>
            </div>
            <p className="muted">
              Source and pipeline:{' '}
              <a className="accent" href={REPO}>
                github.com/Trong-Tra/Longshot
              </a>
            </p>
          </section>
          <p className="muted" style={{ marginTop: 64, fontSize: 13 }}>
            Data by{' '}
            <a className="accent" href="https://www.coingecko.com/en/api">
              CoinGecko API
            </a>
          </p>
        </main>

        <Toc groups={GROUPS} />
      </div>
    </>
  );
}
