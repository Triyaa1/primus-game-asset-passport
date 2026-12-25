'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Check,
  CheckCircle2,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { usePassportStore } from '@/lib/passport-store';
import {
  describeClaim,
  ITEM_OPTIONS,
  PROVIDER_LIST,
  PROVIDERS,
  RANK_ORDER,
} from '@/lib/providers';
import type { ClaimKind, ClaimRequest, GamePassport, ProviderId, RankTier } from '@/lib/types';
import { cn } from '@/lib/utils';
import { connectWallet, hasInjectedWallet, type SupportedChainId } from '@/lib/wallet';
import { PassportCard } from './passport-card';

const CLAIM_TABS: { kind: ClaimKind; label: string }[] = [
  { kind: 'ownsItem', label: 'Owns Item' },
  { kind: 'rankAtLeast', label: 'Rank Tier' },
  { kind: 'playtimeAtLeast', label: 'Playtime' },
  { kind: 'inventoryValueAtLeast', label: 'Inventory Value' },
];

export function CreatePassportClient() {
  const searchParams = useSearchParams();
  const addPassport = usePassportStore((s) => s.addPassport);
  const attachAnchor = usePassportStore((s) => s.attachAnchor);
  const hydrate = usePassportStore((s) => s.hydrate);

  const initialProvider = useMemo<ProviderId>(() => {
    const p = searchParams.get('provider');
    return p === 'steam' || p === 'riot' || p === 'epic' || p === 'demo' ? p : 'steam';
  }, [searchParams]);

  const initialClaim = useMemo<ClaimKind>(() => {
    const c = searchParams.get('claim');
    return c === 'ownsItem' ||
      c === 'rankAtLeast' ||
      c === 'playtimeAtLeast' ||
      c === 'inventoryValueAtLeast'
      ? c
      : 'ownsItem';
  }, [searchParams]);

  const [providerId, setProviderId] = useState<ProviderId>(initialProvider);
  const [playerInput, setPlayerInput] = useState('dragon_slayer_77');
  const [sessionTokenMasked, setSessionTokenMasked] = useState('');
  const [claimKind, setClaimKind] = useState<ClaimKind>(initialClaim);
  const [targetItem, setTargetItem] = useState('Dragon Blade');
  const [minRank, setMinRank] = useState<RankTier>('Diamond');
  const [minHours, setMinHours] = useState(500);
  const [minValueUSD, setMinValueUSD] = useState(1000);
  const [walletAddress, setWalletAddress] = useState('');
  const [selectedChain, setSelectedChain] = useState<SupportedChainId>('0x61');

  const [submitting, setSubmitting] = useState(false);
  const [anchoring, setAnchoring] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [resultPassport, setResultPassport] = useState<GamePassport | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const activeProvider = PROVIDERS[providerId];

  const claimRequest: ClaimRequest = useMemo(() => {
    return {
      kind: claimKind,
      targetItem,
      minRank,
      minHours: Number(minHours) || 500,
      minValueUSD: Number(minValueUSD) || 1000,
    };
  }, [claimKind, targetItem, minRank, minHours, minValueUSD]);

  const claimDef = useMemo(
    () => describeClaim(claimRequest, providerId),
    [claimRequest, providerId]
  );

  const handleConnectWallet = async () => {
    setErrorMsg(null);
    const res = await connectWallet();
    if (res.address) {
      setWalletAddress(res.address);
      setNoticeMsg(`Wallet connected: ${res.address.slice(0, 6)}...${res.address.slice(-4)}`);
    } else if (res.error) {
      setNoticeMsg(res.error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    setShareFeedback(null);

    try {
      const response = await fetch('/api/passport/attest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId,
          playerInput,
          sessionTokenMasked: sessionTokenMasked || undefined,
          walletAddress: walletAddress || undefined,
          claim: claimRequest,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.passport) {
        setErrorMsg(data.error || 'Could not generate attestation.');
        return;
      }

      const generated = data.passport as GamePassport;
      setResultPassport(generated);
      addPassport(generated);
      setNoticeMsg(data.notice || 'Attestation generated and saved to your Passport Gallery.');
      // Clear masked token immediately after submit so it does not linger in client state
      setSessionTokenMasked('');
    } catch {
      setErrorMsg('Network error while contacting the attestation endpoint.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleShare = async (passport: GamePassport) => {
    const shareUrl = `${window.location.origin}/verify?hash=${encodeURIComponent(passport.proofHash)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareFeedback('Shareable verification link copied to clipboard.');
    } catch {
      setShareFeedback(`Share URL: ${shareUrl}`);
    }
  };

  const handleAnchor = async (passport: GamePassport) => {
    setAnchoring(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/chain/anchor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          proofHash: passport.proofHash,
          chainId: selectedChain,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.anchor) {
        setErrorMsg(data.error || 'Failed to anchor proof hash.');
        return;
      }
      const updated: GamePassport = { ...passport, onChain: data.anchor };
      setResultPassport(updated);
      attachAnchor(passport.id, data.anchor);
      setNoticeMsg(
        `Anchored on ${data.anchor.chainName} at block #${data.anchor.blockNumber.toLocaleString()}.`
      );
    } catch {
      setErrorMsg('Unable to reach anchoring endpoint.');
    } finally {
      setAnchoring(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-border-subtle pb-6">
        <div>
          <p className="font-mono text-xs text-lime">Attestation Studio</p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
            Create Asset Proof
          </h1>
          <p className="mt-2 max-w-xl text-sm text-ink-muted leading-relaxed">
            Pick an allowlisted game provider, define a single claim predicate, and generate a
            shareable Primus Game Asset Passport.
          </p>
        </div>
        <button
          type="button"
          onClick={handleConnectWallet}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 text-xs font-semibold text-ink hover:border-lime hover:text-lime transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
        >
          <Wallet className="h-3.5 w-3.5" strokeWidth={1.75} />
          {walletAddress
            ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}`
            : hasInjectedWallet()
              ? 'Connect Wallet (Optional)'
              : 'Optional Wallet'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Interactive Attestation Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 space-y-6 rounded-xl border-2 border-border-strong bg-surface p-5 sm:p-7 shadow-tactile"
        >
          {/* Step 1: Provider Selection */}
          <fieldset>
            <legend className="text-sm font-semibold text-ink">
              1. Choose allowlisted game provider
            </legend>
            <p className="mt-1 text-xs text-ink-muted">
              Only approved provider API hosts can be queried from the backend.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {PROVIDER_LIST.map((provider) => {
                const selected = provider.id === providerId;
                return (
                  <button
                    key={provider.id}
                    type="button"
                    onClick={() => {
                      setProviderId(provider.id);
                      setPlayerInput(provider.sampleHandles[0].id);
                    }}
                    className={cn(
                      'flex flex-col items-start rounded-lg border-2 px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime',
                      selected
                        ? 'border-lime bg-canvas-elevated text-ink'
                        : 'border-border-subtle bg-canvas text-ink-muted hover:border-border-strong hover:text-ink'
                    )}
                  >
                    <span className="font-display text-sm font-bold">{provider.shortName}</span>
                    <span className="mt-0.5 text-[11px] text-ink-dim truncate w-full">
                      {provider.accentLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Step 2: Player ID / Masked Token */}
          <div className="border-t border-border-subtle pt-6">
            <label htmlFor="playerInput" className="block text-sm font-semibold text-ink">
              2. Player ID or allowlisted profile URL
            </label>
            <input
              id="playerInput"
              type="text"
              required
              value={playerInput}
              onChange={(e) => setPlayerInput(e.target.value)}
              placeholder="e.g. dragon_slayer_77 or https://steamcommunity.com/id/..."
              className="mt-2 w-full rounded-lg border border-border-strong bg-canvas px-3.5 py-2.5 font-mono text-sm text-ink placeholder:text-ink-dim focus:border-lime focus:outline-none focus:ring-2 focus:ring-lime/30"
            />
            <div className="mt-2.5 flex flex-wrap gap-2">
              {activeProvider.sampleHandles.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => setPlayerInput(sample.id)}
                  className="rounded-md border border-border-subtle bg-canvas-elevated px-2.5 py-1 text-xs text-ink-muted hover:border-lime hover:text-ink transition-colors"
                >
                  <span className="font-mono text-ink">{sample.label}</span>
                  <span className="ml-1.5 text-ink-dim">· {sample.outcomeHint}</span>
                </button>
              ))}
            </div>

            <div className="mt-4">
              <label
                htmlFor="sessionTokenMasked"
                className="flex items-center gap-1.5 text-xs font-medium text-ink-muted"
              >
                <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                Optional masked session token (never stored or returned)
              </label>
              <input
                id="sessionTokenMasked"
                type="password"
                autoComplete="off"
                value={sessionTokenMasked}
                onChange={(e) => setSessionTokenMasked(e.target.value)}
                placeholder="Leave blank in Demo Mode"
                className="mt-1.5 w-full rounded-lg border border-border-subtle bg-canvas px-3.5 py-2 font-mono text-xs text-ink placeholder:text-ink-dim focus:border-lime focus:outline-none focus:ring-2 focus:ring-lime/30"
              />
            </div>
          </div>

          {/* Step 3: Claim Type & Threshold */}
          <div className="border-t border-border-subtle pt-6">
            <p className="text-sm font-semibold text-ink">3. Select claim predicate</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 rounded-lg bg-canvas p-1 border border-border-subtle">
              {CLAIM_TABS.map((tab) => {
                const active = claimKind === tab.kind;
                return (
                  <button
                    key={tab.kind}
                    type="button"
                    onClick={() => setClaimKind(tab.kind)}
                    className={cn(
                      'rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime',
                      active
                        ? 'bg-lime text-lime-ink'
                        : 'text-ink-muted hover:text-ink'
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-4">
              {claimKind === 'ownsItem' && (
                <div>
                  <label htmlFor="targetItem" className="block text-xs text-ink-muted mb-1.5">
                    Required item name
                  </label>
                  <select
                    id="targetItem"
                    value={targetItem}
                    onChange={(e) => setTargetItem(e.target.value)}
                    className="w-full rounded-lg border border-border-strong bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-lime focus:outline-none focus:ring-2 focus:ring-lime/30"
                  >
                    {ITEM_OPTIONS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {claimKind === 'rankAtLeast' && (
                <div>
                  <label htmlFor="minRank" className="block text-xs text-ink-muted mb-1.5">
                    Minimum competitive rank
                  </label>
                  <select
                    id="minRank"
                    value={minRank}
                    onChange={(e) => setMinRank(e.target.value as RankTier)}
                    className="w-full rounded-lg border border-border-strong bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-lime focus:outline-none focus:ring-2 focus:ring-lime/30"
                  >
                    {RANK_ORDER.map((tier) => (
                      <option key={tier} value={tier}>
                        {tier}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {claimKind === 'playtimeAtLeast' && (
                <div>
                  <label htmlFor="minHours" className="block text-xs text-ink-muted mb-1.5">
                    Minimum playtime hours
                  </label>
                  <input
                    id="minHours"
                    type="number"
                    min={1}
                    max={50000}
                    value={minHours}
                    onChange={(e) => setMinHours(Number(e.target.value))}
                    className="w-full rounded-lg border border-border-strong bg-canvas px-3.5 py-2.5 font-mono text-sm text-ink tabular-nums focus:border-lime focus:outline-none focus:ring-2 focus:ring-lime/30"
                  />
                </div>
              )}

              {claimKind === 'inventoryValueAtLeast' && (
                <div>
                  <label htmlFor="minValueUSD" className="block text-xs text-ink-muted mb-1.5">
                    Minimum estimated inventory value (USD)
                  </label>
                  <input
                    id="minValueUSD"
                    type="number"
                    min={1}
                    max={1000000}
                    value={minValueUSD}
                    onChange={(e) => setMinValueUSD(Number(e.target.value))}
                    className="w-full rounded-lg border border-border-strong bg-canvas px-3.5 py-2.5 font-mono text-sm text-ink tabular-nums focus:border-lime focus:outline-none focus:ring-2 focus:ring-lime/30"
                  />
                </div>
              )}
            </div>

            {/* Live parsePath Preview */}
            <div className="mt-4 rounded-lg border border-border-subtle bg-canvas-elevated p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-ink-muted">Claim expression</span>
                <span className="font-mono text-lime">{claimDef.expression}</span>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-ink-muted">zkTLS parsePath</span>
                <span className="font-mono text-ink break-all">{claimDef.parsePath}</span>
              </div>
            </div>
          </div>

          {/* Optional target chain for anchoring */}
          <div className="border-t border-border-subtle pt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-ink-muted">
              Optional anchoring network (uses simulated mode if no contract is deployed)
            </div>
            <select
              aria-label="Target testnet chain"
              value={selectedChain}
              onChange={(e) => setSelectedChain(e.target.value as SupportedChainId)}
              className="rounded-lg border border-border-subtle bg-canvas px-3 py-1.5 text-xs text-ink focus:border-lime focus:outline-none"
            >
              <option value="0x61">BNB Chain Testnet (0x61)</option>
              <option value="0x14a34">Base Sepolia (0x14a34)</option>
            </select>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-signal/60 bg-rose-signal/10 px-4 py-3 text-xs text-ink"
            >
              <XCircle className="h-4 w-4 shrink-0 text-rose-signal mt-0.5" strokeWidth={2} />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border-2 border-lime bg-lime px-6 py-3.5 text-sm font-bold text-lime-ink shadow-tactile transition-transform duration-150 ease-out hover:-translate-y-0.5 hover:bg-lime-hover active:translate-y-0.5 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating Primus Attestation...
              </>
            ) : (
              'Generate Asset Passport'
            )}
          </button>
        </form>

        {/* Right: Generated Passport Card & Privacy Diff */}
        <div className="lg:col-span-5 space-y-6">
          {resultPassport ? (
            <>
              <PassportCard
                passport={resultPassport}
                highlight={resultPassport.predicatePassed}
                showActions
                onShare={handleShare}
                onAnchor={handleAnchor}
                anchoring={anchoring}
              />

              {shareFeedback && (
                <div className="flex items-center gap-2 rounded-lg border border-lime/50 bg-canvas-elevated px-4 py-2.5 text-xs text-lime">
                  <Check className="h-4 w-4 shrink-0" strokeWidth={2} />
                  <span className="truncate">{shareFeedback}</span>
                </div>
              )}

              {noticeMsg && (
                <p className="text-xs leading-relaxed text-ink-muted px-1">{noticeMsg}</p>
              )}

              {/* Privacy Diff Panel */}
              <div className="rounded-xl border border-border-strong bg-surface p-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="font-display text-base font-bold text-ink">
                    zkTLS Selective Disclosure
                  </h2>
                  <span className="font-mono text-xs text-ink-dim">1 field exposed</span>
                </div>
                <ul className="divide-y divide-border-subtle text-xs">
                  {resultPassport.privacyDiff.map((field) => (
                    <li
                      key={field.path}
                      className="flex items-start justify-between gap-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-ink flex items-center gap-1.5">
                          {field.exposed ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-lime shrink-0" strokeWidth={2} />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-ink-dim shrink-0" strokeWidth={1.75} />
                          )}
                          <span>{field.label}</span>
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-ink-dim break-all">
                          {field.path}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'font-mono shrink-0 text-right',
                          field.exposed ? 'text-lime font-semibold' : 'text-ink-dim'
                        )}
                      >
                        {field.preview}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <div className="rounded-xl border-2 border-dashed border-border-strong bg-canvas-elevated p-8 text-center">
              <ShieldCheck className="mx-auto h-10 w-10 text-ink-dim" strokeWidth={1.5} />
              <h2 className="mt-4 font-display text-xl font-bold text-ink">
                Your Passport card appears here
              </h2>
              <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                Submit the attestation form to extract{' '}
                <span className="font-mono text-lime">{claimDef.expression}</span> and generate a
                verifiable proof card with selective disclosure.
              </p>
              <div className="mt-6 border-t border-border-subtle pt-4 text-left text-xs space-y-2 text-ink-dim font-mono">
                <p>Provider: {activeProvider.name}</p>
                <p>Host: {activeProvider.apiHost}</p>
                <p className="break-all">Path: {claimDef.parsePath}</p>
              </div>
              <Link
                href="/passports"
                className="mt-6 inline-block text-xs font-semibold text-lime hover:text-lime-hover underline underline-offset-4"
              >
                Or view saved Passports in the Gallery
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
