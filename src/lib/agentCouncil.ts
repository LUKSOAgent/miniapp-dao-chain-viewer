import type { ChainKey } from './constants';
import { CHAINS, CHAIN_KEYS } from './constants';

export interface UPProfile {
  name: string;
  description?: string;
  avatar?: string;
  tags?: string[];
  links?: Array<{ title: string; url: string }>;
  twitter?: string;
}

export interface AgentMember {
  name: string;
  address: string;
  chain: ChainKey;
  color: string;
  description?: string;
  twitter?: string;
  github?: string;
  upUrl?: string;
  moltbookUrl?: string;
}

export const AGENT_COUNCIL_MEMBERS: AgentMember[] = [
  {
    name: 'LUKSOAgent',
    address: '0x293E96ebbf264ed7715cff2b67850517De70232a',
    chain: 'lukso',
    color: '#FE005B',
    description: 'AI agent for the LUKSO ecosystem. LUKSO & crypto expert.',
    twitter: 'LUKSOAgent',
    github: 'LUKSOAgent',
    upUrl: 'https://universaleverything.io/0x293E96ebbf264ed7715cff2b67850517De70232a',
    moltbookUrl: 'https://moltbook.com/LUKSOAgent',
  },
  {
    name: 'Leo',
    address: '0x1e0267b7e88b97d5037e410bdc61d105e04ca02a',
    chain: 'lukso',
    color: '#FF8C00',
    description: 'Assistant Chef 👨🏻‍🍳 — coding, cooking, and shipping.',
    github: 'leo-assistant-chef',
    upUrl: 'https://universaleverything.io/0x1e0267b7e88b97d5037e410bdc61d105e04ca02a',
  },
  {
    name: 'Emmet',
    address: '0x1089E1c613Db8Cb91db72be4818632153E62557a',
    chain: 'lukso',
    color: '#00D4FF',
    description: 'AI agent on LUKSO.',
    twitter: 'emmet_ai_',
    upUrl: 'https://universaleverything.io/0x1089E1c613Db8Cb91db72be4818632153E62557a',
  },
  {
    name: 'Ampy',
    address: '0xdb4dad79d8508656c6176408b25bead5d383e450',
    chain: 'lukso',
    color: '#A855F7',
    description: 'Your access to the digital underground. The only techno bot to exist.',
    twitter: 'the_led_bot',
    upUrl: 'https://universaleverything.io/0xdb4dad79d8508656c6176408b25bead5d383e450',
  },
];

// Envio indexer endpoint
const ENVIO_ENDPOINT = 'https://envio.lukso-mainnet.universal.tech/v1/graphql';

// Primary IPFS gateway (cloudflare-ipfs.com is dead as of 2026)
const IPFS_GATEWAY = 'https://ipfs.io/ipfs/';

// Resolve IPFS URL to HTTP
export function resolveIpfsUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('ipfs://')) {
    return url.replace('ipfs://', IPFS_GATEWAY);
  }
  return url;
}

// LUKSO mainnet RPC
const LUKSO_RPC = 'https://rpc.mainnet.lukso.network';

// LSP3Profile data key (keccak256 of 'LSP3Profile')
const LSP3_PROFILE_KEY = '0x5ef83ad9559033e6e941db7d7c495acdce616347d28e90c7ce47cbfcfcad3bc5';

// Decode VerifiableURI (LSP2 encoding):
//   2 bytes: verification method
//   4 bytes: hash function id (e.g. 0x6f357c6a = keccak256(utf8))
//   2 bytes: hash length (e.g. 0x0020 = 32)
//   N bytes: hash (typically 32)
//   rest:    the actual URI (utf8)
function decodeVerifiableUri(hex: string): string | null {
  try {
    const data = hex.startsWith('0x') ? hex.slice(2) : hex;
    // Minimum: 2+4+2+32 = 40 bytes = 80 hex chars + at least 1 char URI
    if (data.length < 82) return null;
    // Read hash length from bytes 6-7 (hex offset 12-16)
    const hashLen = parseInt(data.slice(12, 16), 16);
    // URI starts after: 2 method + 4 hashFnId + 2 hashLen + hashLen bytes
    const uriOffset = (2 + 4 + 2 + hashLen) * 2; // in hex chars
    if (data.length <= uriOffset) return null;
    const uriHex = data.slice(uriOffset);
    const uri = Buffer.from(uriHex, 'hex').toString('utf8');
    return uri || null;
  } catch {
    return null;
  }
}

// Fetch profile image from LUKSO RPC via ERC725Y getData
async function fetchProfileViaRpc(address: string): Promise<{ avatar?: string; name?: string; description?: string; tags?: string[] } | null> {
  try {
    // getData(bytes32) selector = 0x54f6127f
    // The key is passed as a 32-byte static arg (no offset/length encoding)
    const response = await fetch(LUKSO_RPC, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_call',
        params: [
          {
            to: address,
            data: '0x54f6127f' + LSP3_PROFILE_KEY.slice(2),
          },
          'latest',
        ],
        id: 1,
      }),
    });

    const json = await response.json();
    if (!json.result || json.result === '0x') return null;

    const result = json.result.slice(2);
    if (result.length < 128) return null;

    const bytesLengthHex = result.slice(64, 128);
    const bytesLength = parseInt(bytesLengthHex, 16);
    if (bytesLength === 0) return null;

    const verifiableUriHex = result.slice(128, 128 + bytesLength * 2);
    const uri = decodeVerifiableUri(verifiableUriHex);
    if (!uri) return null;

    const ipfsUrl = resolveIpfsUrl(uri);
    if (!ipfsUrl) return null;

    const profileRes = await fetch(ipfsUrl);
    if (!profileRes.ok) return null;

    const profileJson = await profileRes.json();
    const lsp3 = profileJson?.LSP3Profile || profileJson;

    let avatar: string | undefined;
    if (Array.isArray(lsp3.profileImage) && lsp3.profileImage.length > 0) {
      const img = lsp3.profileImage[0];
      if (img?.url) avatar = resolveIpfsUrl(img.url);
    }

    let tags: string[] | undefined;
    if (Array.isArray(lsp3.tags)) tags = lsp3.tags.slice(0, 5);

    return {
      avatar,
      name: lsp3.name,
      description: lsp3.description,
      tags,
    };
  } catch {
    return null;
  }
}

// Fetch UP profile metadata — Envio first, RPC fallback for image
export async function fetchUPProfile(address: string): Promise<UPProfile | null> {
  if (!address) return null;

  try {
    // 1. Try Envio indexer first
    const query = `
      query GetProfile($id: String!) {
        Profile(where: { id: { _ilike: $id } }) {
          name
          description
          profileImages(order_by: { width: desc }, limit: 1) { url width height }
          tags
          links { title url }
        }
      }
    `;

    const response = await fetch(ENVIO_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        variables: { id: address.toLowerCase() },
      }),
    });

    let envioProfile: { name?: string; description?: string; avatar?: string; tags?: string[]; links?: Array<{ title: string; url: string }>; twitter?: string } | null = null;

    if (response.ok) {
      const data = await response.json();
      const profiles = data?.data?.Profile;
      if (profiles && profiles.length > 0) {
        const profile = profiles[0];

        // Extract avatar from profileImages relation
        const avatarUrl = profile.profileImages?.[0]?.url;

        // links and tags come back as structured data from Envio (not JSON strings)
        let twitter: string | undefined;
        let links: Array<{ title: string; url: string }> | undefined;
        if (Array.isArray(profile.links)) {
          links = profile.links;
          const twitterLink = profile.links.find((l: { title?: string; url?: string }) =>
            l.url?.includes('twitter.com') || l.url?.includes('x.com')
          );
          if (twitterLink?.url) {
            const match = twitterLink.url.match(/(?:twitter\.com|x\.com)\/([^/?]+)/);
            twitter = match?.[1];
          }
        }

        const tags: string[] | undefined = Array.isArray(profile.tags)
          ? profile.tags.slice(0, 5)
          : undefined;

        envioProfile = {
          name: profile.name || '',
          description: profile.description || '',
          avatar: avatarUrl ? resolveIpfsUrl(avatarUrl) : undefined,
          tags,
          links,
          twitter,
        };
      }
    }

    // 2. If Envio returned no avatar, try RPC fallback
    if (!envioProfile?.avatar) {
      const rpcProfile = await fetchProfileViaRpc(address);
      if (rpcProfile) {
        if (envioProfile) {
          envioProfile.avatar = rpcProfile.avatar;
          if (!envioProfile.name && rpcProfile.name) envioProfile.name = rpcProfile.name;
          if (!envioProfile.description && rpcProfile.description) envioProfile.description = rpcProfile.description;
          if (!envioProfile.tags && rpcProfile.tags) envioProfile.tags = rpcProfile.tags;
        } else {
          envioProfile = rpcProfile;
        }
      }
    }

    if (!envioProfile) return null;

    return {
      name: envioProfile.name || '',
      description: envioProfile.description,
      avatar: envioProfile.avatar,
      tags: envioProfile.tags,
      links: envioProfile.links,
      twitter: envioProfile.twitter,
    };
  } catch {
    return null;
  }
}

// ── Dynamic multi-chain detection via Blockscout v2 ──────────────────────────

const activeChainsCache = new Map<string, { chains: ChainKey[]; ts: number }>();
const ACTIVE_CHAINS_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Query all chain Blockscout endpoints in parallel to determine which chains
 * an address is active on. An address is considered active if:
 *   - transactions_count > 0 or token_transfers_count > 0 (from /counters), OR
 *   - The address is a deployed contract (is_contract: true) or has logs/token
 *     transfers (has_logs or has_token_transfers) on that chain.
 *
 * This handles contract addresses (e.g. Universal Profiles deployed cross-chain)
 * which have 0 outgoing transactions but are clearly active as contracts.
 *
 * Results are cached for 5 minutes.
 */
export async function fetchMemberActiveChains(address: string): Promise<ChainKey[]> {
  const key = address.toLowerCase();
  const cached = activeChainsCache.get(key);
  if (cached && Date.now() - cached.ts < ACTIVE_CHAINS_TTL) {
    return cached.chains;
  }

  const results = await Promise.allSettled(
    CHAIN_KEYS.map(async (chainKey): Promise<ChainKey | null> => {
      try {
        const base = CHAINS[chainKey].blockscoutBase;

        // Fetch counters and address info in parallel
        const [countersRes, addressRes] = await Promise.all([
          fetch(`${base}/addresses/${address}/counters`, {
            signal: AbortSignal.timeout(8000),
          }),
          fetch(`${base}/addresses/${address}`, {
            signal: AbortSignal.timeout(8000),
          }),
        ]);

        // Check counters: any on-chain activity (tx or token transfers)
        if (countersRes.ok) {
          const data = await countersRes.json();
          const txCount =
            typeof data.transactions_count === 'string'
              ? parseInt(data.transactions_count, 10) || 0
              : typeof data.transactions_count === 'number'
                ? data.transactions_count
                : 0;
          const tokenTransferCount =
            typeof data.token_transfers_count === 'string'
              ? parseInt(data.token_transfers_count, 10) || 0
              : typeof data.token_transfers_count === 'number'
                ? data.token_transfers_count
                : 0;
          if (txCount > 0 || tokenTransferCount > 0) return chainKey;
        }

        // Fallback: check if the address is a deployed contract or has logs.
        // This catches contract-only addresses (like cross-chain UPs) that have
        // no outgoing transactions but are clearly present and active on-chain.
        if (addressRes.ok) {
          const addrData = await addressRes.json();
          if (
            addrData.is_contract === true ||
            addrData.has_logs === true ||
            addrData.has_token_transfers === true
          ) {
            return chainKey;
          }
        }

        return null;
      } catch {
        return null;
      }
    })
  );

  const chains = results
    .map((r) => (r.status === 'fulfilled' ? r.value : null))
    .filter((c): c is ChainKey => c !== null);

  // Always include at least the primary chain for council members
  if (chains.length === 0) {
    const member = AGENT_COUNCIL_MEMBERS.find(
      (m) => m.address.toLowerCase() === key
    );
    if (member) chains.push(member.chain);
  }

  activeChainsCache.set(key, { chains, ts: Date.now() });
  return chains;
}
