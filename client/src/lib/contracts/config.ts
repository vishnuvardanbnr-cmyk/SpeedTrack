export const CONTRACTS = {
  SPEEDTRACK: '0x87bf72735342F7404C98b47B6A1c743925b1f783',
  STTOKEN: '0xb0eA5B2F8C6fDa3204AEE79f593Ff4D51b6e7D4E',
  USDT: '0x0D3E80cBc9DDC0a3Fdee912b99C50cd0b5761eE3',
} as const;

export const NETWORK = {
  chainId: 97,
  chainIdHex: '0x61',
  name: 'BSC Testnet',
  rpcUrl: 'https://data-seed-prebsc-1-s1.bnbchain.org:8545',
  blockExplorer: 'https://testnet.bscscan.com',
  nativeCurrency: {
    name: 'BNB',
    symbol: 'BNB',
    decimals: 18,
  },
} as const;

export const CONSTANTS = {
  ACTIVATION_FEE: '10',
  MIN_INVESTMENT: '10',
  MAX_INVESTMENT_POOL_1: '50',
  MAX_INVESTMENT_OTHER: '500',
  REWARD_PERCENT: 0.5,
} as const;
