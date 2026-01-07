// Contract addresses with fallbacks for BSC Testnet
export const CONTRACTS = {
  SPEEDTRACK: (import.meta.env.VITE_SPEEDTRACK_ADDRESS || '0x9443Cabc9717BAA3DB222CC3287a0f58437aD0Cd') as `0x${string}`,
  SPEEDTRACK_VIEWER: (import.meta.env.VITE_SPEEDTRACK_VIEWER_ADDRESS || '0x2effd2aEEDa71E9d0765447583D8964D009e6A46') as `0x${string}`,
  STTOKEN: (import.meta.env.VITE_STTOKEN_ADDRESS || '0xb0eA5B2F8C6fDa3204AEE79f593Ff4D51b6e7D4E') as `0x${string}`,
  USDT: (import.meta.env.VITE_USDT_ADDRESS || '0x0D3E80cBc9DDC0a3Fdee912b99C50cd0b5761eE3') as `0x${string}`,
};

// Token decimals - USDT on BSC Testnet has 18 decimals
export const USDT_DECIMALS = 18;
export const ST_DECIMALS = 18;

// Multiple RPC endpoints for better reliability
export const BSC_TESTNET_RPC_URLS = [
  'https://data-seed-prebsc-1-s1.bnbchain.org:8545',
  'https://data-seed-prebsc-2-s1.bnbchain.org:8545',
  'https://data-seed-prebsc-1-s2.bnbchain.org:8545',
  'https://bsc-testnet-rpc.publicnode.com',
];

export const BSC_TESTNET = {
  chainId: parseInt(import.meta.env.VITE_CHAIN_ID || '97'),
  chainIdHex: '0x61',
  name: 'BSC Testnet',
  rpcUrl: import.meta.env.VITE_RPC_URL || BSC_TESTNET_RPC_URLS[0],
  rpcUrls: BSC_TESTNET_RPC_URLS,
  blockExplorer: import.meta.env.VITE_BLOCK_EXPLORER || 'https://testnet.bscscan.com',
  nativeCurrency: {
    name: 'BNB',
    symbol: 'BNB',
    decimals: 18,
  },
};

export const NETWORK_CONFIG = BSC_TESTNET;
