// Mobile Wallet Adapter: the wallet app on the phone (Seed Vault on Seeker, Phantom, Solflare...) shares the
// user's public key and, for Live shots, signs the swap. Keys never leave the wallet. The native module exists
// only in the real Android build, not in Expo Go, so the package is loaded lazily.
import AsyncStorage from '@react-native-async-storage/async-storage';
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

const AUTH_KEY = 'longshot.mwa.auth.v1';
type Wallet = Parameters<Parameters<typeof import('@solana-mobile/mobile-wallet-adapter-protocol').transact>[0]>[0];

const mwa = () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@solana-mobile/mobile-wallet-adapter-protocol') as typeof import('@solana-mobile/mobile-wallet-adapter-protocol');

/** Authorise inside an open session, reusing the saved token so the wallet doesn't ask to connect every time. */
async function authorize(wallet: Wallet): Promise<string> {
  const saved = await AsyncStorage.getItem(AUTH_KEY);
  let auth;
  try {
    auth = await wallet.authorize({ identity: IDENTITY, chain: 'solana:mainnet', ...(saved ? { auth_token: saved } : {}) });
  } catch (e) {
    if (!saved) throw e;
    auth = await wallet.authorize({ identity: IDENTITY, chain: 'solana:mainnet' });
  }
  await AsyncStorage.setItem(AUTH_KEY, auth.auth_token);
  const account = auth.accounts[0];
  if (!account) throw new Error('The wallet returned no account.');
  return bs58.encode(base64ToBytes(account.address as string));
}

/** Opens the wallet, returns the first authorised account as a base58 address. */
export async function connectWallet(): Promise<string> {
  if (!mwaAvailable) throw new Error('Wallet connect needs the Android app build.');
  return mwa().transact((wallet) => authorize(wallet));
}

/**
 * Opens the wallet once: authorise, build the transaction for that address (`build` returns it as base64),
 * then ask the wallet to sign it. Returns the signed transaction as base64; nothing is sent from here.
 */
export async function signWithWallet(build: (address: string) => Promise<string>): Promise<{ address: string; signed: string }> {
  if (!mwaAvailable) throw new Error('Live shots need the Android app with a Solana wallet installed.');
  return mwa().transact(async (wallet) => {
    const address = await authorize(wallet);
    const tx = await build(address);
    const { signed_payloads } = await wallet.signTransactions({ payloads: [tx] });
    if (!signed_payloads[0]) throw new Error('The wallet did not sign.');
    return { address, signed: signed_payloads[0] };
  });
}
