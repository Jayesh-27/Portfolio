// Sends the Contact panel's message two ways at once: a Telegram ping through our own /api/contact
// (server/contact.js) and an email through Web3Forms (key in VITE_WEB3FORMS_KEY, public by design).
// It counts as sent when either arrives. Resolves to { ok, error } where error is one of
// 'empty', 'not-set-up' (neither way is configured), 'slow-down' or 'failed'.

const WEB3FORMS_KEY = import.meta.env.VITE_WEB3FORMS_KEY ?? '';

export async function sendContact({ message, reply, website = '' }) {
  message = String(message ?? '').trim();
  reply = String(reply ?? '').trim();
  if (message.length < 2) return { ok: false, error: 'empty' };

  const telegram = fetch('/api/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ message, reply, website }),
    signal: AbortSignal.timeout(12_000),
  }).then(async res => {
    const body = await res.json().catch(() => ({}));
    return { ok: res.ok && body.ok === true, error: body.error };
  });

  const email = WEB3FORMS_KEY
    ? fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        signal: AbortSignal.timeout(12_000),
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: 'New message from your portfolio',
          from_name: 'Portfolio contact',
          ...(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reply) ? { replyto: reply } : {}),
          reply_to: reply || '(not given)',
          message,
          botcheck: website,
        }),
      }).then(async res => ({ ok: res.ok && (await res.json().catch(() => ({}))).success !== false }))
    : Promise.resolve({ ok: false, error: 'not-set-up' });

  const results = await Promise.allSettled([telegram, email]);
  const done = results.map(r => (r.status === 'fulfilled' ? r.value : { ok: false, error: 'failed' }));
  if (done.some(r => r.ok)) return { ok: true };
  if (done.every(r => r.error === 'not-set-up')) return { ok: false, error: 'not-set-up' };
  if (done.some(r => r.error === 'slow-down')) return { ok: false, error: 'slow-down' };
  return { ok: false, error: 'failed' };
}
