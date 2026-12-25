import crypto from 'crypto';
import {
  describeClaim,
  getArtworkForClaim,
  PROVIDERS,
  rankIndex,
  redactHandle,
} from '@/lib/providers';
import type {
  AttestationMode,
  ClaimRequest,
  GamePassport,
  PrimusAttestationEnvelope,
  PrivacyDiffField,
  ProviderId,
  VerificationCheck,
  VerificationResponse,
} from '@/lib/types';
import type { GameAccountRecord } from './game-data';

const globalForSecret = globalThis as typeof globalThis & {
  __primusPassportSecret?: string;
};

function getSigningSecret(): string {
  const configured = process.env.PASSPORT_SIGNING_SECRET?.trim();
  if (configured && configured.length >= 16) return configured;
  if (!globalForSecret.__primusPassportSecret) {
    globalForSecret.__primusPassportSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalForSecret.__primusPassportSecret;
}

export function sha256Hex(input: string): string {
  return '0x' + crypto.createHash('sha256').update(input).digest('hex');
}

function hmacSignature(payload: string): string {
  return '0x' + crypto.createHmac('sha256', getSigningSecret()).update(payload).digest('hex');
}

function safeTimingEqualHex(a: string, b: string): boolean {
  try {
    const cleanA = a.replace(/^0x/, '').toLowerCase();
    const cleanB = b.replace(/^0x/, '').toLowerCase();
    if (cleanA.length !== cleanB.length || cleanA.length === 0) return false;
    return crypto.timingSafeEqual(Buffer.from(cleanA, 'hex'), Buffer.from(cleanB, 'hex'));
  } catch {
    return false;
  }
}

export function evaluateClaimFromRecord(
  record: GameAccountRecord,
  claim: ClaimRequest
): {
  extractedValue: string;
  predicatePassed: boolean;
  privacyDiff: PrivacyDiffField[];
} {
  const root = record.providerKey;
  let extractedValue = '';
  let predicatePassed = false;
  let activeFieldPath = '';

  switch (claim.kind) {
    case 'ownsItem': {
      const target = (claim.targetItem || 'Dragon Blade').trim();
      const found = record.inventory.items.find(
        (item) => item.name.toLowerCase() === target.toLowerCase()
      );
      extractedValue = found ? found.name : 'Not Found';
      predicatePassed = Boolean(found);
      activeFieldPath = `$.${root}.inventory.items[?(@.name=='${target}')].name`;
      break;
    }
    case 'rankAtLeast': {
      const required = claim.minRank || 'Diamond';
      extractedValue = record.competitive.rank;
      predicatePassed = rankIndex(record.competitive.rank) >= rankIndex(required);
      activeFieldPath = `$.${root}.competitive.rank`;
      break;
    }
    case 'playtimeAtLeast': {
      const minHours = Math.max(1, Math.floor(claim.minHours ?? 500));
      extractedValue = `${record.stats.playtimeHours} hrs`;
      predicatePassed = record.stats.playtimeHours >= minHours;
      activeFieldPath = `$.${root}.stats.playtimeHours`;
      break;
    }
    case 'inventoryValueAtLeast': {
      const minVal = Math.max(1, Math.floor(claim.minValueUSD ?? 1000));
      extractedValue = `$${record.inventory.totalValueUSD.toLocaleString('en-US')}`;
      predicatePassed = record.inventory.totalValueUSD >= minVal;
      activeFieldPath = `$.${root}.inventory.totalValueUSD`;
      break;
    }
  }

  const privacyDiff: PrivacyDiffField[] = [
    {
      path: activeFieldPath,
      label: 'Extracted Claim Field',
      exposed: true,
      preview: extractedValue,
    },
    {
      path: `$.${root}.profile.email`,
      label: 'Account Email',
      exposed: false,
      preview: 'Withheld via zkTLS',
    },
    {
      path: `$.${root}.profile.handle`,
      label: 'Full Player Handle',
      exposed: false,
      preview: `Redacted to ${redactHandle(record.profile.handle)}`,
    },
    {
      path: `$.${root}.inventory.items[*]`,
      label: 'Other Inventory Items',
      exposed: false,
      preview: `${Math.max(0, record.inventory.items.length - (claim.kind === 'ownsItem' && predicatePassed ? 1 : 0))} items hidden`,
    },
    {
      path: `$.${root}.competitive.mmr`,
      label: 'Private MMR & Match History',
      exposed: false,
      preview: 'Withheld via zkTLS',
    },
    {
      path: 'header.Authorization',
      label: 'Provider Session Token',
      exposed: false,
      preview: 'Server-only secret',
    },
  ];

  return { extractedValue, predicatePassed, privacyDiff };
}

function canonicalEnvelopePayload(envelope: PrimusAttestationEnvelope): string {
  return JSON.stringify({
    recipient: envelope.recipient,
    request: envelope.request,
    responseResolve: envelope.responseResolve,
    data: envelope.data,
    attConditions: envelope.attConditions,
    timestamp: envelope.timestamp,
    additionParams: envelope.additionParams,
  });
}

export async function generatePassportAttestation(params: {
  providerId: ProviderId;
  providerUrl: string;
  playerId: string;
  claim: ClaimRequest;
  record: GameAccountRecord;
  walletAddress?: string;
}): Promise<GamePassport> {
  const { providerId, providerUrl, playerId, claim, record, walletAddress } = params;
  const provider = PROVIDERS[providerId];
  const claimDef = describeClaim(claim, providerId);
  const { extractedValue, predicatePassed, privacyDiff } = evaluateClaimFromRecord(record, claim);
  const issuedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
  const timestamp = Date.now();
  const recipient = walletAddress?.trim() || '0x000000000000000000000000000000000000dEaD';

  const extractedJson = JSON.stringify({
    claim: claimDef.expression,
    extractedValue,
    predicatePassed,
    provider: providerId,
  });

  const attConditions = JSON.stringify([
    [
      {
        field: claimDef.parsePath,
        op: claim.kind === 'ownsItem' ? '==' : '>=',
        value:
          claim.kind === 'ownsItem'
            ? claim.targetItem || 'Dragon Blade'
            : claim.kind === 'rankAtLeast'
              ? claim.minRank || 'Diamond'
              : String(claim.kind === 'playtimeAtLeast' ? claim.minHours ?? 500 : claim.minValueUSD ?? 1000),
      },
    ],
  ]);

  let mode: AttestationMode = 'demo-attestation';
  let signatureAlgorithm = 'HMAC-SHA256-DEMO';
  let envelope: PrimusAttestationEnvelope = {
    recipient,
    request: {
      url: providerUrl,
      method: 'GET',
      parsePath: claimDef.parsePath,
      parseType: 'json',
    },
    responseResolve: [
      {
        keyName: claim.kind,
        parsePath: claimDef.parsePath,
        parseType: 'json',
      },
    ],
    data: extractedJson,
    attConditions,
    timestamp,
    additionParams: JSON.stringify({
      platform: 'primus-game-asset-passport',
      version: '1.0',
      predicatePassed,
      mode: 'demo-attestation',
    }),
    attestors: [
      {
        attestorAddr: '0x7a4B9E23c84F61D0b2E5F8A1C39d7E0B5a82c901',
        url: 'https://sandbox-attestor.primuslabs.xyz',
      },
    ],
    signatures: [],
  };

  // Attempt live Primus zkTLS Core SDK when real credentials are configured and DEMO_MODE is disabled
  const appId = process.env.PRIMUS_APP_ID?.trim();
  const appSecret = process.env.PRIMUS_APP_SECRET?.trim();
  const forceDemo = process.env.DEMO_MODE !== 'false';

  if (!forceDemo && appId && appSecret) {
    try {
      const sdkModule = await import('@primuslabs/zktls-core-sdk');
      const primus = new sdkModule.PrimusCoreTLS();
      await primus.init(appId, appSecret);

      const authHeaderValue =
        providerId === 'steam'
          ? process.env.STEAM_API_KEY
          : providerId === 'riot'
            ? process.env.RIOT_API_KEY
            : process.env.EPIC_API_TOKEN;

      const requestParams = primus.generateRequestParams(
        {
          url: providerUrl,
          method: 'GET',
          header: authHeaderValue ? { Authorization: `Bearer ${authHeaderValue}` } : {},
          body: '',
        },
        [
          {
            keyName: claim.kind,
            parseType: 'json',
            parsePath: claimDef.parsePath,
          },
        ],
        recipient
      );

      const signedReq = await primus.sign(requestParams.toJsonString());
      const liveAttestation = await primus.startAttestation(signedReq);
      const isValid = primus.verifyAttestation(liveAttestation as never);

      if (isValid && typeof liveAttestation === 'object' && liveAttestation !== null) {
        const attRecord = liveAttestation as unknown as PrimusAttestationEnvelope;
        envelope = {
          ...envelope,
          ...attRecord,
          request: {
            url: providerUrl,
            method: 'GET',
            parsePath: claimDef.parsePath,
            parseType: 'json',
          },
        };
        mode = 'primus-zktls';
        signatureAlgorithm = 'PRIMUS-ZKTLS-ECDSA';
      }
    } catch {
      // Gracefully fall back to transparent HMAC demo envelope if live attestor is unreachable
      mode = 'demo-attestation';
      signatureAlgorithm = 'HMAC-SHA256-DEMO';
    }
  }

  if (envelope.signatures.length === 0) {
    const sig = hmacSignature(canonicalEnvelopePayload(envelope));
    envelope.signatures = [sig];
  }

  const proofHash = sha256Hex(canonicalEnvelopePayload(envelope) + envelope.signatures.join(','));
  const passportId = `psp_${proofHash.slice(2, 14)}`;

  return {
    id: passportId,
    providerId,
    providerName: provider.name,
    gameTitle: provider.gameTitle,
    redactedHandle: redactHandle(playerId),
    claimKind: claim.kind,
    claimExpression: claimDef.expression,
    claimLabel: claimDef.label,
    parsePath: claimDef.parsePath,
    extractedValue,
    predicatePassed,
    issuedAt,
    expiresAt,
    proofHash,
    mode,
    signatureAlgorithm,
    attestation: envelope,
    privacyDiff,
    cardArtwork: getArtworkForClaim(claim.kind, providerId),
    badgeImage: provider.badgeImage,
  };
}

export async function verifyPassportAttestation(
  candidate: GamePassport
): Promise<VerificationResponse> {
  const verifiedAt = new Date().toISOString();
  const checks: VerificationCheck[] = [];

  if (
    !candidate ||
    !candidate.attestation ||
    !candidate.proofHash ||
    !Array.isArray(candidate.attestation.signatures) ||
    candidate.attestation.signatures.length === 0
  ) {
    return {
      valid: false,
      verdict: 'INVALID_FORMAT',
      headline: 'Malformed Passport payload',
      explanation: 'The pasted JSON is missing the attestation envelope, proof hash, or signatures.',
      checks: [
        {
          id: 'schema',
          label: 'Passport schema check',
          passed: false,
          detail: 'Required attestation fields are absent.',
        },
      ],
      verifiedAt,
    };
  }

  checks.push({
    id: 'schema',
    label: 'Passport schema check',
    passed: true,
    detail: `Provider ${candidate.providerName} · parsePath ${candidate.parsePath}`,
  });

  // Check 1: Proof hash matches canonical attestation payload + signature
  const recomputedHash = sha256Hex(
    canonicalEnvelopePayload(candidate.attestation) + candidate.attestation.signatures.join(',')
  );
  const hashMatches = safeTimingEqualHex(recomputedHash, candidate.proofHash);
  checks.push({
    id: 'hash',
    label: 'Proof hash integrity',
    passed: hashMatches,
    detail: hashMatches
      ? 'SHA-256 digest matches the attestation envelope.'
      : 'Computed digest differs from declared proofHash (payload altered).',
  });

  // Check 2: Signature check (sample passports vs HMAC demo vs live Primus zkTLS)
  let sigValid = false;
  let sigDetail = '';
  if (candidate.isSample) {
    sigValid = candidate.attestation.signatures[0].startsWith('0x') && hashMatches;
    sigDetail = sigValid
      ? 'Sample showcase digest intact (not a live player attestation).'
      : 'Sample payload was tampered with.';
  } else if (candidate.mode === 'primus-zktls') {
    try {
      const sdkModule = await import('@primuslabs/zktls-core-sdk');
      const primus = new sdkModule.PrimusCoreTLS();
      sigValid = primus.verifyAttestation(candidate.attestation as never);
      sigDetail = sigValid
        ? 'Verified with Primus Core zkTLS SDK.'
        : 'Primus attestor signature check failed.';
    } catch {
      sigValid = false;
      sigDetail = 'Live Primus SDK verifier unavailable in this runtime.';
    }
  } else {
    const expectedSig = hmacSignature(canonicalEnvelopePayload(candidate.attestation));
    sigValid = safeTimingEqualHex(expectedSig, candidate.attestation.signatures[0]);
    sigDetail = sigValid
      ? 'Demo HMAC-SHA256 attestation signature matches server issuer.'
      : 'Signature mismatch — proof was modified or issued by a different server session.';
  }

  checks.push({
    id: 'signature',
    label: 'Attestation signature',
    passed: sigValid,
    detail: sigDetail,
  });

  // Check 3: Expiration window
  const expiresMs = new Date(candidate.expiresAt).getTime();
  const notExpired = !Number.isNaN(expiresMs) && expiresMs > Date.now();
  checks.push({
    id: 'expiry',
    label: 'Validity window',
    passed: notExpired,
    detail: notExpired
      ? `Valid until ${new Date(expiresMs).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}`
      : 'Passport validity period has expired.',
  });

  // Check 4: Claim predicate consistency
  let dataPredicate = candidate.predicatePassed;
  try {
    const parsedData = JSON.parse(candidate.attestation.data) as { predicatePassed?: boolean };
    if (typeof parsedData.predicatePassed === 'boolean') {
      dataPredicate = parsedData.predicatePassed && candidate.predicatePassed;
    }
  } catch {
    dataPredicate = false;
  }

  checks.push({
    id: 'predicate',
    label: 'Claim predicate outcome',
    passed: dataPredicate,
    detail: dataPredicate
      ? `Claim ${candidate.claimExpression} evaluated to TRUE (${candidate.extractedValue}).`
      : `Claim ${candidate.claimExpression} evaluated to FALSE (${candidate.extractedValue}).`,
  });

  if (!hashMatches || !sigValid) {
    return {
      valid: false,
      verdict: 'TAMPERED',
      headline: 'Proof integrity check failed',
      explanation:
        'The Passport payload or signature does not match the attested digest. Reject this proof for reward gating.',
      checks,
      passport: candidate,
      verifiedAt,
    };
  }

  if (!dataPredicate) {
    return {
      valid: false,
      verdict: 'PREDICATE_FAILED',
      headline: 'Authentic proof, claim not met',
      explanation:
        'The attestation signature is valid, confirming the game account state, but the player did not meet the required threshold.',
      checks,
      passport: candidate,
      verifiedAt,
    };
  }

  return {
    valid: notExpired,
    verdict: notExpired ? 'VERIFIED' : 'INVALID_FORMAT',
    headline: candidate.isSample
      ? 'Sample Passport digest verified'
      : 'Game Asset Passport verified',
    explanation: candidate.isSample
      ? 'This pre-seeded showcase card has an intact digest. Create a live proof to test server-signed attestations.'
      : 'The attestation hash, issuer signature, validity window, and claim predicate all passed verification.',
    checks,
    passport: candidate,
    verifiedAt,
  };
}
