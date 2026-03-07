'use strict';

// ─── HELPERS ────────────────────────────────────────────────────────────────

function price(p) {
  if (p == null || isNaN(p)) return 'N/A';
  return `${(p * 100).toFixed(1)}¢`;
}

function vol(v) {
  if (!v) return '$0';
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(0)}K`;
  return `$${v}`;
}

function dt(t) {
  if (!t) return 'N/A';
  try {
    return new Date(t).toLocaleString('en-US', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
      timeZone: 'America/New_York',
    }) + ' ET';
  } catch {
    return t;
  }
}

function header(scanner) {
  const HEADERS = {
    momentum:   '📊 *Kalshi Momentum Scanner*\n_Top 24h volume surges_',
    spread:     '📉 *Kalshi Spread Scanner*\n_Widest bid/ask spreads — mispricing opportunities_',
    resolution: '⏰ *Kalshi Resolution Scanner*\n_Closing within 72h, still uncertain (10¢–90¢)_',
    whale:      '🐋 *Kalshi Whale Scanner*\n_Individual trades > $5,000 notional_',
    movers:     '🚀 *Kalshi Movers Scanner*\n_Extreme price + high 24h activity_',
    political:  '🗳️ *Kalshi Political Scanner*\n_Top political & election markets by open interest_',
  };
  return HEADERS[scanner] ?? `*Kalshi ${scanner} Scanner*`;
}

// ─── FORMAT FUNCTIONS ────────────────────────────────────────────────────────

function formatMomentum(results) {
  if (!results.length) return '_No momentum markets found._';
  return results.map((r, i) =>
    `**${i + 1}. ${r.title}**\n` +
    `   \`${r.ticker}\`  |  24h Vol: **${vol(r.volume_24h)}**  |  Total: ${vol(r.total_volume)}  |  Price: **${price(r.yes_price)}**\n` +
    `   Closes: ${dt(r.close_time)}`
  ).join('\n\n');
}

function formatSpread(results) {
  if (!results.length) return '_No wide-spread markets found (all spreads ≤10¢)._';
  return results.map((r, i) =>
    `**${i + 1}. ${r.title}**\n` +
    `   \`${r.ticker}\`  |  Bid: **${price(r.yes_bid)}**  Ask: **${price(r.yes_ask)}**  Spread: **${price(r.spread)}**\n` +
    `   Volume: ${vol(r.volume)}`
  ).join('\n\n');
}

function formatResolution(results) {
  if (!results.length) return '_No uncertain markets resolving within 72h._';
  return results.map((r, i) =>
    `**${i + 1}. ${r.title}**\n` +
    `   \`${r.ticker}\`  |  Price: **${price(r.yes_price)}**  |  OI: ${vol(r.open_interest)}\n` +
    `   ⚡ Closes: **${dt(r.close_time)}**`
  ).join('\n\n');
}

function formatWhale(results) {
  if (!results.length) return '_No whale trades found (>$5,000) in top markets._';
  return results.map((r, i) => {
    const sideEmoji = r.side === 'yes' ? '🟢' : '🔴';
    return (
      `**${i + 1}. ${r.title}**\n` +
      `   \`${r.ticker}\`  |  ${sideEmoji} **${r.side.toUpperCase()}**  |  ${(r.count ?? 0).toLocaleString()} contracts @ **${price(r.price)}**\n` +
      `   💰 Notional: **$${(r.notional_value ?? 0).toLocaleString()}**  |  ${dt(r.created_time)}`
    );
  }).join('\n\n');
}

function formatMovers(results) {
  if (!results.length) return '_No extreme price movers found._';
  return results.map((r, i) => {
    const dir = r.direction === 'bullish' ? '🚀 Bullish' : '🔻 Bearish';
    return (
      `**${i + 1}. ${r.title}**\n` +
      `   \`${r.ticker}\`  |  Price: **${price(r.yes_price)}**  |  24h Vol: **${vol(r.volume_24h)}**\n` +
      `   ${dir}`
    );
  }).join('\n\n');
}

function formatPolitical(results) {
  if (!results.length) return '_No political markets found._';
  return results.map((r, i) =>
    `**${i + 1}. ${r.title}**\n` +
    `   \`${r.ticker}\`  |  Price: **${price(r.yes_price)}**  |  OI: **${vol(r.open_interest)}**\n` +
    `   Closes: ${dt(r.close_time)}`
  ).join('\n\n');
}

// ─── DISPATCH ────────────────────────────────────────────────────────────────

const FORMATTERS = {
  momentum:   formatMomentum,
  spread:     formatSpread,
  resolution: formatResolution,
  whale:      formatWhale,
  movers:     formatMovers,
  political:  formatPolitical,
};

function format(scannerName, results) {
  const h = header(scannerName);
  const fn = FORMATTERS[scannerName] ?? (r => JSON.stringify(r, null, 2));
  const body = fn(results);
  const footer = `\n\n---\n_Data: [Kalshi](https://kalshi.com) (CFTC-regulated) · Kalshi Scanner v1.0.0_`;
  return `${h}\n\n${body}${footer}`;
}

module.exports = { format };
