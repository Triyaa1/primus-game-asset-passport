import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import type { OnChainAnchor } from '@/lib/types';

export const runtime = 'nodejs';

const anchorSchema = z.object({
  proofHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/),
  chainId: z.enum(['0x61', '0x14a34']).default('0x61'),
});

const CHAINS = {
  '0x61': {
    name: 'BNB Chain Testnet',
    baseBlock: 49280000,
  },
  '0x14a34': {
    name: 'Base Sepolia',
    baseBlock: 21450000,
  },
} as const;

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = anchorSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Expected a 32-byte hex proofHash (0x...) and supported testnet chainId.' },
        { status: 400 }
      );
    }

    const { proofHash, chainId } = parsed.data;
    const chain = CHAINS[chainId];
    const contractAddress =
      process.env.NEXT_PUBLIC_REGISTRY_CONTRACT_ADDRESS?.trim() ||
      '0x000000000000000000000000000000000000CaFe';

    const mockChainEnabled = process.env.MOCK_CHAIN !== 'false';
    if (!mockChainEnabled && !process.env.NEXT_PUBLIC_REGISTRY_CONTRACT_ADDRESS) {
      return NextResponse.json(
        {
          error:
            'Registry contract address is not configured. Deploy contracts/GamePassportRegistry.sol or enable MOCK_CHAIN=true.',
        },
        { status: 400 }
      );
    }

    const txDigest = crypto
      .createHash('sha256')
      .update(`${proofHash}:${chainId}:${contractAddress}:${Date.now()}`)
      .digest('hex');

    const anchor: OnChainAnchor = {
      txHash: `0x${txDigest}`,
      chainId,
      chainName: `${chain.name} (Simulated)`,
      contractAddress,
      blockNumber: chain.baseBlock + (parseInt(txDigest.slice(0, 4), 16) % 9000),
      anchoredAt: new Date().toISOString(),
      simulated: true,
    };

    return NextResponse.json({ anchor }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'Unable to anchor proof hash right now.' },
      { status: 500 }
    );
  }
}
