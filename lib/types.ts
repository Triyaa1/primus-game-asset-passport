export type ProviderId = 'steam' | 'riot' | 'epic' | 'demo';

export type ClaimKind =
  | 'ownsItem'
  | 'rankAtLeast'
  | 'playtimeAtLeast'
  | 'inventoryValueAtLeast';

export type RankTier =
  | 'Bronze'
  | 'Silver'
  | 'Gold'
  | 'Platinum'
  | 'Diamond'
  | 'Ascendant'
  | 'Immortal';

export type AttestationMode = 'primus-zktls' | 'demo-attestation';

export interface ProviderConfig {
  id: ProviderId;
  name: string;
  shortName: string;
  gameTitle: string;
  apiHost: string;
  badgeImage: string;
  accentLabel: string;
  description: string;
  sampleHandles: {
    id: string;
    label: string;
    outcomeHint: string;
  }[];
  supportedClaims: ClaimKind[];
}

export interface ClaimRequest {
  kind: ClaimKind;
  targetItem?: string;
  minRank?: RankTier;
  minHours?: number;
  minValueUSD?: number;
}

export interface ClaimDefinition {
  kind: ClaimKind;
  label: string;
  expression: string;
  parsePath: string;
  summary: string;
}

export interface PrivacyDiffField {
  path: string;
  label: string;
  exposed: boolean;
  preview: string;
}

export interface PrimusAttestationEnvelope {
  recipient: string;
  request: {
    url: string;
    method: 'GET';
    parsePath: string;
    parseType: 'json';
  };
  responseResolve: {
    keyName: string;
    parsePath: string;
    parseType: 'json';
  }[];
  data: string;
  attConditions: string;
  timestamp: number;
  additionParams: string;
  attestors: {
    attestorAddr: string;
    url: string;
  }[];
  signatures: string[];
}

export interface OnChainAnchor {
  txHash: string;
  chainId: string;
  chainName: string;
  contractAddress: string;
  blockNumber: number;
  anchoredAt: string;
  simulated: boolean;
}

export interface GamePassport {
  id: string;
  providerId: ProviderId;
  providerName: string;
  gameTitle: string;
  redactedHandle: string;
  claimKind: ClaimKind;
  claimExpression: string;
  claimLabel: string;
  parsePath: string;
  extractedValue: string;
  predicatePassed: boolean;
  issuedAt: string;
  expiresAt: string;
  proofHash: string;
  mode: AttestationMode;
  signatureAlgorithm: string;
  attestation: PrimusAttestationEnvelope;
  privacyDiff: PrivacyDiffField[];
  cardArtwork: string;
  badgeImage: string;
  onChain?: OnChainAnchor;
  isSample?: boolean;
}

export interface VerificationCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface VerificationResponse {
  valid: boolean;
  verdict: 'VERIFIED' | 'TAMPERED' | 'PREDICATE_FAILED' | 'INVALID_FORMAT';
  headline: string;
  explanation: string;
  checks: VerificationCheck[];
  passport?: GamePassport;
  verifiedAt: string;
}
