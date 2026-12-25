import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="border-t border-border-subtle bg-canvas-elevated">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/"
              className="font-display text-lg font-bold tracking-tight text-ink"
            >
              Primus Passport
            </Link>
            <p className="mt-1.5 text-xs text-ink-muted max-w-md leading-relaxed">
              Cross-game asset proofs powered by Primus zkTLS Core SDK. Demo provider profiles
              are deterministic snapshots; configure server credentials for live attestor nodes.
            </p>
          </div>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-6 text-xs font-medium text-ink-muted"
          >
            <Link href="/" className="hover:text-ink transition-colors whitespace-nowrap">
              Overview
            </Link>
            <Link href="/create" className="hover:text-ink transition-colors whitespace-nowrap">
              Create Proof
            </Link>
            <Link href="/verify" className="hover:text-ink transition-colors whitespace-nowrap">
              Verify
            </Link>
            <Link href="/passports" className="hover:text-ink transition-colors whitespace-nowrap">
              Gallery
            </Link>
          </nav>
        </div>
        <div className="mt-8 border-t border-border-subtle pt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-ink-dim">
          <span>© 2026 Primus Game Asset Passport</span>
          <span>Optional contract registry: contracts/GamePassportRegistry.sol</span>
        </div>
      </div>
    </footer>
  );
}
