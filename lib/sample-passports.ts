import { ASSETS, PROVIDERS } from './providers';
import type { GamePassport } from './types';

function makeSampleDigest(seed: string): string {
  // Pure deterministic client-safe digest used only for clearly marked UI showcase samples
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
  }
  const part = h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
  return '0x' + part.repeat(4);
}

export const SAMPLE_PASSPORTS: GamePassport[] = [
  {
    id: 'sample_dragon_blade',
    providerId: 'steam',
    providerName: PROVIDERS.steam.name,
    gameTitle: PROVIDERS.steam.gameTitle,
    redactedHandle: 'dr*****77',
    claimKind: 'ownsItem',
    claimExpression: 'ownsItem("Dragon Blade")',
    claimLabel: 'Item Ownership',
    parsePath: "$.steam.inventory.items[?(@.name=='Dragon Blade')].name",
    extractedValue: 'Dragon Blade',
    predicatePassed: true,
    issuedAt: '2026-12-18T14:22:00.000Z',
    expiresAt: '2027-03-18T14:22:00.000Z',
    proofHash: '0x94d8c1e7b2a04f8831c6d92e57b4a0f12e98c3b7a6d10e4f8b23c91a75d6e402',
    mode: 'demo-attestation',
    signatureAlgorithm: 'SAMPLE-SHOWCASE',
    attestation: {
      recipient: '0x71C9F0a4E2B8341c09A6e5D3B4c2F18a9021D4e8',
      request: {
        url: 'https://api.steampowered.com/IPlayerService/GetGameProfile/v1/?steamid=redacted',
        method: 'GET',
        parsePath: "$.steam.inventory.items[?(@.name=='Dragon Blade')].name",
        parseType: 'json',
      },
      responseResolve: [
        {
          keyName: 'ownsItem',
          parsePath: "$.steam.inventory.items[?(@.name=='Dragon Blade')].name",
          parseType: 'json',
        },
      ],
      data: JSON.stringify({
        claim: 'ownsItem("Dragon Blade")',
        extractedValue: 'Dragon Blade',
        predicatePassed: true,
        provider: 'steam',
      }),
      attConditions: JSON.stringify([
        [
          {
            field: "$.steam.inventory.items[?(@.name=='Dragon Blade')].name",
            op: '==',
            value: 'Dragon Blade',
          },
        ],
      ]),
      timestamp: 1797603720000,
      additionParams: JSON.stringify({ platform: 'primus-game-asset-passport', isSample: true }),
      attestors: [
        {
          attestorAddr: '0x7a4B9E23c84F61D0b2E5F8A1C39d7E0B5a82c901',
          url: 'https://sandbox-attestor.primuslabs.xyz',
        },
      ],
      signatures: [makeSampleDigest('dragon-blade-sample')],
    },
    privacyDiff: [
      {
        path: "$.steam.inventory.items[?(@.name=='Dragon Blade')].name",
        label: 'Extracted Claim Field',
        exposed: true,
        preview: 'Dragon Blade',
      },
      {
        path: '$.steam.profile.email',
        label: 'Account Email',
        exposed: false,
        preview: 'Withheld via zkTLS',
      },
      {
        path: '$.steam.inventory.items[*]',
        label: 'Other Inventory Items',
        exposed: false,
        preview: '2 items hidden',
      },
    ],
    cardArtwork: ASSETS.dragonBlade,
    badgeImage: ASSETS.steamBadge,
    onChain: {
      txHash: '0x4b91e0d3a7f2c8e19b04a6d2e5f1c8a9b7d3e2f0a1c4b6d8e9f0a2b3c4d5e6f7',
      chainId: '0x61',
      chainName: 'BNB Chain Testnet (Simulated)',
      contractAddress: '0x000000000000000000000000000000000000CaFe',
      blockNumber: 49281405,
      anchoredAt: '2026-12-18T14:25:12.000Z',
      simulated: true,
    },
    isSample: true,
  },
  {
    id: 'sample_immortal_rank',
    providerId: 'riot',
    providerName: PROVIDERS.riot.name,
    gameTitle: PROVIDERS.riot.gameTitle,
    redactedHandle: 'ap*****99',
    claimKind: 'rankAtLeast',
    claimExpression: 'rank >= Diamond',
    claimLabel: 'Competitive Rank',
    parsePath: '$.riot.competitive.rank',
    extractedValue: 'Immortal',
    predicatePassed: true,
    issuedAt: '2026-12-20T09:15:00.000Z',
    expiresAt: '2027-03-20T09:15:00.000Z',
    proofHash: '0x2f18a9b3c4d7e60512a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f809',
    mode: 'demo-attestation',
    signatureAlgorithm: 'SAMPLE-SHOWCASE',
    attestation: {
      recipient: '0x3F2aB8c19e0D45b67a81C23d4E5f60718293aB4c',
      request: {
        url: 'https://americas.api.riotgames.com/riot/account/v1/accounts/by-riot-id/redacted',
        method: 'GET',
        parsePath: '$.riot.competitive.rank',
        parseType: 'json',
      },
      responseResolve: [
        {
          keyName: 'rankAtLeast',
          parsePath: '$.riot.competitive.rank',
          parseType: 'json',
        },
      ],
      data: JSON.stringify({
        claim: 'rank >= Diamond',
        extractedValue: 'Immortal',
        predicatePassed: true,
        provider: 'riot',
      }),
      attConditions: JSON.stringify([
        [{ field: '$.riot.competitive.rank', op: '>=', value: 'Diamond' }],
      ]),
      timestamp: 1797758100000,
      additionParams: JSON.stringify({ platform: 'primus-game-asset-passport', isSample: true }),
      attestors: [
        {
          attestorAddr: '0x7a4B9E23c84F61D0b2E5F8A1C39d7E0B5a82c901',
          url: 'https://sandbox-attestor.primuslabs.xyz',
        },
      ],
      signatures: [makeSampleDigest('immortal-rank-sample')],
    },
    privacyDiff: [
      {
        path: '$.riot.competitive.rank',
        label: 'Extracted Claim Field',
        exposed: true,
        preview: 'Immortal',
      },
      {
        path: '$.riot.competitive.mmr',
        label: 'Private MMR & Match History',
        exposed: false,
        preview: 'Withheld via zkTLS',
      },
    ],
    cardArtwork: ASSETS.riotBadge,
    badgeImage: ASSETS.riotBadge,
    isSample: true,
  },
  {
    id: 'sample_epic_vault',
    providerId: 'epic',
    providerName: PROVIDERS.epic.name,
    gameTitle: PROVIDERS.epic.gameTitle,
    redactedHandle: 'va*****42',
    claimKind: 'inventoryValueAtLeast',
    claimExpression: 'inventoryValueUSD >= 1000',
    claimLabel: 'Inventory Valuation',
    parsePath: '$.epic.inventory.totalValueUSD',
    extractedValue: '$2,890',
    predicatePassed: true,
    issuedAt: '2026-12-22T18:40:00.000Z',
    expiresAt: '2027-03-22T18:40:00.000Z',
    proofHash: '0x7c3e91a0d4b82f567e90a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f6',
    mode: 'demo-attestation',
    signatureAlgorithm: 'SAMPLE-SHOWCASE',
    attestation: {
      recipient: '0x9A8b7C6d5E4f3210a9B8c7D6e5F43210a9B8c7D6',
      request: {
        url: 'https://api.epicgames.dev/epic/games/v1/vault/redacted',
        method: 'GET',
        parsePath: '$.epic.inventory.totalValueUSD',
        parseType: 'json',
      },
      responseResolve: [
        {
          keyName: 'inventoryValueAtLeast',
          parsePath: '$.epic.inventory.totalValueUSD',
          parseType: 'json',
        },
      ],
      data: JSON.stringify({
        claim: 'inventoryValueUSD >= 1000',
        extractedValue: '$2,890',
        predicatePassed: true,
        provider: 'epic',
      }),
      attConditions: JSON.stringify([
        [{ field: '$.epic.inventory.totalValueUSD', op: '>=', value: '1000' }],
      ]),
      timestamp: 1797964800000,
      additionParams: JSON.stringify({ platform: 'primus-game-asset-passport', isSample: true }),
      attestors: [
        {
          attestorAddr: '0x7a4B9E23c84F61D0b2E5F8A1C39d7E0B5a82c901',
          url: 'https://sandbox-attestor.primuslabs.xyz',
        },
      ],
      signatures: [makeSampleDigest('epic-vault-sample')],
    },
    privacyDiff: [
      {
        path: '$.epic.inventory.totalValueUSD',
        label: 'Extracted Claim Field',
        exposed: true,
        preview: '$2,890',
      },
      {
        path: '$.epic.inventory.items[*]',
        label: 'Individual Cosmetic List',
        exposed: false,
        preview: '3 items hidden',
      },
    ],
    cardArtwork: ASSETS.epicBadge,
    badgeImage: ASSETS.epicBadge,
    isSample: true,
  },
];
