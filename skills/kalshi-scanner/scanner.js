'use strict';

const BASE_URL = 'https://api.elections.kalshi.com/trade-api/v2';

async function fetchJSON(url) {
  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    console.error(`[kalshi] fetch error: ${e.message} — ${url}`);
    return null;
  }
}

// Fetch all real markets via the events endpoint (avoids KXMVE parlay noise).
// Returns markets with _category attached from parent event.
async function getMarkets(limit = 200) {
  const data = await fetchJSON(`${BASE_URL}/events?limit=${limit}&with_nested_markets=true`);
  const events = data?.events ?? [];
  return events.flatMap(e =>
    (e.markets ?? []).map(m => ({ ...m, _category: e.category ?? '' }))
  );
}

// Fetch events list for category-based filtering
async function getEvents(limit = 200) {
  const data = await fetchJSON(`${BASE_URL}/events?limit=${limit}`);
  return data?.events ?? [];
}

// Normalize price: API returns integers (cents 0-100); convert to decimal (0-1).
function norm(v) {
  if (v == null) return 0;
  return v > 1 ? v / 100 : v;
}

function midpoint(m) {
  const bid = norm(m.yes_bid);
  const ask = norm(m.yes_ask);
  if (bid === 0 && ask === 0) return norm(m.last_price ?? 0);
  if (bid === 0) return ask;
  if (ask === 0) return bid;
  return (bid + ask) / 2;
}

// ─── 1. MOMENTUM ────────────────────────────────────────────────────────────
async function momentum() {
  const markets = await getMarkets();
  return markets
    .filter(m => (m.volume_24h ?? 0) > 0)
    .sort((a, b) => (b.volume_24h ?? 0) - (a.volume_24h ?? 0))
    .slice(0, 10)
    .map(m => ({
      title: m.title,
      ticker: m.ticker,
      volume_24h: m.volume_24h,
      total_volume: m.volume,
      yes_price: +midpoint(m).toFixed(4),
      close_time: m.close_time,
    }));
}

// ─── 2. SPREAD ──────────────────────────────────────────────────────────────
async function spread() {
  const markets = await getMarkets();
  return markets
    .map(m => ({ ...m, _spread: norm(m.yes_ask) - norm(m.yes_bid) }))
    .filter(m => m._spread > 0.10 && m.yes_bid > 0 && m.yes_ask > 0)
    .sort((a, b) => b._spread - a._spread)
    .slice(0, 10)
    .map(m => ({
      title: m.title,
      ticker: m.ticker,
      yes_bid: +norm(m.yes_bid).toFixed(4),
      yes_ask: +norm(m.yes_ask).toFixed(4),
      spread: +m._spread.toFixed(4),
      volume: m.volume,
    }));
}

// ─── 3. RESOLUTION ──────────────────────────────────────────────────────────
async function resolution() {
  const markets = await getMarkets();
  const now = Date.now();
  const cutoff = now + 72 * 60 * 60 * 1000;
  return markets
    .filter(m => {
      const close = new Date(m.close_time).getTime();
      const price = midpoint(m);
      return close > now && close <= cutoff && price >= 0.10 && price <= 0.90;
    })
    .sort((a, b) => new Date(a.close_time) - new Date(b.close_time))
    .slice(0, 10)
    .map(m => ({
      title: m.title,
      ticker: m.ticker,
      yes_price: +midpoint(m).toFixed(4),
      close_time: m.close_time,
      volume: m.volume,
      open_interest: m.open_interest,
    }));
}

// ─── 4. WHALE ───────────────────────────────────────────────────────────────
async function whale() {
  const markets = await getMarkets();
  const top20 = markets
    .sort((a, b) => (b.volume ?? 0) - (a.volume ?? 0))
    .slice(0, 20);

  const bigTrades = [];
  await Promise.all(top20.map(async m => {
    // Correct endpoint: /markets/trades?ticker={ticker}&limit=50
    const data = await fetchJSON(`${BASE_URL}/markets/trades?ticker=${m.ticker}&limit=50`);
    for (const t of data?.trades ?? []) {
      const price = norm(t.yes_price ?? t.price ?? 0);
      const notional = (t.count ?? 0) * price;
      if (notional > 1000) {  // $1K threshold (Kalshi retail market; $5K rarely seen)
        bigTrades.push({
          ticker: m.ticker,
          title: m.title,
          side: t.taker_side ?? 'yes',
          count: t.count,
          price: +price.toFixed(4),
          notional_value: Math.round(notional),
          created_time: t.created_time,
        });
      }
    }
  }));

  return bigTrades
    .sort((a, b) => b.notional_value - a.notional_value)
    .slice(0, 10);
}

// ─── 5. MOVERS ──────────────────────────────────────────────────────────────
async function movers() {
  const markets = await getMarkets();
  return markets
    .filter(m => {
      const price = midpoint(m);
      return (m.volume_24h ?? 0) > 0 && (price < 0.15 || price > 0.85);
    })
    .sort((a, b) => (b.volume_24h ?? 0) - (a.volume_24h ?? 0))
    .slice(0, 10)
    .map(m => {
      const price = midpoint(m);
      return {
        title: m.title,
        ticker: m.ticker,
        yes_price: +price.toFixed(4),
        volume_24h: m.volume_24h,
        direction: price > 0.85 ? 'bullish' : 'bearish',
      };
    });
}

// ─── 6. POLITICAL ───────────────────────────────────────────────────────────
async function political() {
  const POLITICAL_CATS = ['politics', 'elections', 'electoral', 'congress', 'senate', 'president'];
  const markets = await getMarkets();
  return markets
    .filter(m => {
      const cat = (m._category ?? '').toLowerCase();
      return POLITICAL_CATS.some(kw => cat.includes(kw));
    })
    .sort((a, b) => (b.open_interest ?? 0) - (a.open_interest ?? 0))
    .slice(0, 10)
    .map(m => ({
      title: m.title,
      ticker: m.ticker,
      yes_price: +midpoint(m).toFixed(4),
      open_interest: m.open_interest,
      close_time: m.close_time,
    }));
}

// ─── DISPATCH ────────────────────────────────────────────────────────────────
const SCANNERS = { momentum, spread, resolution, whale, movers, political };

async function run(name) {
  const fn = SCANNERS[name];
  if (!fn) {
    throw new Error(`Unknown scanner "${name}". Available: ${Object.keys(SCANNERS).join(', ')}`);
  }
  return fn();
}

module.exports = { run };
