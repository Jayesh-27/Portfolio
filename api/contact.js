// Vercel serverless function: POST /api/contact sends the Contact panel's message to Telegram.
// The logic lives in server/contact.js (also used by `npm run dev`, see vite.config.js).
import { handleContact } from '../server/contact.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method' });
  }
  const ip = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || 'unknown';
  const { status, body } = await handleContact(req.body, process.env, ip);
  return res.status(status).json(body);
}
