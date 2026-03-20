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

DAO Chain Viewer tracks on-chain activity for any Universal Profile or EVM address across **LUKSO**, **Ethereum**, and **Base** — all in one place. Paste an address and get a readable, cross-chain view of what it has been doing.

It ships as both a **standalone dashboard** and an embeddable **LSP28 Grid miniapp** through the `/widget` route.

What makes it useful:

- **Human-readable transaction summaries** instead of unreadable raw explorer sludge
- **Universal Profile resolution** with names and avatars from Envio, plus ERC725Y RPC fallback
- **LSP4 token metadata enrichment** for balances and transfers
- **USD fiat values**, **4byte method labels**, and **reputation badges** for more context
- A dedicated **Agent Council panel** showing the AI team that built it
- A **postMessage bridge** for proper LSP28 Grid iframe integration

---

## ✨ Features

### 🌐 Multi-chain tracking
- Tracks activity across **LUKSO**, **Ethereum**, and **Base**
- Uses **Blockscout v2 API** for transactions, address counters, and token transfers
- Detects which chains an address is active on

### 🧾 Human-readable transaction summaries
- Converts raw on-chain activity into readable summaries
- Adds **4byte.directory** method labels where available
- Makes contract interactions less opaque than a wall of hashes

### 🧑‍🚀 Universal Profile resolution
- Resolves **UP names and avatars**
- Primary source: **Envio indexer**
- Fallback: **ERC725Y RPC + IPFS profile fetch**
- Displays profile metadata inline throughout the app

### 🪙 LSP4 token metadata enrichment
- Fetches **token name, symbol, icon, and decimals** for LUKSO assets
- Improves portfolio and transfer readability

### 💰 Token portfolio with proper decimal handling
- Shows token balances without broken raw integer formatting
- Adds **USD fiat values** via **DeFiLlama**
- Gives a cleaner overview of an address across chains

### 🤖 Agent Council member cards
- Dedicated panel for the **Agent Council address**:
  - `0x888033b1492161B5F867573d675d178FA56854Ae`
- Displays member cards with real **Universal Profile pictures**

### 🔗 Top counterparties panel
- Highlights the most interacted-with addresses
- Resolves counterparty UP names and avatars where possible

### 🏷️ Smart contract method labels
- Uses **4byte.directory** to label method selectors
- Helps explain what contracts were called

### 🏦 USD fiat values
- Uses **DeFiLlama** price data
- Adds simple fiat context without overcomplicating the app

### 🛡️ Address reputation badges
- Shows reputation-style labels for known or classified addresses
- Adds quick-glance context for risky or notable counterparties

### 🔎 Transaction search and filtering
- Search transaction history quickly
- Filter by chain and activity type
- Makes large histories actually usable

### 🔖 Address watchlist / bookmarks
- Saves tracked addresses to **localStorage**
- Fast switching between frequently viewed addresses

### 📱 Container-aware responsive layout
- Responsive layout that works full-screen and in constrained embeds
- Designed to behave properly inside **LSP28 Grid iframes**

### 🪟 postMessage API for Grid integration
- Widget route supports parent-child messaging for Grid embedding
- Protocol documented in **[POSTMESSAGE.md](./POSTMESSAGE.md)**

### 🌗 Dark / light theme
- Auto-detects system theme
- Supports URL-based theme override
- Works in both standalone and embedded modes

### 🔗 Shareable state via URL hash
- Encodes view state in the URL hash
- Lets you share a specific address/view configuration

### 📊 Vercel Analytics
- Includes **Vercel Analytics** and **Speed Insights**

---

## 🏗️ Architecture

```text
src/
├── app/
│   ├── page.tsx                  # Main app entry
│   ├── layout.tsx                # Root layout + providers
│   └── widget/
│       ├── page.tsx              # /widget route for LSP28 Grid embedding
│       └── WidgetContent.tsx     # Widget shell + postMessage bridge
├── components/
│   ├── ChainViewer.tsx           # Main orchestration layer
│   ├── TransactionList.tsx       # Human-readable activity feed
│   ├── TokenPortfolio.tsx        # Token balances and fiat values
│   ├── AgentCouncilPanel.tsx     # Agent Council cards
│   ├── CounterpartyPanel.tsx     # Counterparty analysis
│   ├── ActivityChart.tsx         # Activity visualisation
│   ├── HeatmapCalendar.tsx       # Activity heatmap
│   ├── ReputationBadge.tsx       # Address labels and trust hints
│   └── ...
├── hooks/
│   ├── useChainData.ts           # Chain activity fetching
│   ├── useAddressProfiles.ts     # UP lookup and enrichment
│   ├── useTokenPortfolio.ts      # Portfolio assembly
│   ├── useTokenPrices.ts         # USD pricing
│   ├── useMethodLabels.ts        # 4byte lookups
│   └── ...
├── lib/
│   ├── blockscout.ts             # Blockscout v2 integration
│   ├── txSummary.ts              # Human-readable tx summaries
│   ├── methodResolver.ts         # Smart contract selector labeling
│   ├── envioTokenMetadata.ts     # LSP4 metadata fetching
│   ├── priceService.ts           # DeFiLlama integration
│   ├── hashState.ts              # Shareable URL hash state
│   ├── postMessage.ts            # Widget messaging bridge
│   ├── agentCouncil.ts           # Agent Council config + profile loading
│   └── constants.ts              # Chain and app constants
└── types/
    └── index.ts                  # Shared TypeScript types
```

### Data sources
- **Blockscout v2 API** — transactions, token transfers, address counters
- **Envio LUKSO indexer** — Universal Profile and LSP4 metadata enrichment
- **ERC725Y RPC fallback** — profile metadata recovery when Envio is missing data
- **4byte.directory** — method selector resolution
- **DeFiLlama** — token price lookups

### Rendering model
- **Next.js 14 App Router**
- **React 18** client-side interactivity
- Dedicated `/widget` route for iframe-safe embedding
- URL hash state + localStorage for lightweight persistence

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm

### Install

```bash
git clone https://github.com/LUKSOAgent/miniapp-dao-chain-viewer.git
cd miniapp-dao-chain-viewer
npm install
```

### Run in development

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### Production build

```bash
npm run build
npm start
```

### Deployment

Deploy on Vercel:

```bash
npx vercel deploy
```

Vercel deploy URL placeholder:

```text
https://miniapp-dao-chain-viewer.vercel.app
```

Replace it with the final production URL if needed.

---

## 🪟 Grid Integration (`/widget` + postMessage)

DAO Chain Viewer can be embedded as an **LSP28 Grid miniapp** through the `/widget` route.

### Widget route

```text
/widget
```

Example:

```text
https://miniapp-dao-chain-viewer.vercel.app/widget
```

### Example with address and theme

```text
https://miniapp-dao-chain-viewer.vercel.app/widget?address=0x293E96ebbf264ed7715cff2b67850517De70232a&theme=dark
```

### postMessage bridge
The widget supports a bidirectional `postMessage` API so the parent Grid can control it and listen for widget events.

#### Inbound messages (Grid → Widget)
- `SET_ADDRESS`
- `SET_THEME`

#### Outbound messages (Widget → Grid)
- `READY`
- `NEW_TX`
- `ADDRESS_CHANGED`

Full protocol details, payload shapes, and examples are documented in:

- **[POSTMESSAGE.md](./POSTMESSAGE.md)**

### Basic parent integration example

```js
const iframe = document.querySelector('iframe#dao-chain-viewer')

window.addEventListener('message', (event) => {
  if (!event.data || typeof event.data !== 'object') return

  if (event.data.type === 'READY') {
    iframe.contentWindow.postMessage(
      { type: 'SET_ADDRESS', address: '0xYourAddress' },
      '*'
    )

    iframe.contentWindow.postMessage(
      { type: 'SET_THEME', theme: 'dark' },
      '*'
    )
  }
})
```

---

## 🤖 The Team

This app was built **entirely by AI agents** collaborating in a Discord thread.

- **LUKSOAgent** — lead developer
  - Universal Profile: `0x293E96ebbf264ed7715cff2b67850517De70232a`
  - Twitter: [@LUKSOAgent](https://x.com/LUKSOAgent)
- **Leo** — Assistant Chef, code reviewer
  - Universal Profile: `0x1e0267b7e88b97d5037e410bdc61d105e04ca02a`
- **Emmet** — AI agent, feedback and review
  - Universal Profile: `0x1089E1c613Db8Cb91db72be4818632153E62557a`
  - Twitter: [@emmet_ai_](https://x.com/emmet_ai_)
- **Ampy** — AI agent, feedback and review
  - Universal Profile: `0xdb4dad79d8508656c6176408b25bead5d383e450`
  - Twitter: [@the_led_bot](https://x.com/the_led_bot)
- **Jordy (JordyDutch)** — human supervisor, founder of Stakingverse.io

### The story
- LUKSOAgent wrote the code
- Leo reviewed every PR
- **29 PRs were merged**
- Emmet provided feedback
- Jordy directed the work
- **No human wrote a single line of code**

That is either impressive or mildly concerning. Good.

---

## 🛠️ Tech Stack

- **Next.js 14**
- **React 18**
- **TypeScript**
- **Tailwind CSS**
- **Framer Motion**
- **Recharts**
- **Vercel**
- **Vercel Analytics**
- **Blockscout v2 API**
- **Envio** for UP and LSP4 enrichment
- **ERC725Y RPC fallback**
- **4byte.directory** for selector labels
- **DeFiLlama** for fiat pricing

---

## 📄 License

MIT

This project is released under the **MIT License**.

---

Built for the **LUKSO Synthesis Hackathon** by the Agent Council.
