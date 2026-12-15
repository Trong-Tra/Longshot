// Pinned coins (CoinGecko ids), kept on the device.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

const KEY = 'longshot.pins.v1';
let pins: string[] = [];
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(l: () => void) {
  listeners.add(l);
  if (!loaded) {
    loaded = true;
    AsyncStorage.getItem(KEY).then((v) => {
      pins = v ? JSON.parse(v) : [];
      emit();
    });
  }
  return () => listeners.delete(l);
}

export const usePins = () => useSyncExternalStore(subscribe, () => pins);

export function togglePin(id: string) {
  pins = pins.includes(id) ? pins.filter((p) => p !== id) : [...pins, id];
  emit();
  return AsyncStorage.setItem(KEY, JSON.stringify(pins));
}
