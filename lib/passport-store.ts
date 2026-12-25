'use client';

import { create } from 'zustand';
import { SAMPLE_PASSPORTS } from './sample-passports';
import type { GamePassport, OnChainAnchor } from './types';

const STORAGE_KEY = 'primus_game_asset_passports_v1';

interface PassportStoreState {
  passports: GamePassport[];
  hydrated: boolean;
  hydrate: () => void;
  addPassport: (passport: GamePassport) => void;
  removePassport: (id: string) => void;
  attachAnchor: (id: string, anchor: OnChainAnchor) => void;
  clearSamples: () => void;
  restoreSamples: () => void;
  findByHash: (hash: string) => GamePassport | undefined;
}

function readFromStorage(): GamePassport[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GamePassport[]) : null;
  } catch {
    return null;
  }
}

function writeToStorage(passports: GamePassport[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(passports));
  } catch {
    // Ignore quota errors gracefully
  }
}

export const usePassportStore = create<PassportStoreState>((set, get) => ({
  passports: [],
  hydrated: false,

  hydrate: () => {
    if (get().hydrated) return;
    const saved = readFromStorage();
    if (saved && saved.length > 0) {
      set({ passports: saved, hydrated: true });
    } else {
      writeToStorage(SAMPLE_PASSPORTS);
      set({ passports: SAMPLE_PASSPORTS, hydrated: true });
    }
  },

  addPassport: (passport) => {
    const current = get().passports.filter((item) => item.id !== passport.id);
    const next = [passport, ...current];
    writeToStorage(next);
    set({ passports: next, hydrated: true });
  },

  removePassport: (id) => {
    const next = get().passports.filter((item) => item.id !== id);
    writeToStorage(next);
    set({ passports: next });
  },

  attachAnchor: (id, anchor) => {
    const next = get().passports.map((item) =>
      item.id === id ? { ...item, onChain: anchor } : item
    );
    writeToStorage(next);
    set({ passports: next });
  },

  clearSamples: () => {
    const next = get().passports.filter((item) => !item.isSample);
    writeToStorage(next);
    set({ passports: next });
  },

  restoreSamples: () => {
    const nonSamples = get().passports.filter((item) => !item.isSample);
    const next = [...nonSamples, ...SAMPLE_PASSPORTS];
    writeToStorage(next);
    set({ passports: next });
  },

  findByHash: (hash) => {
    const normalized = hash.trim().toLowerCase();
    return get().passports.find(
      (item) => item.proofHash.toLowerCase() === normalized || item.id.toLowerCase() === normalized
    );
  },
}));
