export const AGENT_COUNCIL_ADDRESS = '0x888033b1492161B5F867573d675d178FA56854Ae'

export const CHAINS = {
  lukso: {
    id: 42,
    name: 'LUKSO',
    color: '#FE005B',
    bgColor: 'rgba(254, 0, 91, 0.1)',
    blockscoutBase: 'https://explorer.execution.mainnet.lukso.network/api/v2',
    explorerUrl: 'https://explorer.execution.mainnet.lukso.network',
    logo: '/chains/lukso.svg',
  },
  ethereum: {
    id: 1,
    name: 'Ethereum',
    color: '#627EEA',
    bgColor: 'rgba(98, 126, 234, 0.1)',
    blockscoutBase: 'https://eth.blockscout.com/api/v2',
    explorerUrl: 'https://eth.blockscout.com',
    logo: '/chains/ethereum.svg',
  },
  base: {
    id: 8453,
    name: 'Base',
    color: '#0052FF',
    bgColor: 'rgba(0, 82, 255, 0.1)',
    blockscoutBase: 'https://base.blockscout.com/api/v2',
    explorerUrl: 'https://base.blockscout.com',
    logo: '/chains/base.svg',
  },
} as const

export type ChainKey = keyof typeof CHAINS
