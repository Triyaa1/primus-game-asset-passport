import { NextRequest, NextResponse } from 'next/server';
import { verifyPassportAttestation } from '@/lib/server/primus';
import type { GamePassport } from '@/lib/types';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const candidate = (body?.passport ?? body) as GamePassport;

    if (!candidate || typeof candidate !== 'object') {
      return NextResponse.json(
        {
          valid: false,
          verdict: 'INVALID_FORMAT',
          headline: 'No Passport payload received',
          explanation: 'Paste a complete Game Asset Passport JSON object to verify it.',
          checks: [],
          verifiedAt: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    const result = await verifyPassportAttestation(candidate);
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        valid: false,
        verdict: 'INVALID_FORMAT',
        headline: 'Could not parse verification payload',
        explanation: 'Check that the pasted text is valid JSON without trailing commas or truncation.',
        checks: [],
        verifiedAt: new Date().toISOString(),
      },
      { status: 400 }
    );
  }
}
