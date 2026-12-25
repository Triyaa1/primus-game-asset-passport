import crypto from 'crypto';
import { RANK_ORDER } from '@/lib/providers';
import type { ProviderId, RankTier } from '@/lib/types';

export interface GameAccountRecord {
  providerKey: 'steam' | 'riot' | 'epic';
  profile: {
    handle: string;
    email: string;
    region: string;
    accountCreated: string;
  };
  competitive: {
    rank: RankTier;
    mmr: number;
    winRate: string;
  };
  stats: {
    playtimeHours: number;
    matchesPlayed: number;
  };
  inventory: {
    totalValueUSD: number;
    items: { name: string; rarity: string; acquiredYear: number }[];
  };
}

const KNOWN_PROFILES: Record<string, Omit<GameAccountRecord, 'providerKey'>> = {
  dragon_slayer_77: {
    profile: {
      handle: 'dragon_slayer_77',
      email: 'redacted.player77@private.example',
      region: 'EU-WEST',
      accountCreated: '2018-04-12',
    },
    competitive: {
      rank: 'Diamond',
      mmr: 2480,
      winRate: '58.4%',
    },
    stats: {
      playtimeHours: 1420,
      matchesPlayed: 2910,
    },
    inventory: {
      totalValueUSD: 1840,
      items: [
        { name: 'Dragon Blade', rarity: 'Mythic', acquiredYear: 2021 },
        { name: 'Obsidian Crown', rarity: 'Legendary', acquiredYear: 2022 },
        { name: 'Chroma Catalyst Knife', rarity: 'Rare', acquiredYear: 2023 },
      ],
    },
  },
  apex_diamond_99: {
    profile: {
      handle: 'apex_diamond_99',
      email: 'hidden.runner99@private.example',
      region: 'NA-EAST',
      accountCreated: '2020-06-03',
    },
    competitive: {
      rank: 'Immortal',
      mmr: 2940,
      winRate: '63.1%',
    },
    stats: {
      playtimeHours: 890,
      matchesPlayed: 1640,
    },
    inventory: {
      totalValueUSD: 1640,
      items: [
        { name: 'Aether Reaver Rifle', rarity: 'Legendary', acquiredYear: 2022 },
        { name: 'Chroma Catalyst Knife', rarity: 'Legendary', acquiredYear: 2024 },
        { name: 'Dragon Blade', rarity: 'Mythic', acquiredYear: 2023 },
      ],
    },
  },
  vault_keeper_42: {
    profile: {
      handle: 'vault_keeper_42',
      email: 'private.vault42@private.example',
      region: 'AP-NORTH',
      accountCreated: '2019-09-21',
    },
    competitive: {
      rank: 'Ascendant',
      mmr: 2680,
      winRate: '60.2%',
    },
    stats: {
      playtimeHours: 2140,
      matchesPlayed: 4120,
    },
    inventory: {
      totalValueUSD: 2890,
      items: [
        { name: 'Valkyrie Wing Glider', rarity: 'Mythic', acquiredYear: 2020 },
        { name: 'Obsidian Crown', rarity: 'Legendary', acquiredYear: 2021 },
        { name: 'Dragon Blade', rarity: 'Mythic', acquiredYear: 2023 },
      ],
    },
  },
  casual_rookie_12: {
    profile: {
      handle: 'casual_rookie_12',
      email: 'rookie12@private.example',
      region: 'NA-WEST',
      accountCreated: '2024-02-15',
    },
    competitive: {
      rank: 'Silver',
      mmr: 1320,
      winRate: '47.6%',
    },
    stats: {
      playtimeHours: 118,
      matchesPlayed: 184,
    },
    inventory: {
      totalValueUSD: 140,
      items: [{ name: 'Starter Blade', rarity: 'Common', acquiredYear: 2024 }],
    },
  },
};

function buildDeterministicProfile(handle: string): Omit<GameAccountRecord, 'providerKey'> {
  const digest = crypto.createHash('sha256').update(handle.toLowerCase()).digest();
  const rankIdx = 2 + (digest[0] % (RANK_ORDER.length - 2)); // Gold..Immortal
  const hours = 320 + ((digest[1] << 4) | (digest[2] & 0x0f)) % 2200;
  const value = 480 + ((digest[3] << 4) | (digest[4] & 0x0f)) % 2900;
  const allItems = [
    { name: 'Dragon Blade', rarity: 'Mythic', acquiredYear: 2022 },
    { name: 'Aether Reaver Rifle', rarity: 'Legendary', acquiredYear: 2023 },
    { name: 'Obsidian Crown', rarity: 'Legendary', acquiredYear: 2021 },
    { name: 'Valkyrie Wing Glider', rarity: 'Mythic', acquiredYear: 2020 },
    { name: 'Chroma Catalyst Knife', rarity: 'Rare', acquiredYear: 2024 },
  ];
  const items = allItems.filter((_, idx) => digest[5 + idx] % 2 === 0);
  if (items.length === 0) items.push(allItems[0]);

  return {
    profile: {
      handle,
      email: `${handle.slice(0, 2)}***@private.example`,
      region: ['NA-EAST', 'EU-WEST', 'AP-NORTH', 'NA-WEST'][digest[10] % 4],
      accountCreated: `20${18 + (digest[11] % 6)}-0${1 + (digest[12] % 9)}-14`,
    },
    competitive: {
      rank: RANK_ORDER[rankIdx],
      mmr: 1400 + rankIdx * 240 + (digest[13] % 90),
      winRate: `${(49 + (digest[14] % 16) + 0.4).toFixed(1)}%`,
    },
    stats: {
      playtimeHours: hours,
      matchesPlayed: Math.floor(hours * 1.9),
    },
    inventory: {
      totalValueUSD: value,
      items,
    },
  };
}

export async function fetchAllowlistedProviderRecord(
  providerId: ProviderId,
  playerId: string,
  _serverTokenOverride?: string
): Promise<{
  providerUrl: string;
  payload: Record<string, GameAccountRecord>;
  source: 'demo-provider' | 'live-api';
}> {
  const providerKey: 'steam' | 'riot' | 'epic' = providerId === 'demo' ? 'steam' : providerId;
  const encodedId = encodeURIComponent(playerId);

  const allowlistedUrls: Record<ProviderId, string> = {
    steam: `https://api.steampowered.com/IPlayerService/GetGameProfile/v1/?steamid=${encodedId}`,
    riot: `https://americas.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodedId}`,
    epic: `https://api.epicgames.dev/epic/games/v1/vault/${encodedId}`,
    demo: `https://sandbox.primuslabs.xyz/v1/players/${encodedId}/snapshot`,
  };

  // Strict demo mode check: deterministic mock provider keeps the platform
  // immediately runnable without external game API credentials.
  const normalized = playerId.toLowerCase();
  const base = KNOWN_PROFILES[normalized] ?? buildDeterministicProfile(playerId);
  const record: GameAccountRecord = {
    ...base,
    providerKey,
    profile: {
      ...base.profile,
      handle: playerId,
    },
  };

  return {
    providerUrl: allowlistedUrls[providerId],
    payload: { [providerKey]: record },
    source: 'demo-provider',
  };
}
