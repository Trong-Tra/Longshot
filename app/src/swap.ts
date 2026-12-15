// Live shots: buy the token with SOL through Jupiter. The wallet signs (via MWA); Jupiter lands the transaction.
import { signWithWallet } from './mwa';

const JUP = 'https://api.jup.ag/swap/v2';
const SOL_MINT = 'So11111111111111111111111111111111111111112';
/** Hard ceiling per live shot, on top of the 1%-of-bag cap. */
export const MAX_LIVE_SOL = 0.5;

export async function buyWithSol(mint: string, sol: number): Promise<{ signature: string }> {
  const lamports = Math.floor(Math.min(sol, MAX_LIVE_SOL) * 1e9);
  if (lamports < 100_000) throw new Error('Stake too small to trade.');

  let requestId = '';
  const { signed } = await signWithWallet(async (taker) => {
    const r = await fetch(`${JUP}/order?inputMint=${SOL_MINT}&outputMint=${mint}&amount=${lamports}&taker=${taker}`);
    const o = await r.json().catch(() => ({}));
    if (!o.transaction) throw new Error(o.errorMessage || o.error || 'Jupiter could not route this swap right now.');
    requestId = o.requestId;
    return o.transaction as string;
  });

  const r = await fetch(`${JUP}/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ signedTransaction: signed, requestId }),
  });
  const e = await r.json().catch(() => ({}));
  if (e.status !== 'Success' || !e.signature) throw new Error(e.error || `The swap did not land${e.code ? ` (code ${e.code})` : ''}.`);
  return { signature: e.signature as string };
}
