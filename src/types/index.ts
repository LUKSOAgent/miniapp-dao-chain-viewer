import type { ChainKey } from '../lib/constants'

export type { ChainKey }

export interface Transaction {
  hash: string
  blockNumber: number | null
  timestamp: string | null
  from: string
  to: string | null
  value: string
  method: string | null
  status: string | null
  gasUsed: string | null
  eventType: EventType
  raw_input?: string
  decodedData?: DecodedData | null
  tokenTransfer?: TokenTransferInfo | null
  unwrappedExecution?: UnwrappedExecution | null
  /** Which chain this transaction originated from (used in unified "All Chains" view) */
  chainKey?: ChainKey
}

export type EventType =
  | 'erc725x-executed'
  | 'erc725y-data-changed'
  | 'lsp7-transfer'
  | 'lsp8-transfer'
  | 'contract-creation'
  | 'unknown'

export interface DecodedData {
  methodCall: string
  methodId: string
  parameters: Array<{ name: string; type: string; value: string }>
}

export interface TokenTransferInfo {
  tokenName: string | null
  tokenSymbol: string | null
  tokenType: string
  amount: string | null
  decimals: string | null
  iconUrl: string | null
}

export interface ExecutionWrapperMetadata {
  name: string
  selector: string
  args: Record<string, unknown>
  depth: number
}

export interface UnwrappedExecution {
  source: 'calldata' | 'event'
  target: string | null
  value: string | null
  selector: string | null
  selectorName: string | null
  callData: string
  operationType: number | null
  operationName: string | null
  wrapper: ExecutionWrapperMetadata | null
  wrappers: ExecutionWrapperMetadata[]
  batchIndex: number | null
  batchCount: number | null
}

export interface ChainStats {
  chainKey: ChainKey
  totalTransactions: number
  last24hTransactions: number
  lastActivityTimestamp: string | null
  isLoading: boolean
  error: string | null
}

export interface DailyActivity {
  date: string
  lukso: number
  ethereum: number
  base: number
}
