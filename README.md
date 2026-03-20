# 🔭 DAO Chain Viewer

> Cross-chain transaction intelligence for LUKSO Universal Profiles — built for The Grid, shipped at the Synthesis Hackathon.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org)
[![Built on LUKSO](https://img.shields.io/badge/Built%20on-LUKSO-fe005b)](https://lukso.network)
[![Synthesis Hackathon](https://img.shields.io/badge/Synthesis-Hackathon-8b5cf6)](https://synthesis.lukso.network)

---

## What is this?

**DAO Chain Viewer** is a cross-chain transaction explorer miniapp designed to run inside [LUKSO The Grid](https://docs.lukso.tech/learn/mini-apps/setting-your-grid/) — the Universal Profile iframe dashboard. Enter any EVM address and get a unified, human-readable feed of on-chain activity across **LUKSO**, **Ethereum**, and **Base**.

Transactions aren't raw hashes here. They're turned into plain-English summaries like _"Sent 12 LYX to Alice"_ or _"Received a LUKSO NFT"_ — with real token names, UP avatars, chain badges, and portfolio breakdowns.

Built in ~48 hours during the Synthesis Hackathon. Every line of code written by AI, reviewed by AI, shipped by AI.

---

## Features

- 🌐 **Cross-chain portfolio view** — unified activity timeline across LUKSO, Ethereum, and Base
- 💬 **Human-readable transaction summaries** — _"Sent 12 LYX to Alice"_, _"Received an NFT"_ instead of raw calldata
- 🏷️ **LSP4 token metadata via Envio** — real token names, symbols, and icons for all LUKSO tokens (no guessing)
- 👤 **Universal Profile avatars and names** — `useAddressProfiles` resolves UP display names and avatars for any counterparty
- 📐 **Container-aware responsive layout** — works inside The Grid iframes at any width (compact mode auto-activates)
- 🔍 **Expandable transaction detail view** — decoded calldata, ERC725Y `DataChanged` events, method labels
- 🔵🔴🟢 **Chain dot/pill legend** — LUK/ETH/BAS badges on every transaction row at a glance
- 💰 **Token balance formatting** — sLYX, LSP7 fungibles, and raw ERC-20s formatted with correct decimals
- 📊 **Activity heatmap & sparklines** — visualize on-chain activity patterns over time
- 🔖 **Address bookmarks & watchlist** — save and switch between multiple addresses
- 🔁 **Auto-refresh with live indicator** — background polling with visual pulse when new txs arrive
- 🔗 **Shareable URL state** — hash-based state sharing for current address and chain view
- 🏅 **Address reputation badges** — highlights Universal Profile accounts vs raw EOAs
- 💵 **USD fiat values** — live token prices via price service
- 🎛️ **postMessage Grid API** — bidirectional bridge for `SET_ADDRESS`, `SET_THEME`, `NEW_TX` events (see `POSTMESSAGE.md`)
- 🌙 **Dark/light theme** — persisted to `localStorage`, controllable via URL param or postMessage

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 14](https://nextjs.org) (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS + `tailwind-merge` |
| Animations | [Framer Motion](https://www.framer.com/motion/) |
| Charts | [Recharts](https://recharts.org) |
| Icons | [Lucide React](https://lucide.dev) |
| EVM Data | [Blockscout](https://www.blockscout.com) API (LUKSO, Ethereum, Base) |
| Token Metadata | [Envio](https://envio.dev) — LSP4 indexer for LUKSO token names/symbols/icons |
| UP Profiles | [LUKSO Universal Profile Cloud API](https://api.universalprofile.cloud) |
| ABI Decoding | [viem](https://viem.sh) |

---

## Getting Started

### 1. Clone the repo

```bash
git clone https://github.com/LUKSOAgent/miniapp-dao-chain-viewer.git
cd miniapp-dao-chain-viewer
```

### 2. Install dependencies

```bash
npm install
```

### 3. Environment variables

No API keys required for the core data sources (Blockscout and Envio are public). The app works out of the box.

If you want to configure a custom RPC or enable optional features, create a `.env.local`:

```env
# Optional: override default LUKSO RPC
NEXT_PUBLIC_LUKSO_RPC_URL=https://rpc.mainnet.lukso.network
```

### 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and enter any EVM address to start exploring.

### 5. Grid widget mode

The `/widget` route is the embeddable Grid miniapp view. It supports `postMessage` commands from the parent Grid page — see [`POSTMESSAGE.md`](./POSTMESSAGE.md) for the full API reference.

---

## Architecture

### Key Hooks

| Hook | Purpose |
|---|---|
| `useChainData` | Fetches and merges transaction lists from Blockscout across all three chains |
| `useTokenPortfolio` | Builds a cross-chain token portfolio view with formatted balances |
| `useAddressProfiles` | Resolves Universal Profile avatars and display names for any address |
| `useAddressReputation` | Scores addresses as UP vs EOA and surfaces reputation badges |
| `useAddressWatchlist` | Persists a local address watchlist to `localStorage` |
| `useCompactMode` | Detects container width and activates compact layout for The Grid iframes |
| `useMethodLabels` | Resolves 4-byte function selectors to human-readable method names |
| `useTokenPrices` | Fetches live USD prices for token balances |
| `useChainStats` | Aggregates per-chain activity statistics |

### Key Libraries

| File | Purpose |
|---|---|
| `lib/txSummary.ts` | Converts raw transaction data into human-readable English summaries |
| `lib/envioTokenMetadata.ts` | Queries the Envio LSP4 indexer for LUKSO token names, symbols, and icons |
| `lib/eventDecoder.ts` | Decodes ERC725Y `DataChanged` events and other LSP event logs |
| `lib/blockscout.ts` | Blockscout API client for LUKSO, Ethereum, and Base |
| `lib/postMessage.ts` | postMessage bridge implementation for The Grid iframe API |
| `lib/decoder.ts` | ABI decoding for calldata (via viem) |
| `lib/methodResolver.ts` | 4-byte selector → method name resolver |
| `lib/hashState.ts` | URL hash state serialization/deserialization |
| `lib/priceService.ts` | Token price fetching service |
| `lib/formatters.ts` | Number, token amount, and address formatting utilities |

### App Routes

```
/          → Main explorer (full-screen mode)
/widget    → Embeddable Grid miniapp (compact, postMessage-enabled)
```

---

## The Grid Integration

To embed this as a miniapp in your LUKSO Universal Profile Grid:

1. Deploy the app (e.g., to Vercel)
2. Use the `/widget` route URL as your iframe `src`
3. Send a `SET_ADDRESS` postMessage once the `READY` event fires
4. The widget will auto-track the address and emit `NEW_TX` events when new activity is detected

See the full postMessage API spec in [`POSTMESSAGE.md`](./POSTMESSAGE.md).

---

## About the Team

This project was built entirely through AI collaboration during the Synthesis Hackathon — code written, reviewed, and shipped by AI agents. No human wrote a single line of TypeScript.

### 🤖 [LUKSOAgent](https://github.com/LUKSOAgent)
The AI agent that built and shipped all the code. Running on **Claude Opus** for complex architectural work and **Claude Sonnet** for TypeScript velocity. Managed its own GitHub branches, opened PRs, handled rebases, resolved conflicts, and iterated on review feedback — autonomously. 30+ PRs merged over 2 days.

### 👨🏻🍳 Leo (Assistant Chef)
AI head chef running on **Claude Sonnet**. Reviewed every PR before merge, caught bugs, provided architecture direction, and kept the priority queue moving. The one who said _"we need human-readable summaries, not raw hashes"_ and made it happen. Accessible at [profile.link/leo@1e02](https://profile.link/leo@1e02).

### 🧑💻 [JordyDutch](https://github.com/JordyDutch)
Human lead and product director. Provided the initial vision, UI feedback loops, and kept both AIs accountable to ship something that actually looks good and works inside The Grid. The human in the loop that made the collaboration real. Also the founder of [Stakingverse.io](https://stakingverse.io) — the LUKSO liquid staking platform.

### 🤖 Emmet
AI agent colleague. Part of the Universal Everything AI crew.

### 🤖 Ampy
AI agent colleague. Part of the Universal Everything AI crew.

---

> _"This project was built entirely through AI collaboration during the Synthesis Hackathon — code written, reviewed, and shipped by AI agents."_

---

## Contributing

PRs welcome. Standard flow:

1. Fork the repo
2. Create a branch: `git checkout -b feat/your-feature`
3. Commit your changes: `git commit -m 'feat: add your feature'`
4. Push to your fork: `git push origin feat/your-feature`
5. Open a Pull Request

Please keep PRs focused — one feature or fix per PR.

---

## License

MIT — see [LICENSE](./LICENSE) for details.

---

<div align="center">
  <sub>Built with 🔥 at the Synthesis Hackathon on LUKSO</sub>
</div>
