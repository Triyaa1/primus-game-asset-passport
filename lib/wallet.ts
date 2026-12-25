'use client';

export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] | Record<string, unknown> }) => Promise<unknown>;
}

export const SUPPORTED_CHAINS = {
  '0x61': {
    chainId: '0x61',
    chainName: 'BNB Smart Chain Testnet',
    nativeCurrency: { name: 'tBNB', symbol: 'tBNB', decimals: 18 },
    rpcUrls: ['https://data-seed-prebsc-1-s1.bnbchain.org:8545/'],
    blockExplorerUrls: ['https://testnet.bscscan.com'],
  },
  '0x14a34': {
    chainId: '0x14a34',
    chainName: 'Base Sepolia',
    nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://sepolia.base.org'],
    blockExplorerUrls: ['https://sepolia.basescan.org'],
  },
} as const;

export type SupportedChainId = keyof typeof SUPPORTED_CHAINS;

function getEthereum(): Eip1193Provider | null {
  if (typeof window === 'undefined') return null;
  const eth = (window as unknown as { ethereum?: Eip1193Provider }).ethereum;
  return eth && typeof eth.request === 'function' ? eth : null;
}

export function hasInjectedWallet(): boolean {
  return Boolean(getEthereum());
}

export async function connectWallet(): Promise<{ address: string | null; error?: string }> {
  const eth = getEthereum();
  if (!eth) {
    return {
      address: null,
      error: 'No browser wallet detected. You can still use Simulated Chain Anchoring below.',
    };
  }
  try {
    const accounts = (await eth.request({ method: 'eth_requestAccounts' })) as string[];
    return { address: accounts?.[0] ?? null };
  } catch {
    return { address: null, error: 'Wallet connection request was dismissed.' };
  }
}

export async function switchToChain(chainId: SupportedChainId): Promise<boolean> {
  const eth = getEthereum();
  if (!eth) return false;
  try {
    await eth.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId }],
    });
    return true;
  } catch {
    try {
      await eth.request({
        method: 'wallet_addEthereumChain',
        params: [SUPPORTED_CHAINS[chainId]],
      });
      return true;
    } catch {
      return false;
    }
  }
}
