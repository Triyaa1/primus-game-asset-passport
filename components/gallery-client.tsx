'use client';

import Link from 'next/link';
import { Check, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { usePassportStore } from '@/lib/passport-store';
import type { ClaimKind, GamePassport, ProviderId } from '@/lib/types';
import { cn } from '@/lib/utils';
import { PassportCard } from './passport-card';

type ProviderFilter = 'all' | ProviderId;
type ClaimFilter = 'all' | ClaimKind;
type StatusFilter = 'all' | 'verified' | 'failed' | 'onchain';

export function GalleryClient() {
  const passports = usePassportStore((s) => s.passports);
  const hydrated = usePassportStore((s) => s.hydrated);
  const hydrate = usePassportStore((s) => s.hydrate);
  const removePassport = usePassportStore((s) => s.removePassport);
  const attachAnchor = usePassportStore((s) => s.attachAnchor);
  const clearSamples = usePassportStore((s) => s.clearSamples);
  const restoreSamples = usePassportStore((s) => s.restoreSamples);

  const [providerFilter, setProviderFilter] = useState<ProviderFilter>('all');
  const [claimFilter, setClaimFilter] = useState<ClaimFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [anchoringId, setAnchoringId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const hasSamples = useMemo(
    () => passports.some((item) => item.isSample),
    [passports]
  );

  const filtered = useMemo(() => {
    return passports.filter((item) => {
      if (providerFilter !== 'all' && item.providerId !== providerFilter) return false;
      if (claimFilter !== 'all' && item.claimKind !== claimFilter) return false;
      if (statusFilter === 'verified' && !item.predicatePassed) return false;
      if (statusFilter === 'failed' && item.predicatePassed) return false;
      if (statusFilter === 'onchain' && !item.onChain) return false;
      return true;
    });
  }, [passports, providerFilter, claimFilter, statusFilter]);

  const handleShare = async (passport: GamePassport) => {
    const url = `${window.location.origin}/verify?hash=${encodeURIComponent(passport.proofHash)}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Copied verification link to clipboard.');
    } catch {
      showToast(`Share URL ready: /verify?hash=${passport.proofHash.slice(0, 10)}...`);
    }
  };

  const handleAnchor = async (passport: GamePassport) => {
    setAnchoringId(passport.id);
    try {
      const res = await fetch('/api/chain/anchor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          proofHash: passport.proofHash,
          chainId: '0x61',
        }),
      });
      const data = await res.json();
      if (res.ok && data.anchor) {
        attachAnchor(passport.id, data.anchor);
        showToast(`Anchored proof on ${data.anchor.chainName}.`);
      } else {
        showToast(data.error || 'Could not anchor proof.');
      }
    } catch {
      showToast('Network error while anchoring proof.');
    } finally {
      setAnchoringId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-border-subtle pb-6">
        <div>
          <p className="font-mono text-xs text-lime">Local Collection</p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
            Passport Gallery
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Saved proofs stored in your browser&apos;s localStorage. Sample showcase cards are
            clearly labeled and can be removed at any time.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasSamples ? (
            <button
              type="button"
              onClick={clearSamples}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Clear Samples
            </button>
          ) : (
            <button
              type="button"
              onClick={restoreSamples}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              Restore Samples
            </button>
          )}
          <Link
            href="/create"
            className="inline-flex items-center gap-1.5 rounded-lg border-2 border-lime bg-lime px-4 py-2 text-xs font-bold text-lime-ink shadow-tactile hover:bg-lime-hover transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
            New Proof
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mb-8 flex flex-col gap-4 rounded-xl border border-border-subtle bg-canvas-elevated p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ['all', 'All Games'],
            ['steam', 'Steam'],
            ['riot', 'Riot'],
            ['epic', 'Epic'],
            ['demo', 'Demo'],
          ] as [ProviderFilter, string][]).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setProviderFilter(val)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap',
                providerFilter === val
                  ? 'bg-lime text-lime-ink'
                  : 'bg-surface text-ink-muted hover:text-ink'
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by claim type"
            value={claimFilter}
            onChange={(e) => setClaimFilter(e.target.value as ClaimFilter)}
            className="rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs text-ink focus:border-lime focus:outline-none"
          >
            <option value="all">All Claims</option>
            <option value="ownsItem">Item Ownership</option>
            <option value="rankAtLeast">Competitive Rank</option>
            <option value="playtimeAtLeast">Playtime Hours</option>
            <option value="inventoryValueAtLeast">Inventory Value</option>
          </select>

          <select
            aria-label="Filter by verification status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-xs text-ink focus:border-lime focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="verified">Verified</option>
            <option value="failed">Claim Not Met</option>
            <option value="onchain">On-Chain Anchored</option>
          </select>

          <span className="font-mono text-xs text-ink-dim tabular-nums whitespace-nowrap">
            {filtered.length} shown
          </span>
        </div>
      </div>

      {toast && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-lime/50 bg-canvas-elevated px-4 py-2.5 text-xs text-lime">
          <Check className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{toast}</span>
        </div>
      )}

      {!hydrated ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-96 animate-pulse rounded-xl border border-border-subtle bg-surface"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-border-strong bg-canvas-elevated px-6 py-16 text-center">
          <h2 className="font-display text-xl font-bold text-ink">No matching Passports</h2>
          <p className="mt-2 text-sm text-ink-muted">
            Adjust the filters above or create a new Game Asset Passport proof.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setProviderFilter('all');
                setClaimFilter('all');
                setStatusFilter('all');
              }}
              className="rounded-lg border border-border-strong bg-surface px-4 py-2 text-xs font-semibold text-ink hover:border-lime hover:text-lime transition-colors"
            >
              Reset Filters
            </button>
            <Link
              href="/create"
              className="rounded-lg border-2 border-lime bg-lime px-4 py-2 text-xs font-bold text-lime-ink"
            >
              Create Asset Proof
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((passport) => (
            <PassportCard
              key={passport.id}
              passport={passport}
              compact
              showActions
              onShare={handleShare}
              onAnchor={handleAnchor}
              onDelete={removePassport}
              anchoring={anchoringId === passport.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
