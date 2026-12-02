// The Contact panel's message, sent to the owner's Telegram. Shared by the Vercel function
// (api/contact.js) and the Vite dev / preview middleware (vite.config.js), so `npm run dev` sends real
// messages too. Needs two secrets, never in the browser bundle:
//   TELEGRAM_BOT_TOKEN  the token @BotFather gives for the bot
//   TELEGRAM_CHAT_ID    the owner's chat id with that bot (send the bot a message first)
// Locally they go in .env.local (git-ignored); on Vercel in Project Settings > Environment Variables.
// The email copy goes through Web3Forms from the browser instead (src/contact-send.js).

export const LIMITS = { message: 1000, reply: 200 };

// Best effort: a few messages a minute per address, per server instance.
const recent = new Map();
function tooMany(ip) {
  const now = Date.now();
  const list = (recent.get(ip) ?? []).filter(t => now - t < 60_000);
  list.push(now);
  recent.set(ip, list);
  if (recent.size > 500) recent.clear();
  return list.length > 4;
}

const clean = (value, max) => String(value ?? '').replace(/\r\n?/g, '\n').trim().slice(0, max);

// Returns { status, body } for the caller to send as JSON.
export async function handleContact(input, env, ip = 'unknown') {
  const parsed = typeof input === 'string' ? safeJson(input) : input;
  const body = parsed && typeof parsed === 'object' ? parsed : {};
  // A hidden field people never fill: a bot that did gets a quiet "sent".
  if (body.website) return { status: 200, body: { ok: true } };
  const message = clean(body.message, LIMITS.message);
  const reply = clean(body.reply, LIMITS.reply);
  if (message.length < 2) return { status: 400, body: { ok: false, error: 'empty' } };
  const token = env.TELEGRAM_BOT_TOKEN;
  const chat = env.TELEGRAM_CHAT_ID;
  // Not an HTTP error: the panel says so in words, and the browser console stays clean.
  if (!token || !chat) return { status: 200, body: { ok: false, error: 'not-set-up' } };
  if (tooMany(ip)) return { status: 429, body: { ok: false, error: 'slow-down' } };

  const text = `New message from your portfolio\n\nReply to: ${reply || '(not given)'}\n\n${message}`;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }),
    });
    if (!res.ok) return { status: 502, body: { ok: false, error: 'telegram' } };
    return { status: 200, body: { ok: true } };
  } catch {
    return { status: 502, body: { ok: false, error: 'telegram' } };
  }
}

function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}
