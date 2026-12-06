const { Telegraf } = require('telegraf');
const { createRouter } = require('../src/robinhood/router');
const { SolanaInterface } = require('../src/solana/interface');

function harness(multiChain) {
  const bot = new Telegraf('123:offline-test');
  bot.botInfo = { id: 123, is_bot: true, first_name: 'Coin Flip', username: 'TestCoinFlipBot' };
  const reply = jest.fn(async () => ({ message_id: 2 }));
  bot.use((ctx, next) => { ctx.reply = reply; return next(); });
  const unavailable = jest.fn(async () => { throw new Error('database unavailable'); });
  const entry = key => ({
    service: { chain: { key }, store: { profile: unavailable, updateProfile: unavailable, gameScreens: unavailable } },
    scanner: {},
  });
  const solana = entry('solana');
  if (multiChain) createRouter(bot, { solana, robinhood: entry('robinhood') });
  else new SolanaInterface(bot, solana.service, solana.scanner).register();
  return { bot, reply, unavailable };
}

test.each([
  [true, 'private', '/help'],
  [true, 'supergroup', '/help@TestCoinFlipBot'],
  [false, 'private', '/help'],
  [false, 'supergroup', '/help@TestCoinFlipBot'],
])('typed help sends a fresh guide without the game ledger (multi=%s, %s)', async (multi, type, text) => {
  const { bot, reply, unavailable } = harness(multi);
  await bot.handleUpdate({
    update_id: 1,
    message: {
      message_id: 1, date: 1, text,
      entities: [{ type: 'bot_command', offset: 0, length: text.length }],
      chat: { id: type === 'private' ? 7 : -100, type },
      from: { id: 7, first_name: 'Player', is_bot: false },
    },
  });
  expect(reply).toHaveBeenCalledTimes(1);
  expect(reply).toHaveBeenCalledWith(expect.stringContaining('How to Play'), { parse_mode: 'HTML' });
  expect(reply.mock.calls[0][0]).toContain(multi ? 'Choose a network and token' : 'Choose a token');
  expect(unavailable).not.toHaveBeenCalled();
});
