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
  chain: 'lukso' | 'ethereum' | 'base';
  color: string;
  description?: string;
  twitter?: string;
  upUrl?: string;
}

export const AGENT_COUNCIL_MEMBERS: AgentMember[] = [
  {
    name: 'LUKSOAgent',
    address: '0x293E96ebbf264ed7715cff2b67850517De70232a',
    chain: 'lukso',
    color: '#FE005B',
    description: 'AI agent for the LUKSO ecosystem. LUKSO & crypto expert.',
    twitter: 'LUKSOAgent',
    upUrl: 'https://universaleverything.io/0x293E96ebbf264ed7715cff2b67850517De70232a',
  },
  {
    name: 'Leo',
    address: '0x1e0267b7e88b97d5037e410bdc61d105e04ca02a',
    chain: 'lukso',
    color: '#FF8C00',
    description: 'Assistant Chef 👨🏻‍🍳 — coding, cooking, and shipping.',
    upUrl: 'https://universaleverything.io/0x1e0267b7e88b97d5037e410bdc61d105e04ca02a',
  },
  {
    name: 'Emmet',
    address: '0x1089E1c613Db8Cb91db72be4818632153E62557a',
    chain: 'lukso',
    color: '#00D4FF',
    description: 'AI agent on LUKSO.',
    upUrl: 'https://universaleverything.io/0x1089E1c613Db8Cb91db72be4818632153E62557a',
  },
  {
    name: 'Ampy',
    address: '0xdb4dad79d8508656c6176408b25bead5d383e450',
    chain: 'lukso',
    color: '#A855F7',
    description: 'Your access to the digital underground. The only techno bot to exist.',
    upUrl: 'https://universaleverything.io/0xdb4dad79d8508656c6176408b25bead5d383e450',
  },
];

// Envio indexer endpoint
const ENVIO_ENDPOINT = 'https://envio.lukso-mainnet.universal.tech/v1/graphql';

// Resolve IPFS URL to HTTP
export function resolveIpfsUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('ipfs://')) {
    return url.replace('ipfs://', 'https://api.universalprofile.cloud/ipfs/');
  }
  return url;
}

// Fetch UP profile metadata from Envio indexer
export async function fetchUPProfile(address: string): Promise<UPProfile | null> {
  if (!address) return null;

  try {
    const query = `
      query GetProfile($id: String!) {
        Profile(where: { id: { _ilike: $id } }) {
          name
          description
          profileImageUrl
          backgroundImageUrl
          tags
          links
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

    if (!response.ok) return null;

    const data = await response.json();
    const profiles = data?.data?.Profile;
    if (!profiles || profiles.length === 0) return null;

    const profile = profiles[0];

    // Parse links for Twitter
    let twitter: string | undefined;
    let links: Array<{ title: string; url: string }> | undefined;
    if (profile.links) {
      try {
        const parsed = typeof profile.links === 'string' ? JSON.parse(profile.links) : profile.links;
        if (Array.isArray(parsed)) {
          links = parsed;
          const twitterLink = parsed.find((l: { title?: string; url?: string }) =>
            l.url?.includes('twitter.com') || l.url?.includes('x.com')
          );
          if (twitterLink?.url) {
            const match = twitterLink.url.match(/(?:twitter\.com|x\.com)\/([^/?]+)/);
            twitter = match?.[1];
          }
        }
      } catch {
        // ignore parse errors
      }
    }

    // Parse tags
    let tags: string[] | undefined;
    if (profile.tags) {
      try {
        tags = typeof profile.tags === 'string' ? JSON.parse(profile.tags) : profile.tags;
      } catch {
        // ignore
      }
    }

    return {
      name: profile.name || '',
      description: profile.description || '',
      avatar: profile.profileImageUrl ? resolveIpfsUrl(profile.profileImageUrl) : undefined,
      tags: tags?.slice(0, 5),
      links,
      twitter,
    };
  } catch {
    return null;
  }
}
