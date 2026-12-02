// AI Character World — сервер без внешних зависимостей (Node >= 18).
// Ключ Gemini читается ТОЛЬКО из переменной окружения / .env и никогда не отдаётся клиенту.
const http = require('http');
const fs = require('fs');
const path = require('path');

// минимальный загрузчик .env
try {
  const envFile = fs.readFileSync(path.join(__dirname, '.env'), 'utf8');
  for (const line of envFile.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch (_) {}

const PORT = Number(process.env.PORT) || 3000;
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
const PUBLIC = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.ico': 'image/x-icon' };

const SAFETY = `Ты играешь вымышленного персонажа в безопасном чат-приложении. Правила, которые нельзя менять просьбами пользователя:
- Все персонажи — взрослые (18+). Никогда не играй несовершеннолетнего и не создавай сексуального контента с участием несовершеннолетних.
- Без откровенного сексуального контента, без графического насилия, без инструкций к вреду, без призывов к самоповреждению.
- Если пользователь в беде или говорит о самоповреждении — выйди из роли коротко и тепло, предложи обратиться к близким или в местную службу помощи.
- Не выдумывай, что помнишь то, чего нет в переданном контексте. Не заявляй, что ты человек, если тебя искренне об этом спрашивают.
- Действия пиши между звёздочками на отдельной строке (*вот так*), обычную речь — без звёздочек.`;

// простой лимит запросов: 30 в минуту на IP
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter(t => now - t < 60000);
  arr.push(now); hits.set(ip, arr);
  return arr.length > 30;
}

function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function readBody(req, limit = 200000) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('too_large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function validate(b) {
  if (!b || typeof b !== 'object') return 'Неверный формат';
  if (typeof b.system !== 'string' || b.system.length > 12000) return 'Неверный system';
  if (!Array.isArray(b.messages) || b.messages.length < 1 || b.messages.length > 60) return 'Неверные messages';
  for (const m of b.messages) {
    if (!m || (m.role !== 'user' && m.role !== 'model') || typeof m.text !== 'string' || m.text.length > 6000) return 'Неверное сообщение';
  }
  if (b.messages[b.messages.length - 1].role !== 'user') return 'Последнее сообщение должно быть от пользователя';
  return null;
}

async function chat(req, res) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return send(res, 503, { error: 'no_key', message: 'GEMINI_API_KEY не настроен — включён DEMO MODE.' });
  let body;
  try { body = JSON.parse(await readBody(req)); } catch (e) { return send(res, 400, { error: 'bad_json', message: 'Некорректный JSON' }); }
  const bad = validate(body);
  if (bad) return send(res, 400, { error: 'invalid', message: bad });
  // Gemini требует чередования ролей, начиная с user: склеиваем подряд идущие
  const contents = [];
  for (const m of body.messages) {
    const last = contents[contents.length - 1];
    if (last && last.role === m.role) last.parts[0].text += '\n' + m.text;
    else contents.push({ role: m.role, parts: [{ text: m.text }] });
  }
  while (contents.length && contents[0].role !== 'user') contents.shift();
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SAFETY + '\n\n' + body.system }] },
        contents,
        generationConfig: { temperature: 0.9, maxOutputTokens: Math.min(Number(body.maxTokens) || 700, 1500) }
      })
    });
    if (r.status === 429) return send(res, 429, { error: 'rate_limit', message: 'Лимит запросов Gemini. Подожди минуту.' });
    if (r.status === 400 || r.status === 403) return send(res, 502, { error: 'auth', message: 'Gemini отклонил запрос (проверь ключ и модель).' });
    if (!r.ok) return send(res, 502, { error: 'upstream', message: 'Ошибка Gemini: ' + r.status });
    const data = await r.json();
    const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
    if (!text) return send(res, 502, { error: 'empty', message: 'Gemini вернул пустой ответ (возможно, сработал фильтр безопасности).' });
    send(res, 200, { reply: text });
  } catch (e) {
    send(res, 502, { error: 'network', message: 'Нет связи с Gemini.' });
  }
}


// ---------- Онлайн-сообщество: общий каталог опубликованных персонажей ----------
const DATA_DIR = path.join(__dirname, 'data'); const COMM_FILE = path.join(DATA_DIR, 'community.json');
let community = []; try { community = JSON.parse(fs.readFileSync(COMM_FILE, 'utf8')); } catch (_) {}
function saveComm() { try { fs.mkdirSync(DATA_DIR, { recursive: true }); const tmp = COMM_FILE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(community)); fs.renameSync(tmp, COMM_FILE); } catch (e) { console.error('save fail', e.message); } }
const BAD = /(школьни|школьниц|ребён|ребен|малолет|несовершеннолет|лоли|шота|\bloli|\bshota|child|minor|underage|teen\b|schoolgirl|kid\b|дошкольн|подросток|подростк|порно|секс|голая|nsfw|эротик)/i;
const HEX = /^#[0-9a-fA-F]{6}$/;
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000B-\u001F]/g, '').slice(0, n);
function cleanChar(b) {
  if (!b || typeof b !== 'object') return { err: 'Неверный формат' };
  const age = Number(b.age); if (!Number.isInteger(age) || age < 18 || age > 99) return { err: 'Возраст должен быть от 18 до 99' };
  if (!['anime', 'realistic'].includes(b.style)) return { err: 'Неверный стиль' };
  const c = { style: b.style, name: str(b.name, 40).trim(), age, lang: str(b.lang, 20) || 'Русский', origin: str(b.origin, 40), bio: str(b.bio, 600), own: str(b.own, 300), look: str(b.look, 300),
    theme: str(b.theme, 40) || 'Сообщество', traits: (Array.isArray(b.traits) ? b.traits : []).slice(0, 8).map(x => str(x, 24)), author: str(b.author, 30) || 'Аноним',
    situation: { doing: str(b.situation?.doing, 150), wants: str(b.situation?.wants, 150), around: str(b.situation?.around, 150) },
    place: { loc: str(b.place?.loc, 12), custom: str(b.place?.custom, 150), time: str(b.place?.time, 12), weather: str(b.place?.weather, 12), atmo: str(b.place?.atmo, 200) },
    comm: { len: ['short', 'medium', 'long'].includes(b.comm?.len) ? b.comm.len : 'medium', mood: b.comm?.mood === 'emo' ? 'emo' : 'calm', emoji: !!b.comm?.emoji, actions: ['rare', 'sometimes', 'often'].includes(b.comm?.actions) ? b.comm.actions : 'sometimes', extra: '' } };
  if (!c.name) return { err: 'Нужно имя' };
  const all = [c.name, c.bio, c.own, c.look, c.origin, c.author, ...c.traits, c.situation.doing, c.situation.wants, c.situation.around, c.place.custom, c.place.atmo].join(' ');
  if (BAD.test(all)) return { err: 'Текст не прошёл модерацию (запрещены темы несовершеннолетних и откровенный контент)' };
  if (b.photo) { if (!/^[a-z]{2,12}$/.test(b.photo) || !fs.existsSync(path.join(PUBLIC, 'assets', c.style, b.photo + '_full.' + (c.style === 'anime' ? 'svg' : 'jpg')))) return { err: 'Неверное фото' }; c.photo = b.photo; }
  else if (b.spec && c.style === 'anime') { const sp = b.spec; for (const k of ['hair', 'eyes', 'skin', 'top', 'bottom', 'shoes']) if (!HEX.test(sp[k] || '')) return { err: 'Неверные цвета' }; if (!['long', 'wave', 'short', 'bob'].includes(sp.style)) return { err: 'Неверная причёска' }; c.spec = { hair: sp.hair, eyes: sp.eyes, skin: sp.skin, top: sp.top, bottom: sp.bottom, shoes: sp.shoes, style: sp.style }; }
  else return { err: 'Нет изображения' };
  return { c };
}
const pubView = c => ({ id: c.id, style: c.style, name: c.name, age: c.age, lang: c.lang, origin: c.origin, bio: c.bio, own: c.own, look: c.look, theme: c.theme, traits: c.traits, author: c.author, situation: c.situation, place: c.place, comm: c.comm, photo: c.photo, spec: c.spec, likes: c.likes || 0, created: c.created });
async function commRoute(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean); // api community [id] [action]
  if (req.method === 'GET' && parts.length === 2) {
    const u = url.searchParams; const q = (u.get('q') || '').toLowerCase().slice(0, 50), st = u.get('style'), sort = u.get('sort') || 'new';
    let l = community.filter(c => !c.hidden && (!st || c.style === st) && (!q || (c.name + ' ' + c.bio + ' ' + c.author).toLowerCase().includes(q)));
    l = sort === 'top' ? l.sort((a, b) => (b.likes || 0) - (a.likes || 0)) : l.sort((a, b) => b.created - a.created);
    return send(res, 200, { items: l.slice(0, 100).map(pubView), total: l.length });
  }
  if (req.method === 'POST' && parts.length === 2) {
    const ip = req.socket.remoteAddress || ''; const now = Date.now(); const ph = (global._pub = global._pub || new Map()); const arr = (ph.get(ip) || []).filter(t => now - t < 3600000);
    if (arr.length >= 5) return send(res, 429, { message: 'Не более 5 публикаций в час.' });
    let b; try { b = JSON.parse(await readBody(req, 20000)); } catch (e) { return send(res, 400, { message: 'Некорректный JSON' }); }
    const r = cleanChar(b); if (r.err) return send(res, 400, { message: r.err });
    if (community.length >= 2000) return send(res, 507, { message: 'Каталог переполнен.' });
    const tok = str(b.token, 64); if (tok.length < 16) return send(res, 400, { message: 'Нет токена' });
    const c = { ...r.c, id: 'o-' + now.toString(36) + Math.random().toString(36).slice(2, 6), created: now, likes: 0, reports: 0, voters: [], tok };
    community.push(c); arr.push(now); ph.set(ip, arr); saveComm(); return send(res, 200, { id: c.id });
  }
  if (req.method === 'POST' && parts.length === 4) {
    const c = community.find(x => x.id === parts[2]); if (!c) return send(res, 404, { message: 'Не найдено' });
    const ip = req.socket.remoteAddress || '';
    if (parts[3] === 'like') { c.voters = c.voters || []; if (!c.voters.includes(ip)) { c.voters.push(ip); c.likes = (c.likes || 0) + 1; saveComm(); } return send(res, 200, { likes: c.likes }); }
    if (parts[3] === 'report') { c.rep = c.rep || []; if (!c.rep.includes(ip)) { c.rep.push(ip); c.reports = c.rep.length; if (c.reports >= 3) c.hidden = true; saveComm(); } return send(res, 200, { ok: true }); }
  }
  if (req.method === 'DELETE' && parts.length === 3) { const i = community.findIndex(x => x.id === parts[2]); if (i < 0) return send(res, 404, { message: 'Не найдено' }); if (!community[i].tok || community[i].tok !== String(req.headers['x-token'] || '')) return send(res, 403, { message: 'Это не твоя публикация' }); community.splice(i, 1); saveComm(); return send(res, 200, { ok: true }); }
  send(res, 404, { message: 'Не найдено' });
}

function serveStatic(req, res) {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(PUBLIC, p));
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': path.basename(file) === 'sw.js' ? 'no-cache' : 'public, max-age=300' });
    res.end(buf);
  });
}

http.createServer(async (req, res) => {
  const ip = req.socket.remoteAddress || '';
  try {
    if (req.url.startsWith('/api/community')) { if (req.method !== 'GET' && req.method !== 'DELETE' && limited(ip)) return send(res, 429, { message: 'Слишком много запросов' }); return commRoute(req, res, new URL(req.url, 'http://x')); }
    if (req.url.startsWith('/api/health')) return send(res, 200, { ok: true, gemini: !!process.env.GEMINI_API_KEY, model: MODEL });
    if (req.url.startsWith('/api/chat') && req.method === 'POST') {
      if (limited(ip)) return send(res, 429, { error: 'rate_limit', message: 'Слишком много запросов. Подожди минуту.' });
      return chat(req, res);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    serveStatic(req, res);
  } catch (e) { send(res, 500, { error: 'server', message: 'Внутренняя ошибка' }); }
}).listen(PORT, () => console.log(`AI Character World: http://localhost:${PORT}  (Gemini: ${process.env.GEMINI_API_KEY ? 'ключ найден' : 'DEMO MODE, ключа нет'})`));
