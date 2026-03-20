# postMessage Grid API

The DAO Chain Viewer widget supports a bidirectional `postMessage` bridge between the widget iframe and the parent LUKSO Grid page.

## Overview

When embedded as a Grid mini-app via `<iframe>`, the widget can:

- **Receive** commands from the Grid (inbound)
- **Emit** events to the Grid (outbound)

All messages use `window.postMessage` / `window.parent.postMessage` with `targetOrigin: '*'`.

---

## Inbound Messages (Grid → Widget)

The Grid sends messages **to** the widget to control its state.

### `SET_ADDRESS`

Change the tracked address.

```json
{
  "type": "SET_ADDRESS",
  "address": "0x1234...abcd"
}
```

| Field     | Type     | Required | Description                  |
|-----------|----------|----------|------------------------------|
| `type`    | `string` | ✅       | Must be `"SET_ADDRESS"`      |
| `address` | `string` | ✅       | EVM address (`0x...`)        |

**Effect:** Updates the tracked address and adds it to the local watchlist.

---

### `SET_THEME`

Switch the widget color scheme.

```json
{
  "type": "SET_THEME",
  "theme": "dark"
}
```

| Field   | Type                | Required | Description                  |
|---------|---------------------|----------|------------------------------|
| `type`  | `string`            | ✅       | Must be `"SET_THEME"`        |
| `theme` | `"dark" \| "light"` | ✅       | Target color scheme          |

**Effect:** Immediately applies the theme class on `<html>` and persists to `localStorage`.

---

## Outbound Messages (Widget → Grid)

The widget emits events **to** the parent Grid.

### `READY`

Emitted once when the widget mounts and is ready to receive messages.

```json
{
  "type": "READY"
}
```

The Grid should wait for `READY` before sending `SET_ADDRESS` or `SET_THEME`.

---

### `NEW_TX`

Emitted when the widget detects new transactions since the last data refresh.

```json
{
  "type": "NEW_TX",
  "chain": "lukso",
  "hash": "0xabc...def",
  "count": 42
}
```

| Field   | Type                              | Description                                      |
|---------|-----------------------------------|--------------------------------------------------|
| `type`  | `string`                          | `"NEW_TX"`                                       |
| `chain` | `"lukso" \| "ethereum" \| "base"` | Chain where the new transaction was detected     |
| `hash`  | `string`                          | Transaction hash of the newest transaction       |
| `count` | `number`                          | Total number of transactions loaded for this chain |

---

### `ADDRESS_CHANGED`

Emitted when the user switches to a different address inside the widget.

```json
{
  "type": "ADDRESS_CHANGED",
  "address": "0x5678...efgh"
}
```

| Field     | Type     | Description                         |
|-----------|----------|-------------------------------------|
| `type`    | `string` | `"ADDRESS_CHANGED"`                 |
| `address` | `string` | The new address now being tracked   |

---

## Grid Integration Example

```js
const iframe = document.querySelector('iframe#dao-chain-viewer')

// Wait for widget READY signal
window.addEventListener('message', (event) => {
  if (!event.data || typeof event.data !== 'object') return

  switch (event.data.type) {
    case 'READY':
      // Widget is live — send initial address and theme
      iframe.contentWindow.postMessage({ type: 'SET_ADDRESS', address: '0xYourAddress' }, '*')
      iframe.contentWindow.postMessage({ type: 'SET_THEME', theme: 'dark' }, '*')
      break

    case 'NEW_TX':
      console.log(`New ${event.data.chain} tx: ${event.data.hash}`)
      break

    case 'ADDRESS_CHANGED':
      console.log(`Widget now tracking: ${event.data.address}`)
      break
  }
})
```

---

## Safety Notes

- `window.parent.postMessage` is a safe no-op when not inside an iframe (`window.parent === window`).
- The widget ignores any `postMessage` with an unrecognized `type`.
- No sensitive data is transmitted via postMessage — only addresses and transaction hashes.
