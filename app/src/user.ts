// Anonymous, stable per-install id used to deal your personal shot. Replaced by the wallet address once connected.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

const KEY = 'longshot.user.v1';
let cached: Promise<string> | null = null;

function newId() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let id = 'u-';
  for (let i = 0; i < 16; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
}

export function getUserId(): Promise<string> {
  cached ??= AsyncStorage.getItem(KEY).then(async (id) => {
    if (id) return id;
    const fresh = newId();
    await AsyncStorage.setItem(KEY, fresh);
    return fresh;
  });
  return cached;
}

export function useUserId() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    getUserId().then(setId);
  }, []);
  return id;
}
