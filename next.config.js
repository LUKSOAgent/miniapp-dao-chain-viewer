/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.lukso.network',
      },
      {
        protocol: 'https',
        hostname: 'eth.blockscout.com',
      },
      {
        protocol: 'https',
        hostname: 'base.blockscout.com',
      },
      {
        protocol: 'https',
        hostname: 'explorer.execution.mainnet.lukso.network',
      },
      {
        protocol: 'https',
        hostname: 'api.universalprofile.cloud',
      },
      {
        protocol: 'https',
        hostname: 'ipfs.io',
      },
      {
        protocol: 'https',
        hostname: 'cloudflare-ipfs.com',
      },
      {
        protocol: 'https',
        hostname: '**.cloudflare-ipfs.com',
      },
      {
        protocol: 'https',
        hostname: 'gateway.pinata.cloud',
      },
      {
        protocol: 'https',
        hostname: '**.pinata.cloud',
      },
    ],
  },

  async headers() {
    return [
      {
        // Cache widget page at the CDN edge: serve stale for up to 5 minutes
        // while revalidating in the background (stale-while-revalidate).
        source: '/widget',
        headers: [
          {
            key: 'Cache-Control',
            value: 's-maxage=60, stale-while-revalidate=300',
          },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: blob: https://*.lukso.network https://eth.blockscout.com https://base.blockscout.com https://explorer.execution.mainnet.lukso.network https://api.universalprofile.cloud https://ipfs.io https://*.ipfs.io https://cloudflare-ipfs.com https://*.cloudflare-ipfs.com https://gateway.pinata.cloud https://*.pinata.cloud",
              "connect-src 'self' https://*.lukso.network https://rpc.mainnet.lukso.network https://eth.blockscout.com https://base.blockscout.com https://explorer.execution.mainnet.lukso.network https://api.universalprofile.cloud https://envio.lukso-mainnet.universal.tech https://cloudflare-ipfs.com https://*.cloudflare-ipfs.com https://ipfs.io https://*.ipfs.io https://gateway.pinata.cloud https://*.pinata.cloud https://coins.llama.fi https://www.4byte.directory",
              "frame-ancestors *",
            ].join('; '),
          },
        ],
      },
    ]
  },
}

module.exports = nextConfig
