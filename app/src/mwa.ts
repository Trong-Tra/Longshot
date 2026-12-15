// Mobile Wallet Adapter: ask the wallet app on the phone (Seed Vault on Seeker, Phantom, Solflare...) for the
// user's public key. Read-only: we only call authorize, never sign. The native module exists only in the real
// Android build, not in Expo Go, so the package is loaded lazily.
import bs58 from 'bs58';
import { Platform, TurboModuleRegistry } from 'react-native';

export const mwaAvailable = Platform.OS === 'android' && TurboModuleRegistry.get('SolanaMobileWalletAdapter') != null;

const IDENTITY = { name: 'Longshot', uri: 'https://github.com/Trong-Tra/Longshot', icon: 'favicon.ico' };

function base64ToBytes(b64: string) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Opens the wallet, returns the first authorised account as a base58 address. */
export async function connectWallet(): Promise<string> {
  if (!mwaAvailable) throw new Error('Wallet connect needs the Android app build.');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { transact } = require('@solana-mobile/mobile-wallet-adapter-protocol') as typeof import('@solana-mobile/mobile-wallet-adapter-protocol');
  const auth = await transact((wallet) => wallet.authorize({ identity: IDENTITY, chain: 'solana:mainnet' }));
  const account = auth.accounts[0];
  if (!account) throw new Error('The wallet returned no account.');
  return bs58.encode(base64ToBytes(account.address as string));
}
