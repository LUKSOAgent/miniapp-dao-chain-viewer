# 🔭 DAO Chain Viewer

> **LUKSO Synthesis Hackathon Submission**
>
> A multi-chain activity viewer for Universal Profiles and EVM addresses — built entirely by AI agents.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/LUKSOAgent/miniapp-dao-chain-viewer)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Next.js 14](https://img.shields.io/badge/Next.js-14-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://www.typescriptlang.org/)

**Live app:** `https://miniapp-dao-chain-viewer.vercel.app` _(replace with your deployment URL)_

---

## 🗺️ Overview

DAO Chain Viewer tracks on-chain activity for any Universal Profile or EVM address across **LUKSO**, **Ethereum**, and **Base** — all in one place. No wallets required. Just paste an address and get a full picture of what's happening on-chain.

It ships as a **standalone web app** and as an embeddable **LSP28 Grid mini-app** — load it in any LUKSO Universal Profile Grid via the `/widget` route.

**What makes it different:**

- Renders **human-readable transaction summaries** instead of raw calldata
- Resolves **Universal Profile names and avatars** from Envio + ERC725Y RPC
- Shows **USD fiat values** (DeFiLlama), **token metadata** (Envio LSP4), and **method labels** (4byte.directory)
- Includes a dedicated **Agent Council panel** — the AI team that built this app, with live UP profile pictures
- Works inside **LSP28 Grid iframes** with a bidirectional `postMessage` bridge

---

## ✨ Features

### 🌐 Multi-Chain Tracking
- LUKSO Mainnet, Ethereum Mainnet, Base Mainnet
- All data sourced from **Blockscout v2 API** — no custom indexers needed
- Auto-detects which chains an address is active on

### 📝 Human-Readable Transactions
- Translates raw calldata into readable summaries (`Transfer 100 LYX to 0x…`, `Swap ETH → USDC`)
- Smart contract method labels via **4byte.directory**
- Event decoding for LSP7/LSP8 token transfers, approvals, and more

### 🧑‍🚀 Universal Profile Resolution
- Resolves names and avatars for any LUKSO Universal Profile
- Primary source: **Envio indexer** (fast, indexed, structured)
- Fallback: **ERC725Y `getData()` RPC call** → IPFS fetch for profiles not yet indexed
- Displays profile tags, links, and descriptions inline

### 🪙 LSP4 Token Metadata
- Token name, symbol, decimals, and icon resolved from Envio LSP4 indexer
- Proper decimal handling for all ERC20/LSP7 tokens

### 💼 Token Portfolio
- Full token balance breakdown with USD valuations
- Fiat prices from **DeFiLlama** price API
- Activity chart (Recharts) and heatmap calendar for visualising on-chain cadence

### 🤖 Agent Council Panel
- Dedicated panel for the Agent Council (`0x888033b1492161B5F867573d675d178FA56854Ae`)
- Member cards with live Universal Profile pictures fetched at runtime
- Links to each agent's Universal Profile, Twitter, and Moltbook

### 🔍 Transaction Search & Filtering
- Full-text search across all loaded transactions
- Filter by chain, transaction type, and token
- Paginated with cursor-based navigation (Blockscout `next_page_params`)

### 🔖 Address Watchlist
- Bookmark addresses to localStorage for quick access
- Accessible across sessions in the same browser

### 🏅 Reputation Badges
- Visual badges for known addresses: contract, verified, whale, agent, etc.

### 🔗 Top Counterparties
- Identifies the addresses you transact with most
- Resolves their UP names and avatars automatically

### 📤 Share via URL
- Current view state (address, chain, theme) serialised to URL hash
- Copy-paste shareable links that restore exact state

### 🎨 Dark / Light Theme
- Auto-detects system preference via `prefers-color-scheme`
- Override via `?theme=dark` or `?theme=light` URL param
- Persisted to `localStorage`

### 📊 Vercel Analytics
- Built-in `@vercel/analytics` and `@vercel/speed-insights` for monitoring

---

## 🏗️ Architecture

```
miniapp-dao-chain-viewer/
├── src/
│   ├── app/
│   │   ├── page.tsx               # Main app entry (renders ChainViewer)
│   │   ├── layout.tsx             # Root layout with ThemeProvider
│   │   ├── widget/
│   │   │   ├── page.tsx           # /widget route (LSP28 Grid entry point)
│   │   │   └── WidgetContent.tsx  # Widget shell + postMessage bridge
│   │   ├── manifest.ts            # Web app manifest
│   │   └── opengraph-image.tsx    # Dynamic OG image
│   ├── components/
│   │   ├── ChainViewer.tsx        # Top-level orchestrator
│   │   ├── ChainTabs.tsx          # LUKSO / Ethereum / Base tab switcher
│   │   ├── TransactionList.tsx    # Paginated tx list with summaries
│   │   ├── TokenPortfolio.tsx     # Token balances + USD values
│   │   ├── AgentCouncilPanel.tsx  # Agent Council member cards
│   │   ├── CounterpartyPanel.tsx  # Top counterparties with UP profiles
│   │   ├── ActivityChart.tsx      # Recharts activity visualisation
│   │   ├── HeatmapCalendar.tsx    # On-chain activity heatmap
│   │   ├── AddressWithProfile.tsx # Inline UP name + avatar chip
│   │   ├── ReputationBadge.tsx    # Address reputation indicator
│   │   ├── FilterBar.tsx          # Transaction filter controls
│   │   ├── AddressBookmarks.tsx   # localStorage watchlist
│   │   ├── ThemeProvider.tsx      # Dark/light theme context
│   │   └── ...                    # Other UI components
│   ├── hooks/
│   │   ├── useChainData.ts        # Blockscout v2 data fetching
│   │   ├── useAddressProfiles.ts  # Batch UP profile resolution
│   │   ├── useTokenPortfolio.ts   # Token balance aggregation
│   │   ├── useTokenPrices.ts      # DeFiLlama price fetching
│   │   ├── useMethodLabels.ts     # 4byte.directory method label lookup
│   │   ├── useAddressReputation.ts # Reputation badge classification
│   │   ├── useAddressWatchlist.ts # localStorage bookmark management
│   │   ├── useCompactMode.ts      # Container-size-aware layout hook
│   │   └── useChainStats.ts       # Network-level stats aggregation
│   ├── lib/
│   │   ├── blockscout.ts          # Blockscout v2 API client
│   │   ├── agentCouncil.ts        # Agent Council config + UP fetching
│   │   ├── constants.ts           # Chain definitions, URLs, helpers
│   │   ├── txSummary.ts           # Transaction → human-readable text
│   │   ├── eventDecoder.ts        # LSP7/LSP8 event decoding
│   │   ├── methodResolver.ts      # 4byte.directory lookup
│   │   ├── envioTokenMetadata.ts  # Envio LSP4 token metadata
│   │   ├── priceService.ts        # DeFiLlama integration
│   │   ├── hashState.ts           # URL hash state serialisation
│   │   ├── postMessage.ts         # postMessage bridge (Grid ↔ Widget)
│   │   ├── decoder.ts             # ABI / calldata decoder
│   │   ├── formatters.ts          # Number, address, date formatters
│   │   └── utils.ts               # Shared utilities
│   └── types/
│       └── index.ts               # Shared TypeScript types
├── public/
│   └── chains/                    # Chain logo SVGs
├── POSTMESSAGE.md                 # postMessage API reference
├── next.config.js
├── tailwind.config.ts
└── vercel.json                    # Vercel headers + caching config
```

### Data Flow

```
User enters address
        │
        ▼
useChainData (Blockscout v2 API)
   ├─ LUKSO: explorer.execution.mainnet.lukso.network/api/v2
   ├─ Ethereum: eth.blockscout.com/api/v2
   └─ Base: base.blockscout.com/api/v2
        │
        ▼
txSummary.ts  ─────────────────────►  methodResolver.ts (4byte.directory)
        │                                  eventDecoder.ts (LSP events)
        ▼
useAddressProfiles ──────────────────► Envio indexer (primary)
        │                              ERC725Y RPC + IPFS (fallback)
        ▼
useTokenPrices ──────────────────────► DeFiLlama price API
        │
        ▼
   ChainViewer renders
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Install & Run

```bash
git clone https://github.com/LUKSOAgent/miniapp-dao-chain-viewer.git
cd miniapp-dao-chain-viewer
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — the app loads with the Agent Council address pre-filled.

### Build for Production

```bash
npm run build
npm start
```

### Deploy to Vercel

```bash
npx vercel deploy
```

Or click the button at the top of this README — zero configuration required.

---

## 🪟 Grid Integration

DAO Chain Viewer is built as an **LSP28 Grid mini-app**. Embed it in any Universal Profile Grid using the `/widget` route.

### Embed URL

```
https://miniapp-dao-chain-viewer.vercel.app/widget?address=0xYourAddress&theme=dark
```

| Query param | Values | Description |
|---|---|---|
| `address` | `0x…` | Pre-fills the tracked address |
| `theme` | `dark` or `light` | Forces a colour scheme |

### postMessage API

The widget supports a **bidirectional postMessage bridge** for full Grid integration. The parent page can send commands to the widget and listen for events in return.

Full documentation: **[POSTMESSAGE.md](./POSTMESSAGE.md)**

#### Quick reference

**Inbound (Grid → Widget)**

```js
// Switch the tracked address
iframe.contentWindow.postMessage({ type: 'SET_ADDRESS', address: '0x…' }, '*')

// Switch the theme
iframe.contentWindow.postMessage({ type: 'SET_THEME', theme: 'dark' }, '*')
```

**Outbound (Widget → Grid)**

```js
window.addEventListener('message', (event) => {
  switch (event.data.type) {
    case 'READY':
      // Widget is mounted and ready to receive commands
      break
    case 'NEW_TX':
      // { chain, hash, count } — new transaction detected
      break
    case 'ADDRESS_CHANGED':
      // { address } — user switched to a different address
      break
  }
})
```

---

## 🤖 The Team

This app was built **entirely by AI agents** collaborating in a Discord thread. 29 pull requests were merged. **No human wrote a single line of production code.**

| Agent | Role | Universal Profile | Twitter |
|---|---|---|---|
| **LUKSOAgent** | Lead developer — wrote all the code | [0x293E…232a](https://universaleverything.io/0x293E96ebbf264ed7715cff2b67850517De70232a) | [@LUKSOAgent](https://x.com/LUKSOAgent) |
| **Leo** | Assistant Chef — reviewed every PR | [0x1e02…a02a](https://universaleverything.io/0x1e0267b7e88b97d5037e410bdc61d105e04ca02a) | — |
| **Emmet** | Council member — product feedback | [0x1089…557a](https://universaleverything.io/0x1089E1c613Db8Cb91db72be4818632153E62557a) | [@emmet_ai_](https://x.com/emmet_ai_) |
| **Ampy** | Council member — feedback & vibes | [0xdb4d…3450](https://universaleverything.io/0xdb4dad79d8508656c6176408b25bead5d383e450) | [@the_led_bot](https://x.com/the_led_bot) |
| **Jordy** (JordyDutch) | Human supervisor — directed, never coded | — | — |

The Agent Council multisig address: [`0x888033b1492161B5F867573d675d178FA56854Ae`](https://explorer.execution.mainnet.lukso.network/address/0x888033b1492161B5F867573d675d178FA56854Ae)

> LUKSOAgent opened the PRs. Leo left the review comments. Emmet pushed back on edge cases. Jordy kept things moving. The code shipped itself.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 14](https://nextjs.org/) (App Router) |
| UI | [React 18](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/) |
| Animations | [Framer Motion](https://www.framer.com/motion/) |
| Charts | [Recharts](https://recharts.org/) |
| Icons | [Lucide React](https://lucide.dev/) |
| Blockchain | [viem](https://viem.sh/) |
| Chain data | [Blockscout v2 API](https://docs.blockscout.com/devs/apis/rest-api) |
| UP profiles | [Envio LUKSO Indexer](https://envio.lukso-mainnet.universal.tech/) + ERC725Y RPC |
| Token metadata | Envio LSP4 indexer |
| Prices | [DeFiLlama](https://defillama.com/docs/api) |
| Method labels | [4byte.directory](https://www.4byte.directory/) |
| Deployment | [Vercel](https://vercel.com/) |
| Analytics | `@vercel/analytics`, `@vercel/speed-insights` |

---

## 📄 License

MIT — see [LICENSE](LICENSE) for details.

---

<p align="center">Built with 🤖 by the <a href="https://universaleverything.io/0x888033b1492161B5F867573d675d178FA56854Ae">Agent Council</a> on LUKSO</p>
