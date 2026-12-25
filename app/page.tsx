import Link from 'next/link';
import { ArrowRight, Check, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { HeroPassportPreview } from '@/components/hero-passport-preview';
import { SafeArtwork } from '@/components/safe-artwork';
import { ASSETS } from '@/lib/providers';

const COMPARISON_ROWS = [
  {
    feature: 'Game account credentials',
    legacy: 'Password or broad OAuth token required',
    primus: 'Never collected or exposed to any dApp',
  },
  {
    feature: 'Inventory & profile privacy',
    legacy: 'Full armory, email, and match history leaked',
    primus: 'Only the single parsePath claim field extracted',
  },
  {
    feature: 'Independent verification',
    legacy: 'Trust a centralized screenshot or scraper',
    primus: 'Cryptographic attestation verified in /verify',
  },
  {
    feature: 'Cross-game portability',
    legacy: 'Re-link accounts for every new partner app',
    primus: 'Reusable JSON proof card and optional on-chain hash',
  },
];

const PIPELINE_STEPS = [
  {
    index: '01',
    title: 'Select an allowlisted provider',
    body: 'Choose Steam, Riot Games, Epic Games, or the deterministic Demo Arena. Your player handle is validated server-side against strict provider rules before any lookup runs.',
    detail: 'Allowlist: steam · riot · epic · demo',
  },
  {
    index: '02',
    title: 'Extract only the claimed field',
    body: 'Primus zkTLS Core SDK evaluates a single JSONPath expression against the HTTPS response and seals the predicate result without bundling raw inventory, MMR, or emails.',
    detail: 'parsePath: $.steam.competitive.rank',
  },
  {
    index: '03',
    title: 'Share or verify anywhere',
    body: 'Mint a tactile Game Asset Passport card containing your redacted handle, claim outcome, and SHA-256 proof digest. Any game or reward gate can check it independently.',
    detail: 'Output: Signed JSON · Optional BNB / Base hash',
  },
];

const CLAIM_SHOWCASE = [
  {
    href: '/create?provider=steam&claim=ownsItem',
    provider: 'Steam Network',
    title: 'Rare Item Ownership',
    expression: 'ownsItem("Dragon Blade")',
    summary: 'Unlock guild perks or cosmetic bridges by proving one item exists in your armory.',
    image: ASSETS.dragonBlade,
    span: 'md:col-span-2',
  },
  {
    href: '/create?provider=riot&claim=rankAtLeast',
    provider: 'Riot Games',
    title: 'Competitive Rank Tier',
    expression: 'rank >= Diamond',
    summary: 'Gate competitive tournaments and creator rewards without leaking match logs.',
    image: ASSETS.riotBadge,
    span: 'md:col-span-1',
  },
  {
    href: '/create?provider=epic&claim=inventoryValueAtLeast',
    provider: 'Epic Games',
    title: 'Vault Valuation Floor',
    expression: 'inventoryValueUSD >= 1000',
    summary: 'Verify collector eligibility based on aggregate value, hiding individual skins.',
    image: ASSETS.epicBadge,
    span: 'md:col-span-1',
  },
  {
    href: '/create?provider=steam&claim=playtimeAtLeast',
    provider: 'Cross-Game Arena',
    title: 'Lifetime Playtime Proof',
    expression: 'playtimeHours >= 500',
    summary: 'Reward veteran players with loyalty drops while keeping account metadata private.',
    image: ASSETS.steamBadge,
    span: 'md:col-span-2',
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      {/* Hero Asymmetric Editorial Split */}
      <section className="grid grid-cols-1 items-stretch gap-10 py-14 lg:grid-cols-12 lg:gap-12 lg:py-20">
        <div className="flex flex-col justify-center lg:col-span-7">
          <p className="font-mono text-xs font-medium tracking-wide text-lime">
            Primus zkTLS · Cross-Game Asset Proofs
          </p>
          <h1 className="mt-4 font-display text-[clamp(2.35rem,4.5vw,3.9rem)] font-extrabold leading-[1.06] tracking-tight text-ink text-balance">
            Prove your game assets without handing over your keys.
          </h1>
          <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-ink-muted">
            Turn Steam, Riot, and Epic achievements into verifiable Game Asset Passports. Extract
            only the item, rank, or playtime claim a reward requires — never passwords, raw
            inventories, or personal account data.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link
              href="/create"
              className="inline-flex items-center gap-2 rounded-lg border-2 border-lime bg-lime px-6 py-3 text-sm font-bold text-lime-ink shadow-tactile transition-transform duration-150 ease-out hover:-translate-y-0.5 hover:bg-lime-hover active:translate-y-0.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              Create Asset Proof
              <ArrowRight className="h-4 w-4" strokeWidth={2.25} />
            </Link>
            <Link
              href="/verify"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink underline decoration-border-strong underline-offset-4 transition-colors hover:text-lime hover:decoration-lime whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime rounded-sm"
            >
              Verify a Passport
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-dim">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
              Zero login credentials stored
            </span>
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
              Server-side provider tokens only
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
              Independent /verify checker
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-center lg:col-span-5">
          <HeroPassportPreview />
        </div>
      </section>

      {/* Full-Width 4-Column Scoreboard Strip */}
      <section
        aria-label="Platform specifications"
        className="grid grid-cols-2 divide-y divide-border-subtle border-y-2 border-border-strong bg-canvas-elevated sm:grid-cols-4 sm:divide-x sm:divide-y-0"
      >
        {[
          { value: '4', label: 'Allowlisted Providers', note: 'Steam, Riot, Epic, Demo' },
          { value: '0', label: 'Passwords Exposed', note: 'Redacted handles only' },
          { value: '4', label: 'Supported Claim Types', note: 'Items, rank, hours, value' },
          { value: '2', label: 'Verification Modes', note: 'Primus zkTLS & Demo HMAC' },
        ].map((stat) => (
          <div key={stat.label} className="px-5 py-6 sm:px-6">
            <p className="font-display text-3xl sm:text-4xl font-extrabold text-lime tabular-nums">
              {stat.value}
            </p>
            <p className="mt-1 text-sm font-semibold text-ink">{stat.label}</p>
            <p className="mt-0.5 text-xs text-ink-dim">{stat.note}</p>
          </div>
        ))}
      </section>

      {/* Section 01: Problem vs Solution Comparison */}
      <section className="py-16 lg:py-20">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-4">
            <p className="font-mono text-xs text-ink-dim">01. The privacy gap</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink text-balance">
              Web2 games don&apos;t talk to Web3 safely.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Reward programs usually ask players to connect full API keys or post public
              screenshots. Primus zkTLS proves the single fact that matters and drops everything
              else.
            </p>
            <div className="mt-6 overflow-hidden rounded-xl border border-border-subtle">
              <SafeArtwork
                src={ASSETS.heroCards}
                alt="Collectible physical gaming identity passes on deep indigo drafting surface"
                className="h-44 w-full"
                fallbackLabel="Game Asset Passports"
              />
            </div>
          </div>

          <div className="lg:col-span-8">
            <div className="overflow-x-auto rounded-xl border-2 border-border-strong bg-surface shadow-tactile">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-subtle bg-canvas-elevated text-xs font-semibold text-ink-muted">
                    <th className="px-5 py-3.5">Requirement</th>
                    <th className="px-5 py-3.5">Legacy Account Linking</th>
                    <th className="px-5 py-3.5 text-lime">Primus Asset Passport</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-sm">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature}>
                      <td className="px-5 py-4 font-medium text-ink whitespace-nowrap">
                        {row.feature}
                      </td>
                      <td className="px-5 py-4 text-ink-muted">
                        <span className="inline-flex items-start gap-2">
                          <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-signal" strokeWidth={2} />
                          <span>{row.legacy}</span>
                        </span>
                      </td>
                      <td className="px-5 py-4 text-ink font-medium">
                        <span className="inline-flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-lime" strokeWidth={2.25} />
                          <span>{row.primus}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Section 02: How Primus zkTLS Attestation Works */}
      <section className="border-t border-border-subtle py-16 lg:py-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs text-ink-dim">02. Verification pipeline</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink text-balance">
              How a Passport proof is forged.
            </h2>
          </div>
          <Link
            href="/create"
            className="text-sm font-semibold text-lime hover:text-lime-hover transition-colors whitespace-nowrap"
          >
            Try the interactive studio →
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {PIPELINE_STEPS.map((step) => (
            <div
              key={step.index}
              className="flex flex-col justify-between rounded-xl border border-border-strong bg-surface p-6 shadow-tactile"
            >
              <div>
                <p className="font-mono text-sm font-semibold text-lime tabular-nums">
                  {step.index}.
                </p>
                <h3 className="mt-3 font-display text-xl font-bold tracking-tight text-ink">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                  {step.body}
                </p>
              </div>
              <p className="mt-6 border-t border-border-subtle pt-3 font-mono text-xs text-ink-dim break-all">
                {step.detail}
              </p>
            </div>
          ))}
        </div>

        {/* Concise SDK reference strip */}
        <div className="mt-8 rounded-xl border border-border-subtle bg-canvas-elevated p-5 sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-3">
            <h3 className="text-sm font-semibold text-ink">
              Server-side Primus Core SDK integration
            </h3>
            <span className="font-mono text-xs text-ink-dim">
              @primuslabs/zktls-core-sdk · Route Handler
            </span>
          </div>
          <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-ink-muted">
            <code>{`const primus = new PrimusCoreTLS();
await primus.init(process.env.PRIMUS_APP_ID, process.env.PRIMUS_APP_SECRET);

const req = primus.generateRequestParams(
  { url: allowlistedProviderUrl, method: "GET", header: { Authorization: serverToken }, body: "" },
  [{ keyName: "rankAtLeast", parseType: "json", parsePath: "$.riot.competitive.rank" }]
);
const signedAttestation = await primus.startAttestation(await primus.sign(req.toJsonString()));
const isValid = primus.verifyAttestation(signedAttestation);`}</code>
          </pre>
        </div>
      </section>

      {/* Section 03: Asymmetric Collectible Claims Showcase */}
      <section className="border-t border-border-subtle py-16 lg:py-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs text-ink-dim">03. Collectible claims</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink text-balance">
              Pick a claim to mint your first Passport.
            </h2>
          </div>
          <Link
            href="/passports"
            className="text-sm font-semibold text-ink-muted hover:text-ink transition-colors whitespace-nowrap"
          >
            Browse Passport Gallery →
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {CLAIM_SHOWCASE.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className={`group flex flex-col overflow-hidden rounded-xl border-2 border-border-strong bg-surface shadow-tactile transition-transform duration-150 ease-out hover:-translate-y-0.5 hover:border-lime focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime ${item.span}`}
            >
              <div className="relative h-48 w-full overflow-hidden">
                <SafeArtwork
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full"
                  imageClassName="transition-transform duration-300 ease-out group-hover:scale-105"
                  fallbackLabel={item.title}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface via-surface/40 to-transparent" />
                <div className="absolute bottom-3 left-5 right-5 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs text-ink-muted">{item.provider}</p>
                    <h3 className="font-display text-xl font-bold text-ink">
                      {item.title}
                    </h3>
                  </div>
                  <ArrowRight
                    className="h-5 w-5 text-lime transition-transform duration-150 group-hover:translate-x-1 shrink-0"
                    strokeWidth={2}
                  />
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <p className="text-sm leading-relaxed text-ink-muted">{item.summary}</p>
                <p className="mt-4 font-mono text-xs text-lime">{item.expression}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
