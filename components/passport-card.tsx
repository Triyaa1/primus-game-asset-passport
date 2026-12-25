'use client';

import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Link2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { formatPassportDate, formatShortHash } from '@/lib/providers';
import type { GamePassport } from '@/lib/types';
import { cn } from '@/lib/utils';
import { SafeArtwork } from './safe-artwork';

interface PassportCardProps {
  passport: GamePassport;
  highlight?: boolean;
  compact?: boolean;
  showActions?: boolean;
  onShare?: (passport: GamePassport) => void;
  onAnchor?: (passport: GamePassport) => void;
  onDelete?: (id: string) => void;
  anchoring?: boolean;
}

export function PassportCard({
  passport,
  highlight = false,
  compact = false,
  showActions = false,
  onShare,
  onAnchor,
  onDelete,
  anchoring = false,
}: PassportCardProps) {
  const [copiedHash, setCopiedHash] = useState(false);

  const handleCopyHash = async () => {
    try {
      await navigator.clipboard.writeText(passport.proofHash);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 1800);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(passport, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `primus-passport-${passport.id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <article
      className={cn(
        'flex flex-col overflow-hidden rounded-xl border-2 bg-surface transition-transform duration-200 ease-out',
        highlight
          ? 'border-lime shadow-tactile-lg'
          : passport.predicatePassed
            ? 'border-border-strong shadow-tactile'
            : 'border-rose-signal/60 shadow-tactile'
      )}
    >
      {/* Embossed Passport Header Strip */}
      <div className="passport-stripes flex items-center justify-between gap-3 border-b border-border-subtle px-5 py-3">
        <div className="flex items-center gap-2 text-xs text-ink-muted min-w-0">
          <span className="font-semibold text-ink truncate">{passport.providerName}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{passport.claimLabel}</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold shrink-0 whitespace-nowrap">
          {passport.predicatePassed ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-lime" strokeWidth={2} />
              <span className="text-lime">
                {passport.isSample ? 'Demo Sample' : 'Verified'}
              </span>
            </>
          ) : (
            <>
              <XCircle className="h-3.5 w-3.5 text-rose-signal" strokeWidth={2} />
              <span className="text-rose-signal">Claim Not Met</span>
            </>
          )}
        </div>
      </div>

      {/* Collectible Artwork Window */}
      <div className={cn('relative w-full', compact ? 'h-40' : 'h-48 sm:h-52')}>
        <SafeArtwork
          src={passport.cardArtwork}
          alt={`${passport.gameTitle} ${passport.claimLabel} artwork`}
          className="h-full w-full"
          imageClassName={cn(
            passport.claimKind === 'ownsItem' ? 'object-cover' : 'object-cover'
          )}
          fallbackLabel={passport.gameTitle}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface via-surface/35 to-transparent" />
        <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink-muted truncate">
              {passport.gameTitle}
            </p>
            <h3 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-ink leading-tight truncate">
              {passport.extractedValue}
            </h3>
          </div>
          <span className="font-mono text-xs text-ink-muted shrink-0 whitespace-nowrap">
            {passport.mode === 'primus-zktls' ? 'Primus zkTLS' : 'Demo Proof'}
          </span>
        </div>
      </div>

      {/* Verified Claim Metadata Table */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="rounded-lg border border-border-subtle bg-canvas-elevated px-3.5 py-2.5">
            <p className="text-xs text-ink-dim">Verified predicate</p>
            <p className="mt-0.5 font-mono text-sm font-medium text-lime break-all">
              {passport.claimExpression}
            </p>
          </div>

          <dl className="mt-4 divide-y divide-border-subtle text-xs">
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-ink-muted">Redacted Player</dt>
              <dd className="font-mono font-medium text-ink tabular-nums">
                {passport.redactedHandle}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-ink-muted">Issued</dt>
              <dd className="font-mono text-ink tabular-nums">
                {formatPassportDate(passport.issuedAt)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-ink-muted">Proof Hash</dt>
              <dd className="flex items-center gap-1.5 font-mono text-ink tabular-nums">
                <span>{formatShortHash(passport.proofHash, 8, 6)}</span>
                <button
                  type="button"
                  onClick={handleCopyHash}
                  title="Copy full proof hash"
                  className="inline-flex h-6 w-6 items-center justify-center rounded border border-border-subtle text-ink-muted hover:border-border-strong hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
                >
                  {copiedHash ? (
                    <Check className="h-3 w-3 text-lime" strokeWidth={2} />
                  ) : (
                    <Copy className="h-3 w-3" strokeWidth={1.75} />
                  )}
                </button>
              </dd>
            </div>
            {passport.onChain && (
              <div className="flex items-center justify-between gap-3 py-2">
                <dt className="text-ink-muted flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-cyan-signal" strokeWidth={1.75} />
                  <span>Chain Anchor</span>
                </dt>
                <dd className="font-mono text-cyan-signal truncate max-w-[190px]">
                  {formatShortHash(passport.onChain.txHash, 7, 5)}
                </dd>
              </div>
            )}
          </dl>
        </div>

        {showActions && (
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-4">
            {onShare && (
              <button
                type="button"
                onClick={() => onShare(passport)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border-2 border-lime bg-lime px-3 py-2 text-xs font-bold text-lime-ink transition-colors hover:bg-lime-hover whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
              >
                <Link2 className="h-3.5 w-3.5" strokeWidth={2} />
                Share Passport
              </button>
            )}
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-canvas-elevated px-3 py-2 text-xs font-medium text-ink hover:border-ink transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              JSON
            </button>
            <Link
              href={`/verify?hash=${encodeURIComponent(passport.proofHash)}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-canvas-elevated px-3 py-2 text-xs font-medium text-ink hover:border-ink transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
            >
              <ShieldAlert className="h-3.5 w-3.5" strokeWidth={1.75} />
              Verify
            </Link>
            {onAnchor && !passport.onChain && passport.predicatePassed && (
              <button
                type="button"
                disabled={anchoring}
                onClick={() => onAnchor(passport)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-cyan-signal/50 bg-canvas-elevated px-3 py-2 text-xs font-medium text-cyan-signal hover:border-cyan-signal disabled:opacity-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-signal"
              >
                {anchoring ? 'Anchoring...' : 'Anchor On-Chain'}
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(passport.id)}
                aria-label="Delete passport"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle text-ink-muted hover:border-rose-signal hover:text-rose-signal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-signal"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
