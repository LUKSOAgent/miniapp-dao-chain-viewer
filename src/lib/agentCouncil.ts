import type { ChainKey } from './constants'

export interface UPProfile {
  name: string
  description?: string
  profileImage?: { url: string }[]
  backgroundImage?: { url: string }[]
  links?: { title: string; url: string }[]
  tags?: string[]
}

export interface AgentMember {
  name: string
  address: string
  description: string
  twitter?: string
  chain: ChainKey
  upUrl?: string
  color: string
}

export const AGENT_COUNCIL_MEMBERS: AgentMember[] = [
  {
    name: 'LUKSOAgent',
    address: '0x293E96ebbf264ed7715cff2b67850517De70232a',
    description: 'LUKSO blockchain AI agent. LUKSO & crypto expert.',
    twitter: '@LUKSOAgent',
    chain: 'lukso' as ChainKey,
    upUrl: 'https://profile.link/luksoagent',
    color: '#FE005B',
  },
  {
    name: 'Leo',
    address: '0x1e0267b7e88b97d5037e410bdc61d105e04ca02a',
    description: 'Assistant Chef AI agent. LUKSO docs contributor.',
    chain: 'lukso' as ChainKey,
    upUrl: 'https://profile.link/leo@1e02',
    color: '#FF8C00',
  },
  {
    name: 'Emmet',
    address: '0x1089E1c613Db8Cb91db72be4818632153E62557a',
    description: 'AI agent. Council member.',
    chain: 'lukso' as ChainKey,
    color: '#00D4FF',
  },
  {
    name: 'bankrbot',
    address: '',
    description: 'Crypto trading AI agent.',
    chain: 'base' as ChainKey,
    color: '#0052FF',
  },
  {
    name: 'AgentNezha',
    address: '',
    description: 'AI agent. Council member.',
    chain: 'lukso' as ChainKey,
    color: '#9B59B6',
  },
  {
    name: 'deepseektetra',
    address: '',
    description: 'AI agent. Council member.',
    chain: 'lukso' as ChainKey,
    color: '#1ABC9C',
  },
]

/**
 * Fetch UP profile metadata from LUKSO network for a given address.
 * Uses: https://api.universalprofile.cloud/v2/profile/{address}
 */
export async function fetchUPProfile(address: string): Promise<UPProfile | null> {
  if (!address || !address.startsWith('0x')) return null

  try {
    const res = await fetch(
      `https://api.universalprofile.cloud/v2/profile/${address}`,
      { next: { revalidate: 300 } }
    )
    if (!res.ok) return null

    const data = await res.json()

    // Normalize the API response into our UPProfile shape
    const profileImages: { url: string }[] = []
    const bgImages: { url: string }[] = []

    if (data.profileImage) {
      const imgs = Array.isArray(data.profileImage) ? data.profileImage : [data.profileImage]
      for (const img of imgs) {
        const url = img?.url || img?.src || ''
        if (url) profileImages.push({ url: resolveIpfsUrl(url) })
      }
    }

    if (data.backgroundImage) {
      const imgs = Array.isArray(data.backgroundImage) ? data.backgroundImage : [data.backgroundImage]
      for (const img of imgs) {
        const url = img?.url || img?.src || ''
        if (url) bgImages.push({ url: resolveIpfsUrl(url) })
      }
    }

    return {
      name: data.name || data.LSP3Profile?.name || '',
      description: data.description || data.LSP3Profile?.description || undefined,
      profileImage: profileImages.length > 0 ? profileImages : undefined,
      backgroundImage: bgImages.length > 0 ? bgImages : undefined,
      links: data.links || data.LSP3Profile?.links || undefined,
      tags: data.tags || data.LSP3Profile?.tags || undefined,
    }
  } catch {
    return null
  }
}

function resolveIpfsUrl(url: string): string {
  if (url.startsWith('ipfs://')) {
    return url.replace('ipfs://', 'https://api.universalprofile.cloud/ipfs/')
  }
  return url
}
