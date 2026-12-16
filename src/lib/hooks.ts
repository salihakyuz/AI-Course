import { useSyncExternalStore } from 'react';
import { subscribe, getState, getAuth, start, EMPTY } from './progress';

// Her ada (island) aynı depoyu paylaşır; sunucuda boş durumla çizilir, tarayıcıda gerçek durum gelir.
export function useProgress() {
  if (typeof window !== 'undefined') start();
  return useSyncExternalStore(subscribe, getState, () => EMPTY);
}
export function useAuth() {
  if (typeof window !== 'undefined') start();
  return useSyncExternalStore(subscribe, getAuth, () => null);
}
export function useHydrated() {
  return useSyncExternalStore(() => () => {}, () => true, () => false);
}
