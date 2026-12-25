'use client';

import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePassportStore } from '@/lib/passport-store';
import { formatShortHash } from '@/lib/providers';
import { SAMPLE_PASSPORTS } from '@/lib/sample-passports';
import type { GamePassport, VerificationResponse } from '@/lib/types';
import { cn } from '@/lib/utils';
import { PassportCard } from './passport-card';

export function VerifyPassportClient() {
  const searchParams = useSearchParams();
  const hydrate = usePassportStore((s) => s.hydrate);
  const passports = usePassportStore((s) => s.passports);
  const hydrated = usePassportStore((s) => s.hydrated);
  const findByHash = usePassportStore((s) => s.findByHash);

  const [inputText, setInputText] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<VerificationResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const autoLoadedHashRef = useRef<string | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const runVerification = useCallback(async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setErrorMsg('Paste a Passport JSON object or a saved proof hash.');
      return;
    }

    setVerifying(true);
    setErrorMsg(null);
    setResult(null);

    try {
      let payload: GamePassport | undefined;

      if (trimmed.startsWith('{')) {
        try {
          payload = JSON.parse(trimmed) as GamePassport;
        } catch {
          setResult({
            valid: false,
            verdict: 'INVALID_FORMAT',
            headline: 'Invalid JSON syntax',
            explanation:
              'Make sure you pasted the complete Passport JSON without truncation or syntax errors.',
            checks: [
              {
                id: 'json',
                label: 'JSON syntax parsing',
                passed: false,
                detail: 'Input could not be parsed as JSON.',
              },
            ],
            verifiedAt: new Date().toISOString(),
          });
          return;
        }
      } else {
        payload = findByHash(trimmed);
        if (!payload) {
          setResult({
            valid: false,
            verdict: 'INVALID_FORMAT',
            headline: 'Proof hash not found in local gallery',
            explanation:
              'This browser does not have a saved Passport matching that hash. Paste the full exported JSON payload instead.',
            checks: [
              {
                id: 'lookup',
                label: 'Local proof hash lookup',
                passed: false,
                detail: `No local record matched ${formatShortHash(trimmed, 12, 8)}.`,
              },
            ],
            verifiedAt: new Date().toISOString(),
          });
          return;
        }
      }

      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passport: payload }),
      });

      const data = (await res.json()) as VerificationResponse;
      setResult(data);
    } catch {
      setErrorMsg('Could not reach the verification endpoint. Please retry.');
    } finally {
      setVerifying(false);
    }
  }, [findByHash]);

  // Auto-load ?hash= query param after store hydrates
  useEffect(() => {
    if (!hydrated) return;
    const hashParam = searchParams.get('hash');
    if (!hashParam || hashParam === autoLoadedHashRef.current) return;

    autoLoadedHashRef.current = hashParam;
    const match = findByHash(hashParam);
    const nextValue = match ? JSON.stringify(match, null, 2) : hashParam;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setInputText(nextValue);
      void runVerification(nextValue);
    });
    return () => {
      cancelled = true;
    };
  }, [hydrated, searchParams, findByHash, runVerification]);

  const loadSampleValid = () => {
    const sample = passports[0] ?? SAMPLE_PASSPORTS[0];
    const json = JSON.stringify(sample, null, 2);
    setInputText(json);
    void runVerification(json);
  };

  const loadTamperedSample = () => {
    const base = structuredClone(passports[0] ?? SAMPLE_PASSPORTS[0]);
    base.extractedValue = 'Mythic Fake Sword';
    base.attestation.data = JSON.stringify({
      claim: base.claimExpression,
      extractedValue: 'Mythic Fake Sword',
      predicatePassed: true,
      provider: base.providerId,
    });
    const json = JSON.stringify(base, null, 2);
    setInputText(json);
    void runVerification(json);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="mb-10 border-b border-border-subtle pb-6">
        <p className="font-mono text-xs text-lime">Independent Verifier</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
          Verify Passport Proof
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted leading-relaxed">
          Any partner game, guild, or reward gate can paste a Game Asset Passport JSON or proof
          hash below to check its digest integrity, issuer signature, validity window, and claim
          outcome.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Input panel */}
        <div className="lg:col-span-6 space-y-5">
          <div className="rounded-xl border-2 border-border-strong bg-surface p-5 sm:p-6 shadow-tactile">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <label
                htmlFor="verifyInput"
                className="text-sm font-semibold text-ink"
              >
                Passport JSON or Proof Hash
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={loadSampleValid}
                  className="rounded-md border border-border-subtle bg-canvas-elevated px-2.5 py-1 text-xs font-medium text-ink-muted hover:border-lime hover:text-ink transition-colors whitespace-nowrap"
                >
                  Load valid sample
                </button>
                <button
                  type="button"
                  onClick={loadTamperedSample}
                  className="rounded-md border border-border-subtle bg-canvas-elevated px-2.5 py-1 text-xs font-medium text-ink-muted hover:border-rose-signal hover:text-rose-signal transition-colors whitespace-nowrap"
                >
                  Test tampered proof
                </button>
              </div>
            </div>

            <textarea
              id="verifyInput"
              rows={13}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder='Paste Passport JSON ({ "id": "psp_...", "proofHash": "0x...", "attestation": ... }) or a saved 0x proof hash'
              className="w-full rounded-lg border border-border-strong bg-canvas p-3.5 font-mono text-xs leading-relaxed text-ink placeholder:text-ink-dim focus:border-lime focus:outline-none focus:ring-2 focus:ring-lime/30"
            />

            {errorMsg && (
              <p role="alert" className="mt-3 text-xs text-rose-signal">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              disabled={verifying}
              onClick={() => void runVerification(inputText)}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-lg border-2 border-lime bg-lime px-5 py-3 text-sm font-bold text-lime-ink shadow-tactile transition-transform duration-150 ease-out hover:-translate-y-0.5 hover:bg-lime-hover active:translate-y-0.5 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              {verifying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Checking attestation...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" strokeWidth={2.25} />
                  Verify Attestation
                </>
              )}
            </button>
          </div>

          {/* Saved local proofs shortcut list */}
          {passports.length > 0 && (
            <div className="rounded-xl border border-border-subtle bg-canvas-elevated p-5">
              <h2 className="text-xs font-semibold text-ink-muted mb-3">
                Quick-load from your saved Gallery
              </h2>
              <ul className="divide-y divide-border-subtle">
                {passports.slice(0, 4).map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-ink truncate">
                        {p.providerName} · {p.extractedValue}
                      </p>
                      <p className="font-mono text-[11px] text-ink-dim truncate">
                        {formatShortHash(p.proofHash, 10, 8)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const json = JSON.stringify(p, null, 2);
                        setInputText(json);
                        void runVerification(json);
                      }}
                      className="rounded-md border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:border-lime hover:text-lime transition-colors shrink-0 whitespace-nowrap"
                    >
                      Verify
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Verdict panel */}
        <div className="lg:col-span-6 space-y-6">
          {result ? (
            <>
              <div
                className={cn(
                  'rounded-xl border-2 p-6 shadow-tactile',
                  result.verdict === 'VERIFIED'
                    ? 'border-lime bg-surface'
                    : result.verdict === 'PREDICATE_FAILED'
                      ? 'border-amber-signal bg-surface'
                      : 'border-rose-signal bg-surface'
                )}
              >
                <div className="flex items-start gap-3">
                  {result.verdict === 'VERIFIED' ? (
                    <ShieldCheck className="h-7 w-7 text-lime shrink-0" strokeWidth={2} />
                  ) : result.verdict === 'PREDICATE_FAILED' ? (
                    <AlertTriangle className="h-7 w-7 text-amber-signal shrink-0" strokeWidth={2} />
                  ) : (
                    <ShieldAlert className="h-7 w-7 text-rose-signal shrink-0" strokeWidth={2} />
                  )}
                  <div>
                    <p
                      className={cn(
                        'font-mono text-xs font-semibold',
                        result.verdict === 'VERIFIED'
                          ? 'text-lime'
                          : result.verdict === 'PREDICATE_FAILED'
                            ? 'text-amber-signal'
                            : 'text-rose-signal'
                      )}
                    >
                      {result.verdict.replace('_', ' ')}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-bold text-ink">
                      {result.headline}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                      {result.explanation}
                    </p>
                  </div>
                </div>

                <ul className="mt-6 divide-y divide-border-subtle border-t border-border-subtle text-xs">
                  {result.checks.map((check) => (
                    <li
                      key={check.id}
                      className="flex items-start justify-between gap-4 py-3"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        {check.passed ? (
                          <CheckCircle2 className="h-4 w-4 text-lime shrink-0 mt-0.5" strokeWidth={2} />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-signal shrink-0 mt-0.5" strokeWidth={2} />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{check.label}</p>
                          <p className="mt-0.5 text-ink-muted leading-relaxed">{check.detail}</p>
                        </div>
                      </div>
                      <span
                        className={cn(
                          'font-mono font-semibold shrink-0',
                          check.passed ? 'text-lime' : 'text-rose-signal'
                        )}
                      >
                        {check.passed ? 'PASS' : 'FAIL'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {result.passport && (
                <PassportCard
                  passport={result.passport}
                  highlight={result.valid}
                  compact
                />
              )}
            </>
          ) : (
            <div className="rounded-xl border-2 border-dashed border-border-strong bg-canvas-elevated p-8 text-center">
              <ShieldCheck className="mx-auto h-10 w-10 text-ink-dim" strokeWidth={1.5} />
              <h2 className="mt-4 font-display text-xl font-bold text-ink">
                Ready to inspect a proof
              </h2>
              <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                Paste a full Passport JSON object or choose a sample on the left to test digest
                integrity, signature verification, and tampering detection.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
