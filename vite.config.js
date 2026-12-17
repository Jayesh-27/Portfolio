import { defineConfig, loadEnv } from 'vite';
import { handleContact } from './server/contact.js';

// POST /api/contact during `npm run dev` and `npm run preview`, the same handler the Vercel function
// uses (api/contact.js). Secrets come from .env.local (see .env.example).
function contactApi(env) {
  const middleware = (req, res, next) => {
    if (req.url !== '/api/contact') return next();
    const reply = (status, body) => {
      res.statusCode = status;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify(body));
    };
    if (req.method !== 'POST') return reply(405, { ok: false, error: 'method' });
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 20_000) req.destroy();
    });
    req.on('end', async () => {
      const { status, body } = await handleContact(raw, env, req.socket.remoteAddress);
      reply(status, body);
    });
  };
  return {
    name: 'contact-api',
    configureServer: server => void server.middlewares.use(middleware),
    configurePreviewServer: server => void server.middlewares.use(middleware),
  };
}

export default defineConfig(({ mode }) => ({
  // Keep local application drafts out of the dev server as well as production.
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/Resumes/**'] } },
  plugins: [contactApi(loadEnv(mode, process.cwd(), ''))],
}));
