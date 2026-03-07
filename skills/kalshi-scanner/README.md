# 🏛️ Kalshi Scanner — OpenClaw Skill

Scan [Kalshi](https://kalshi.com), the CFTC-regulated US prediction market, for real-time alpha: momentum surges, whale trades, mispriced spreads, imminent resolutions, political markets, and extreme price movers.

**No API keys required. Zero setup. Node 18+ only.**

---

## What It Does

| Scanner | Trigger | Description |
|---------|---------|-------------|
| 📊 **Momentum** | `scan kalshi momentum` | Markets with the highest 24h volume surge — find what the crowd is piling into right now |
| 📉 **Spread** | `scan kalshi spread` | Wide bid/ask spreads (>10¢) — find potentially mispriced or illiquid markets |
| ⏰ **Resolution** | `scan kalshi resolution` | Markets resolving in <72h with prices still uncertain (10¢–90¢) — maximum time-value |
| 🐋 **Whale** | `scan kalshi whales` | Individual trades over $5,000 notional — follow where the smart money is going |
| 🚀 **Movers** | `scan kalshi movers` | Markets with extreme prices (>85¢ or <15¢) and high 24h activity — major conviction plays |
| 🗳️ **Political** | `scan kalshi political` | Top political & election markets by open interest — the most-traded political bets |

---

## Price

**$20 USDC** — one-time purchase, all 6 scanners included.

Payment address (Solana):
```
GyPhG2mBWuWGBHou9cPfDdoPMnuPYcM9QhmY4VP26ggv
```

---

## Installation

**Via OpenClaw APM:**
```bash
openclaw install kalshi-scanner
```

**Manual:**
```bash
cp -r skills/kalshi-scanner ~/.claude/skills/
```

No `npm install` needed — uses only Node.js built-ins and native `fetch` (Node 18+).

---

## Usage

Just type naturally in Claude Code:

```
scan kalshi
scan kalshi momentum
scan kalshi whales
scan kalshi spread
scan kalshi resolution
scan kalshi movers
scan kalshi political
```

The default (`scan kalshi`) runs the **momentum** scanner.

### Example Output

```
📊 Kalshi Momentum Scanner
Top 24h volume surges

1. Will the Fed cut rates in March?
   `KXFED-25MAR-YES`  |  24h Vol: $42K  |  Total: $180K  |  Price: 34.0¢
   Closes: Mar 19, 02:00 PM ET

2. Will Trump sign the budget by Friday?
   `KXBUDGET-25MAR07`  |  24h Vol: $38K  |  Total: $95K  |  Price: 61.5¢
   Closes: Mar 7, 11:59 PM ET
...
```

---

## Requirements

- **Node.js 18+** (uses native `fetch`)
- **Claude Code** with OpenClaw installed
- No external npm dependencies
- Internet access (calls `api.elections.kalshi.com`)

---

## Data Source

All data is pulled live from the [Kalshi public API](https://api.elections.kalshi.com/trade-api/v2) — no authentication required for market data endpoints.

Kalshi is regulated by the CFTC (Commodity Futures Trading Commission). Markets resolve based on real-world events.

---

## Author

**capitalflow93** · [OpenClaw APM](https://openclaw.dev)

> *Not financial advice. Prediction markets involve risk. Always do your own research.*
