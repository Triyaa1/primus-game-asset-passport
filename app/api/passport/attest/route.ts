import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { parsePlayerHandleInput, RANK_ORDER } from '@/lib/providers';
import { fetchAllowlistedProviderRecord } from '@/lib/server/game-data';
import { generatePassportAttestation } from '@/lib/server/primus';
import type { RankTier } from '@/lib/types';

export const runtime = 'nodejs';

const attestRequestSchema = z.object({
  providerId: z.enum(['steam', 'riot', 'epic', 'demo']),
  playerInput: z.string().min(3).max(160),
  sessionTokenMasked: z.string().max(256).optional(),
  walletAddress: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/)
    .optional()
    .or(z.literal('')),
  claim: z.object({
    kind: z.enum(['ownsItem', 'rankAtLeast', 'playtimeAtLeast', 'inventoryValueAtLeast']),
    targetItem: z.string().min(1).max(64).optional(),
    minRank: z.enum(RANK_ORDER as [RankTier, ...RankTier[]]).optional(),
    minHours: z.number().finite().int().min(1).max(50000).optional(),
    minValueUSD: z.number().finite().int().min(1).max(1000000).optional(),
  }),
});

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const parsed = attestRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: 'Invalid attestation request fields.',
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { providerId, playerInput, sessionTokenMasked, walletAddress, claim } = parsed.data;
    const playerId = parsePlayerHandleInput(playerInput);
    if (!playerId) {
      return NextResponse.json(
        {
          error:
            'Enter a valid player ID (3–48 letters, numbers, _, ., #, -) or an allowlisted Steam/Tracker profile URL.',
        },
        { status: 400 }
      );
    }

    const providerKey: 'steam' | 'riot' | 'epic' = providerId === 'demo' ? 'steam' : providerId;
    const { providerUrl, payload } = await fetchAllowlistedProviderRecord(
      providerId,
      playerId,
      sessionTokenMasked
    );

    const record = payload[providerKey];
    const passport = await generatePassportAttestation({
      providerId,
      providerUrl,
      playerId,
      claim,
      record,
      walletAddress: walletAddress || undefined,
    });

    return NextResponse.json(
      {
        passport,
        notice:
          passport.mode === 'primus-zktls'
            ? 'Attested via live Primus zkTLS Core SDK.'
            : 'Attested in server-signed Demo Mode. Configure PRIMUS_APP_ID and PRIMUS_APP_SECRET with DEMO_MODE=false for live zkTLS nodes.',
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Unable to generate attestation right now. Please retry.' },
      { status: 500 }
    );
  }
}
