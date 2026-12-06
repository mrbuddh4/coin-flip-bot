const { fromUnits } = require('./amounts');
function retained(player) { return BigInt(player.funding?.amount ?? player.deposit?.amount ?? '0'); }
function remaining(game, player) { const value = BigInt(game.wager) - retained(player); return value > 0n ? value : 0n; }
function progress(game, player) {
  const format = value => `${fromUnits(value, game.token.decimals)} ${game.token.symbol}`;
  const deadline = new Date(player.depositExpiresAt ?? game.expiresAt).toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC');
  return `Received: ${format(retained(player))}\nRemaining: ${format(remaining(game, player))}\nPayment deadline: ${deadline}`;
}
module.exports = { retained, remaining, progress };
