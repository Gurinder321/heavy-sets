// Saves the workout log in Upstash Redis, in one hash. Every request needs the passcode set as APP_PASSCODE in Vercel.
const { createHash, timingSafeEqual } = require('node:crypto');

const env = name => process.env[name] || process.env[Object.keys(process.env).find(k => k.endsWith('_' + name))];
const KEY = 'heavysets';
const PATH = /^((workouts|bodyweight)\/[\w-]{1,60}|settings\/main|active\/current)$/;
const hash = s => createHash('sha256').update(String(s)).digest();

async function redis(...cmd) {
  const url = env('KV_REST_API_URL') || env('UPSTASH_REDIS_REST_URL');
  const token = env('KV_REST_API_TOKEN') || env('UPSTASH_REDIS_REST_TOKEN');
  const r = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || 'Redis error');
  return j.result;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const pass = process.env.APP_PASSCODE;
  // Says which setup step is missing (never any values).
  const db = !!(env('KV_REST_API_URL') || env('UPSTASH_REDIS_REST_URL')), ok = !!pass && pass.length >= 8;
  if (!db || !ok) return res.status(503).json({
    error: db ? 'no_passcode' : 'no_database',
    database: db ? 'connected' : env('REDIS_URL') ? 'other_redis' : 'missing',
    passcode: ok ? 'set' : pass ? 'too_short' : 'missing',
  });
  try {
    // At most 10 wrong passcodes per address every 15 minutes.
    const ip = String(req.headers['x-real-ip'] || 'unknown');
    const tries = 'heavysets:tries:' + hash(ip).toString('hex').slice(0, 24);
    if (Number(await redis('GET', tries)) >= 10) return res.status(429).json({ error: 'too_many_tries' });
    if (!timingSafeEqual(hash(req.headers['x-passcode'] || ''), hash(pass))) {
      if ((await redis('INCR', tries)) === 1) await redis('EXPIRE', tries, 900);
      return res.status(401).json({ error: 'wrong_passcode' });
    }
    if (req.method === 'GET') {
      const flat = (await redis('HGETALL', KEY)) || [], docs = {};
      for (let i = 0; i < flat.length; i += 2) docs[flat[i]] = JSON.parse(flat[i + 1]);
      return res.status(200).json({ docs });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    const { path, data } = req.body || {};
    if (!PATH.test(path || '')) return res.status(400).json({ error: 'bad_path' });
    if (data === null) await redis('HDEL', KEY, path);
    else {
      const s = JSON.stringify(data);
      if (typeof data !== 'object' || Array.isArray(data) || s.length > 262144) return res.status(400).json({ error: 'bad_data' });
      await redis('HSET', KEY, path, s);
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: 'database_unreachable' });
  }
};
