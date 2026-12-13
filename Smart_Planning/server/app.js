import { handleApi } from './routes/api.js';
import { applyCors, handleOptions } from './middleware/security.js';
import { rateLimit } from './middleware/rateLimit.js';
import { sendJson } from './utils/http.js';

export async function app(req, res) {
  try {
    applyCors(req, res);
    if (handleOptions(req, res)) return;
    if (rateLimit(req, res)) return;
    if (!req.url.startsWith('/api/')) {
      return sendJson(res, 404, { error: true, message: 'Only /api routes are served here.' });
    }
    await handleApi(req, res);
  } catch (error) {
    const status = error.status || 500;
    sendJson(res, status, {
      error: true,
      message: status >= 500 ? 'We could not complete that request right now.' : error.message,
    });
  }
}
