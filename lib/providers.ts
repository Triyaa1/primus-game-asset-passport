import type { ClaimDefinition, ClaimRequest, ProviderConfig, ProviderId, RankTier } from './types';

export const RANK_ORDER: RankTier[] = [
  'Bronze',
  'Silver',
  'Gold',
  'Platinum',
  'Diamond',
  'Ascendant',
  'Immortal',
];

export const ITEM_OPTIONS = [
  'Dragon Blade',
  'Aether Reaver Rifle',
  'Obsidian Crown',
  'Valkyrie Wing Glider',
  'Chroma Catalyst Knife',
];

export const ASSETS = {
  heroCards: '/images/hero_passport_cards_1798234608946.jpg',
  dragonBlade: '/images/item_dragon_blade_1798234610990.jpg',
  steamBadge: '/images/badge_steam_arena_1798234610779.jpg',
  riotBadge: '/images/badge_riot_tactical_1798234611505.jpg',
  epicBadge: '/images/badge_epic_vault_1798234612625.jpg',
} as const;

export const PROVIDERS: Record<ProviderId, ProviderConfig> = {
  steam: {
    id: 'steam',
    name: 'Steam Network',
    shortName: 'Steam',
    gameTitle: 'CS2 & Dota Armory',
    apiHost: 'api.steampowered.com',
    badgeImage: ASSETS.steamBadge,
    accentLabel: 'Inventory & Playtime',
    description: 'Prove rare item ownership, cumulative playtime, or armory valuation without sharing trade links.',
    sampleHandles: [
      { id: 'dragon_slayer_77', label: 'dragon_slayer_77', outcomeHint: 'Owns Dragon Blade · 1,420 hrs' },
      { id: 'casual_rookie_12', label: 'casual_rookie_12', outcomeHint: 'Silver · 118 hrs · $140 value' },
    ],
    supportedClaims: ['ownsItem', 'playtimeAtLeast', 'inventoryValueAtLeast', 'rankAtLeast'],
  },
  riot: {
    id: 'riot',
    name: 'Riot Games',
    shortName: 'Riot',
    gameTitle: 'Valorant Competitive',
    apiHost: 'americas.api.riotgames.com',
    badgeImage: ASSETS.riotBadge,
    accentLabel: 'Competitive Rank',
    description: 'Attest seasonal competitive tier and weapon collections without revealing match history.',
    sampleHandles: [
      { id: 'apex_diamond_99', label: 'apex_diamond_99', outcomeHint: 'Immortal · 890 hrs · $1,640' },
      { id: 'casual_rookie_12', label: 'casual_rookie_12', outcomeHint: 'Silver · 118 hrs · $140 value' },
    ],
    supportedClaims: ['rankAtLeast', 'ownsItem', 'playtimeAtLeast', 'inventoryValueAtLeast'],
  },
  epic: {
    id: 'epic',
    name: 'Epic Games',
    shortName: 'Epic',
    gameTitle: 'Fortnite & Vault',
    apiHost: 'api.epicgames.dev',
    badgeImage: ASSETS.epicBadge,
    accentLabel: 'Vault & Cosmetics',
    description: 'Prove legacy cosmetics, vault inventory value, or account seniority for partner drops.',
    sampleHandles: [
      { id: 'vault_keeper_42', label: 'vault_keeper_42', outcomeHint: 'Ascendant · 2,140 hrs · $2,890' },
      { id: 'casual_rookie_12', label: 'casual_rookie_12', outcomeHint: 'Silver · 118 hrs · $140 value' },
    ],
    supportedClaims: ['inventoryValueAtLeast', 'ownsItem', 'playtimeAtLeast', 'rankAtLeast'],
  },
  demo: {
    id: 'demo',
    name: 'Primus Demo Arena',
    shortName: 'Demo Arena',
    gameTitle: 'Cross-Game Sandbox',
    apiHost: 'sandbox.primuslabs.xyz',
    badgeImage: ASSETS.steamBadge,
    accentLabel: 'Instant Sandbox',
    description: 'Deterministic allowlisted sandbox provider for testing Primus zkTLS extraction and verification.',
    sampleHandles: [
      { id: 'dragon_slayer_77', label: 'dragon_slayer_77', outcomeHint: 'Passes most asset claims' },
      { id: 'apex_diamond_99', label: 'apex_diamond_99', outcomeHint: 'Passes Diamond & Immortal' },
      { id: 'casual_rookie_12', label: 'casual_rookie_12', outcomeHint: 'Tests failed predicate flow' },
    ],
    supportedClaims: ['ownsItem', 'rankAtLeast', 'playtimeAtLeast', 'inventoryValueAtLeast'],
  },
};

export const PROVIDER_LIST: ProviderConfig[] = Object.values(PROVIDERS);

export const ALLOWED_PROFILE_HOSTS = new Set([
  'steamcommunity.com',
  'www.steamcommunity.com',
  'tracker.gg',
  'www.tracker.gg',
  'api.steampowered.com',
  'americas.api.riotgames.com',
  'api.epicgames.dev',
  'sandbox.primuslabs.xyz',
]);

export function parsePlayerHandleInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 160) return null;

  // Accept strict allowlisted profile URLs and extract the final handle segment
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
      if (!ALLOWED_PROFILE_HOSTS.has(parsed.hostname.toLowerCase())) return null;
      const segments = parsed.pathname.split('/').filter(Boolean);
      const last = segments[segments.length - 1] ?? '';
      return /^[a-zA-Z0-9._#-]{3,48}$/.test(last) ? last : null;
    } catch {
      return null;
    }
  }

  return /^[a-zA-Z0-9._#-]{3,48}$/.test(trimmed) ? trimmed : null;
}

export function redactHandle(handle: string): string {
  const clean = handle.trim();
  if (clean.length <= 4) {
    return `${clean.slice(0, 1)}***`;
  }
  return `${clean.slice(0, 2)}${'*'.repeat(Math.min(5, Math.max(3, clean.length - 4)))}${clean.slice(-2)}`;
}

export function describeClaim(claim: ClaimRequest, providerId: ProviderId): ClaimDefinition {
  const root = providerId === 'demo' ? 'steam' : providerId;

  switch (claim.kind) {
    case 'ownsItem': {
      const item = (claim.targetItem || 'Dragon Blade').trim();
      const safeItem = item.replace(/['\\]/g, '');
      return {
        kind: 'ownsItem',
        label: 'Item Ownership',
        expression: `ownsItem("${safeItem}")`,
        parsePath: `$.${root}.inventory.items[?(@.name=='${safeItem}')].name`,
        summary: `Proves account holds ${safeItem} without exposing other items`,
      };
    }
    case 'rankAtLeast': {
      const minRank = claim.minRank || 'Diamond';
      return {
        kind: 'rankAtLeast',
        label: 'Competitive Rank',
        expression: `rank >= ${minRank}`,
        parsePath: `$.${root}.competitive.rank`,
        summary: `Proves current tier meets or exceeds ${minRank}`,
      };
    }
    case 'playtimeAtLeast': {
      const hours = Math.max(1, Math.floor(claim.minHours ?? 500));
      return {
        kind: 'playtimeAtLeast',
        label: 'Playtime Threshold',
        expression: `playtimeHours >= ${hours}`,
        parsePath: `$.${root}.stats.playtimeHours`,
        summary: `Proves lifetime playtime is at least ${hours.toLocaleString()} hours`,
      };
    }
    case 'inventoryValueAtLeast': {
      const value = Math.max(1, Math.floor(claim.minValueUSD ?? 1000));
      return {
        kind: 'inventoryValueAtLeast',
        label: 'Inventory Valuation',
        expression: `inventoryValueUSD >= ${value}`,
        parsePath: `$.${root}.inventory.totalValueUSD`,
        summary: `Proves estimated holdings meet $${value.toLocaleString()} USD`,
      };
    }
  }
}

export function getArtworkForClaim(claimKind: ClaimRequest['kind'], providerId: ProviderId): string {
  if (claimKind === 'ownsItem') return ASSETS.dragonBlade;
  if (claimKind === 'rankAtLeast') return ASSETS.riotBadge;
  if (claimKind === 'inventoryValueAtLeast') return ASSETS.epicBadge;
  return PROVIDERS[providerId].badgeImage;
}

export function formatShortHash(hash: string, lead = 10, tail = 8): string {
  if (hash.length <= lead + tail + 3) return hash;
  return `${hash.slice(0, lead)}...${hash.slice(-tail)}`;
}

export function formatPassportDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function rankIndex(tier: string): number {
  const idx = RANK_ORDER.findIndex((r) => r.toLowerCase() === tier.trim().toLowerCase());
  return idx === -1 ? 0 : idx;
}
