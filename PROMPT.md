Build a Kalshi Scanner OpenClaw skill with the following structure:

skills/kalshi-scanner/
  SKILL.md
  scanner.js
  formatter.js
  README.md
apm.yml

---

## CONTEXT

Kalshi is a CFTC-regulated US prediction market. Public API base:
https://api.elections.kalshi.com/trade-api/v2

No auth required for market data endpoints.
Key endpoints:
- GET /events?limit=200&status=open — list active event groups
- GET /markets?limit=200&status=open — list active markets
- GET /markets/{ticker}/orderbook — orderbook (bids/asks)
- GET /trades?ticker={ticker}&limit=50 — recent trades for a market

Market fields include: ticker, title, yes_bid, yes_ask, volume, volume_24h, open_interest, close_time, result

---

## SCANNERS TO BUILD (6 total)

scanner.js must export a `run(scannerName)` function that returns structured JSON results.

### 1. momentum
Markets with highest volume_24h relative to total volume (surge detection).
Sort by volume_24h desc. Return top 10 with: title, ticker, volume_24h, total_volume, yes_price (midpoint of yes_bid+yes_ask), close_time.

### 2. spread
Markets with widest bid/ask spread (yes_ask - yes_bid > 0.10).
Return top 10 with: title, ticker, yes_bid, yes_ask, spread, volume.
Indicates mispricing or low liquidity.

### 3. resolution
Markets with close_time within next 72 hours AND yes_price between 0.10 and 0.90 (still uncertain).
Sort by close_time asc. Return top 10.

### 4. whale
Fetch recent trades across top-volume markets. Flag individual trades > $5,000 notional (count * price).
Return top 10 trades with: ticker, title, side (yes/no), count, price, notional_value, created_time.

### 5. movers
Markets where yes_price has moved >15% in the last 24h.
Fetch current price, compare to (open_interest / volume) proxy or just flag high volume_24h + extreme price (< 0.15 or > 0.85).
Return top 10 with: title, ticker, yes_price, volume_24h, direction (bullish/bearish).

### 6. political
Filter markets where event category contains 'politics', 'elections', or 'us-politics'.
Sort by open_interest desc. Return top 10 with: title, ticker, yes_price, open_interest, close_time.

---

## SKILL.md frontmatter

```yaml
---
name: kalshi-scanner
version: 1.0.0
description: "Scans Kalshi (CFTC-regulated prediction market) for momentum surges, whale trades, mispriced spreads, political markets, and imminent resolutions. Zero setup, no API keys."
price: 20
author: capitalflow93
triggers:
  - "scan kalshi"
  - "kalshi scanner"
  - "kalshi momentum"
  - "kalshi whales"
  - "kalshi spread"
  - "kalshi resolution"
  - "kalshi political"
  - "kalshi movers"
---
```

## formatter.js

Takes scanner output JSON and formats it as clean markdown for display in OpenClaw / Telegram.
Each scanner type has its own format function. Include emojis, bold labels, and concise layout.
Export a `format(scannerName, results)` function.

## apm.yml

```yaml
name: kalshi-scanner
version: 1.0.0
description: Kalshi prediction market scanner — 6 scanners, CFTC-regulated market intelligence
price: 20
currency: USDC
payment_address: GyPhG2mBWuWGBHou9cPfDdoPMnuPYcM9QhmY4VP26ggv
author: capitalflow93
```

## README.md (sales-focused)

Title: 🏛️ Kalshi Scanner — OpenClaw Skill
Sections:
- What It Does (table of 6 scanners + descriptions)
- Price: $20 USDC, payment to GyPhG2mBWuWGBHou9cPfDdoPMnuPYcM9QhmY4VP26ggv (Solana)
- Installation instructions
- Usage examples (scan kalshi, scan kalshi whales, etc.)
- Requirements

---

## RULES

- Use only Node.js built-ins + fetch (Node 18+). No npm dependencies.
- All API calls must handle errors gracefully (try/catch, return empty array on failure).
- scanner.js must work standalone: `node -e "const s=require('./skills/kalshi-scanner/scanner.js'); s.run('momentum').then(console.log)"`
- Keep each scanner function under ~60 lines.
- Use async/await throughout.
- After all files are created, run a quick smoke test on momentum scanner to verify it hits the API and returns data.
- Commit everything with message: "feat: kalshi-scanner v1.0.0 — 6 scanners"

When completely finished, run:
openclaw system event --text "Done: kalshi-scanner v1.0.0 built and committed — 6 scanners" --mode now
