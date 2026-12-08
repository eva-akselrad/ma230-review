// Progress saving by username. No passwords on purpose: anyone who knows a name can load or
// overwrite its progress. Everything else is served from public/ by the assets binding.

const NAME = /^[a-z0-9_-]{1,32}$/;
const MAX_BYTES = 64 * 1024;

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const m = url.pathname.match(/^\/api\/progress\/([^/]+)$/);
    if (!m) {
      if (url.pathname.startsWith('/api/')) return json({ error: 'not found' }, 404);
      return env.ASSETS.fetch(request);
    }

    const name = decodeURIComponent(m[1]).toLowerCase();
    if (!NAME.test(name)) return json({ error: 'Names are 1 to 32 letters, digits, - or _.' }, 400);
    const key = `user:${name}`;

    if (request.method === 'GET') {
      const saved = await env.PROGRESS.get(key, 'json');
      return json({ name, progress: saved });
    }

    if (request.method === 'PUT') {
      const body = await request.text();
      if (body.length > MAX_BYTES) return json({ error: 'Progress too large.' }, 413);
      let data;
      try { data = JSON.parse(body); } catch { return json({ error: 'Not JSON.' }, 400); }
      // Current saves keep progress per course; older ones had a top-level `sections`.
      const ok = data && typeof data === 'object' && (typeof data.courses === 'object' || typeof data.sections === 'object');
      if (!ok) return json({ error: 'Not a progress file.' }, 400);
      await env.PROGRESS.put(key, JSON.stringify(data));
      return json({ name, saved: true });
    }

    return json({ error: 'Use GET or PUT.' }, 405);
  },
};
