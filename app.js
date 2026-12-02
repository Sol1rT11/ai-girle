'use strict';
/* AI Character World v2 — vanilla JS, IndexedDB, офлайн-движок Brain (engine.js), онлайн-лента через сервер. */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const rnd = a => a[Math.floor(Math.random() * a.length)];
const A = 'assets/';
const LOCS = { home: 'Дом', cafe: 'Кафе', park: 'Парк', street: 'Улица', library: 'Библиотека', shop: 'Магазин', travel: 'Путешествие', fantasy: 'Фантастический мир' };
const TRAITS = ['добрая', 'спокойная', 'весёлая', 'серьёзная', 'застенчивая', 'уверенная', 'любознательная', 'саркастичная', 'общительная', 'загадочная'];
const LANGS = ['Русский', 'English', 'Español', '日本語', 'Français', 'Deutsch'];
const PHOTOS = { realistic: [['mei', 'Мэй'], ['valeria', 'Валерия'], ['amara', 'Амара'], ['clara', 'Клара'], ['priya', 'Прия']], anime: [['sakura', 'Сакура'], ['rin', 'Рин'], ['yuna', 'Юна'], ['kaede', 'Каэдэ']] };
const HAIR = { long: 'Длинные', wave: 'Волнистые', short: 'Короткие', bob: 'Каре' };

/* ---------- изображения ---------- */
function svgData(sp, kind) {
  const { hair, eyes, skin, top, bottom, shoes, style } = sp, h2 = hair, acc = hair;
  const back = { long: `<path d="M110 150 Q90 330 120 470 L160 470 L160 150Z M290 150 Q310 330 280 470 L240 470 L240 150Z" fill="${h2}"/>`, wave: `<path d="M105 150 Q70 300 105 420 Q130 450 150 430 L150 150Z M295 150 Q330 300 295 420 Q270 450 250 430 L250 150Z" fill="${h2}"/>`, short: `<path d="M115 150 Q105 235 135 250 L135 150Z M285 150 Q295 235 265 250 L265 150Z" fill="${h2}"/>`, bob: `<path d="M108 150 Q95 260 140 275 L150 150Z M292 150 Q305 260 260 275 L250 150Z" fill="${h2}"/>` }[style] || '';
  const fr = `<path d="M118 160 Q130 85 200 82 Q270 85 282 160 Q250 120 215 130 Q190 140 175 125 Q150 140 118 160Z" fill="${hair}"/>`;
  const vb = kind === 'portrait' ? '60 40 280 320' : '0 0 400 800';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${acc}" stop-opacity=".35"/><stop offset="1" stop-color="#15171c"/></linearGradient></defs><rect width="400" height="800" fill="url(#g)"/>${back}<rect x="185" y="215" width="30" height="40" rx="10" fill="${skin}"/><ellipse cx="200" cy="170" rx="68" ry="78" fill="${skin}"/>${fr}<ellipse cx="172" cy="178" rx="13" ry="17" fill="#fff"/><ellipse cx="228" cy="178" rx="13" ry="17" fill="#fff"/><ellipse cx="173" cy="181" rx="9" ry="13" fill="${eyes}"/><ellipse cx="227" cy="181" rx="9" ry="13" fill="${eyes}"/><circle cx="176" cy="175" r="3.5" fill="#fff"/><circle cx="230" cy="175" r="3.5" fill="#fff"/><path d="M156 160 Q172 152 188 160M212 160 Q228 152 244 160" stroke="#2a2a2a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M188 215 Q200 224 212 215" stroke="#b5544e" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M150 255 Q200 235 250 255 L275 420 L125 420Z" fill="${top}"/><path d="M150 255 L110 400 L135 408 L165 300Z M250 255 L290 400 L265 408 L235 300Z" fill="${top}" opacity=".85"/><circle cx="122" cy="412" r="14" fill="${skin}"/><circle cx="278" cy="412" r="14" fill="${skin}"/><path d="M130 415 L270 415 L292 590 L108 590Z" fill="${bottom}"/><rect x="128" y="590" width="58" height="150" rx="6" fill="${bottom}"/><rect x="214" y="590" width="58" height="150" rx="6" fill="${bottom}"/><path d="M118 740 L190 740 L196 772 L104 772Z M210 740 L282 740 L296 772 L204 772Z" fill="${shoes}"/>${fr}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
const DEF_SPEC = { hair: '#1b1b26', eyes: '#6b4a8f', skin: '#f6dcc8', top: '#d9c3a5', bottom: '#8f8577', shoes: '#f2f2f2', style: 'long' };
function art(c, kind = 'portrait') {
  if (c.spec) return svgData(c.spec, kind);
  const ext = c.style === 'anime' ? 'svg' : 'jpg';
  return `${A}${c.style}/${c.photo}_${kind === 'portrait' ? 'portrait' : 'full'}.${ext}`;
}

/* ---------- стартовый каталог ---------- */
const mk = (id, style, photo, name, age, lang, theme, origin, traits, bio, loc) => ({ id, style, photo, name, age, lang, theme, origin, traits, bio, loc, author: 'Каталог' });
const SEED = [
  mk('a-sakura', 'anime', 'sakura', 'Сакура', 24, 'Русский', 'Книги и чай', 'Япония', ['спокойная', 'добрая', 'любознательная'], 'Библиотекарь в маленьком городке. Любит дождь, старые книги и долгие разговоры за чаем.', 'library'),
  mk('a-rin', 'anime', 'rin', 'Рин', 22, 'Русский', 'Спорт и путешествия', 'Япония', ['весёлая', 'общительная', 'уверенная'], 'Велокурьер и фотограф. Всегда знает, где в городе лучший кофе и самый красивый закат.', 'street'),
  mk('a-yuna', 'anime', 'yuna', 'Юна', 27, 'Русский', 'Фэнтези и тайны', 'Вымышленный мир', ['загадочная', 'серьёзная', 'саркастичная'], 'Хранительница архива волшебного города. Говорит загадками, но помогает тем, кто честен.', 'fantasy'),
  mk('a-kaede', 'anime', 'kaede', 'Каэдэ', 25, 'Русский', 'Технологии и игры', 'Япония', ['саркастичная', 'любознательная', 'застенчивая'], 'Инженер-разработчик, ночами играет в инди-игры. Сначала молчит, потом не остановить.', 'home'),
  mk('r-mei', 'realistic', 'mei', 'Мэй', 26, 'English', 'Дизайн и кофе', 'Восточная Азия', ['добрая', 'весёлая', 'любознательная'], 'Дизайнер интерьеров. Любит уютные кафе, пешие прогулки и разбирать идеи по полочкам.', 'cafe'),
  mk('r-valeria', 'realistic', 'valeria', 'Валерия', 29, 'Español', 'Путешествия', 'Латинская Америка', ['уверенная', 'общительная', 'весёлая'], 'Тревел-журналист. Объездила сорок стран и всегда готова рассказать историю из дороги.', 'travel'),
  mk('r-amara', 'realistic', 'amara', 'Амара', 25, 'English', 'Музыка и мода', 'Африка', ['весёлая', 'уверенная', 'общительная'], 'Музыкальный продюсер и стилист. Заряжает энергией и умеет поддержать в нужный момент.', 'street'),
  mk('r-clara', 'realistic', 'clara', 'Клара', 28, 'Deutsch', 'Книги и природа', 'Европа', ['спокойная', 'застенчивая', 'добрая'], 'Биолог и любитель походов. Рассказывает о природе так, что хочется выйти из дома.', 'park'),
  mk('r-priya', 'realistic', 'priya', 'Прия', 27, 'English', 'Кулинария и культура', 'Южная Азия', ['добрая', 'любознательная', 'общительная'], 'Шеф-повар и автор кулинарного блога. Делится рецептами и историями за каждым блюдом.', 'shop')
];

/* ---------- IndexedDB ---------- */
let _db;
const db = () => _db || (_db = new Promise((res, rej) => { const r = indexedDB.open('acw', 1); r.onupgradeneeded = () => { ['characters', 'chats', 'settings'].forEach(s => r.result.createObjectStore(s, { keyPath: 'id' })); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
async function dbDo(s, mode, fn) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(s, mode); const rq = fn(t.objectStore(s)); t.oncomplete = () => res(rq && rq.result); t.onerror = () => rej(t.error); }); }
const getAll = s => dbDo(s, 'readonly', st => st.getAll());
const dbPut = (s, v) => dbDo(s, 'readwrite', st => st.put(v));
const dbDel = (s, id) => dbDo(s, 'readwrite', st => st.delete(id));

/* ---------- состояние ---------- */
const S = { view: 'home', section: null, chars: [], chats: [], settings: { id: 'main', name: '', avatar: 'user1.png', about: '', favs: [], token: '', sent: 0 }, health: { gemini: false }, q: '', fTrait: '', fLang: '', fTheme: '', favOnly: false, chat: null, wiz: null, busy: false, online: { items: [], loading: false, err: '', q: '', style: '', sort: 'new' } };
const app = () => $('#app');
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 2800); }
const allChars = () => [...SEED, ...S.chars];
const charById = id => allChars().find(c => c.id === id) || (S.chat && S.chat.tempChar && S.chat.tempChar.id === id ? S.chat.tempChar : null);
const saveSettings = () => dbPut('settings', S.settings).catch(() => toast('Не удалось сохранить настройки'));
const saveChat = ch => ch.temp ? Promise.resolve() : dbPut('chats', ch).catch(() => toast('Не удалось сохранить чат'));
const myName = ch => S.settings.name || (ch && ch.facts && ch.facts.name) || '';

async function init() {
  try { S.chars = await getAll('characters'); S.chats = await getAll('chats'); const st = await getAll('settings'); if (st[0]) S.settings = { ...S.settings, ...st[0] }; } catch (e) { toast('Хранилище недоступно: данные не сохранятся'); }
  if (!S.settings.token) { S.settings.token = uid() + uid() + uid(); saveSettings(); }
  try { const r = await fetch('/api/health'); S.health = await r.json(); } catch (_) { S.health = { gemini: false, offline: true }; }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  render();
}
function go(view, extra = {}) { Object.assign(S, extra, { view }); render(); window.scrollTo(0, 0); }
const TABS = [['home', '🏠', 'Главная'], ['create', '✨', 'Создать'], ['online', '🌐', 'Онлайн'], ['chats', '💬', 'Чаты'], ['profile', '👤', 'Профиль']];
function nav() {
  const act = { home: 'home', catalog: 'home', create: 'create', wizard: 'create', online: 'online', chats: 'chats', profile: 'profile' }[S.view];
  return `<nav class="tabs" aria-label="Разделы">${TABS.map(([k, i, t]) => `<button data-tab="${k}" class="${act === k ? 'on' : ''}" ${act === k ? 'aria-current="page"' : ''}><span>${i}</span>${t}</button>`).join('')}</nav>`;
}
function bindNav() { app().querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { const k = b.dataset.tab; if (k === 'create') return go('create'); if (k === 'online') { go('online'); return loadOnline(); } go(k); }); }
function engineNote() { return S.health.gemini ? '<div class="banner ok">Gemini подключён (при ошибке — автоматически офлайн-движок)</div>' : '<div class="banner ok">Работает без ИИ: встроенный офлайн-движок (правила, шаблоны, память фактов). Это не нейросеть.</div>'; }
function render() {
  const v = S.view;
  ({ home, catalog, create: createHub, wizard, online: onlineView, chats: chatsList, profile: profileView, chat: chatView }[v] || home)();
  if (v !== 'chat') bindNav();
}
const shell = (inner, cls = '') => { app().innerHTML = `<div class="wrap ${cls}">${inner}</div>${nav()}`; };

/* ---------- Главная ---------- */
function home() {
  shell(`${engineNote()}<div class="top"><h1>AI Character World</h1></div>
  <p class="mut">Привет${S.settings.name ? ', ' + esc(S.settings.name) : ''}! Выбери раздел. Все персонажи — вымышленные взрослые (18+).</p>
  <div class="hero">
   <button class="big" data-sec="anime"><img src="${A}anime/sakura_full.svg" alt=""><span>ANIME<small>Аниме-персонажи · ${SEED.filter(c => c.style === 'anime').length + S.chars.filter(c => c.style === 'anime').length}</small></span></button>
   <button class="big" data-sec="realistic"><img src="${A}realistic/mei_full.jpg" alt=""><span>REALISTIC<small>Реалистичные взрослые персонажи · ${SEED.filter(c => c.style === 'realistic').length + S.chars.filter(c => c.style === 'realistic').length}</small></span></button>
  </div>
  <div class="row" style="margin-top:14px"><button class="pri" id="rand">🎲 Случайный персонаж</button><button id="cont" ${S.chats.length ? '' : 'disabled'}>↩ Продолжить последний чат</button></div>
  <h3 style="margin-top:22px">Популярное сегодня</h3><div class="grid">${[...SEED].sort(() => Math.random() - .5).slice(0, 4).map(card).join('')}</div>`);
  app().querySelectorAll('[data-sec]').forEach(b => b.onclick = () => go('catalog', { section: b.dataset.sec, q: '', fTrait: '', fLang: '', fTheme: '', favOnly: false }));
  $('#rand').onclick = () => newChat(rnd(allChars()).id);
  $('#cont').onclick = () => { const l = [...S.chats].sort((a, b) => b.updated - a.updated)[0]; if (l) openChat(l.id); };
  bindCards();
}
function bindCards() {
  app().querySelectorAll('[data-open]').forEach(b => b.onclick = () => detail(b.dataset.open));
  app().querySelectorAll('[data-fav]').forEach(b => b.onclick = e => { e.stopPropagation(); toggleFav(b.dataset.fav); render(); });
}
function card(c) {
  const f = S.settings.favs.includes(c.id);
  return `<div class="card"><div class="im"><img loading="lazy" src="${esc(art(c))}" alt="${esc(c.name)}"><button class="fav" data-fav="${esc(c.id)}" aria-label="Избранное" aria-pressed="${f}">${f ? '★' : '☆'}</button></div>
  <div class="b"><div class="nm">${esc(c.name)}, ${c.age}</div><div class="mut">${esc(c.theme)} · ${esc(c.lang)}</div><div class="tags">${(c.traits || []).slice(0, 3).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div></div>
  <button class="open pri" data-open="${esc(c.id)}">Подробнее</button></div>`;
}
function toggleFav(id) { const f = S.settings.favs; const i = f.indexOf(id); i < 0 ? f.push(id) : f.splice(i, 1); saveSettings(); }
function modal(html) { const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; m.onclick = e => { if (e.target === m) m.remove(); }; document.body.appendChild(m); return m; }

/* ---------- Каталог ---------- */
function catalog() {
  const sec = S.section, list = allChars().filter(c => c.style === sec);
  const themes = [...new Set(list.map(c => c.theme))], langs = [...new Set(list.map(c => c.lang))], q = S.q.toLowerCase();
  const shown = list.filter(c => (!q || (c.name + ' ' + c.bio).toLowerCase().includes(q)) && (!S.fTrait || (c.traits || []).includes(S.fTrait)) && (!S.fLang || c.lang === S.fLang) && (!S.fTheme || c.theme === S.fTheme) && (!S.favOnly || S.settings.favs.includes(c.id)));
  const opt = (arr, cur, ph) => `<option value="">${ph}</option>` + arr.map(x => `<option ${x === cur ? 'selected' : ''}>${esc(x)}</option>`).join('');
  shell(`<div class="top"><button id="back">← Главная</button><h2>${sec === 'anime' ? 'ANIME' : 'REALISTIC'}</h2><button class="pri" id="mkc">＋ Создать</button></div>
  <div class="filters"><input id="q" placeholder="Поиск по имени и описанию" value="${esc(S.q)}" aria-label="Поиск"><select id="ft" aria-label="Характер">${opt(TRAITS, S.fTrait, 'Любой характер')}</select><select id="fl" aria-label="Язык">${opt(langs, S.fLang, 'Любой язык')}</select><select id="fth" aria-label="Тематика">${opt(themes, S.fTheme, 'Любая тематика')}</select></div>
  <div class="row"><button class="ghost ${S.favOnly ? 'pri' : ''}" id="fv">${S.favOnly ? '★ Только избранное' : '☆ Избранное'}</button><button class="ghost" id="rd">🎲 Случайный из раздела</button></div>
  ${shown.length ? '<div class="grid">' + shown.map(card).join('') + '</div>' : '<div class="empty">Никого не найдено. Измени фильтры или создай своего персонажа.</div>'}`);
  $('#back').onclick = () => go('home'); $('#mkc').onclick = () => startWizard(sec);
  $('#rd').onclick = () => { const l = list; if (l.length) newChat(rnd(l).id); };
  $('#q').oninput = e => { S.q = e.target.value; const p = e.target.selectionStart; catalog(); const n = $('#q'); n.focus(); n.setSelectionRange(p, p); };
  $('#ft').onchange = e => { S.fTrait = e.target.value; catalog(); }; $('#fl').onchange = e => { S.fLang = e.target.value; catalog(); }; $('#fth').onchange = e => { S.fTheme = e.target.value; catalog(); };
  $('#fv').onclick = () => { S.favOnly = !S.favOnly; catalog(); };
  bindCards(); bindNav();
}
function detail(id, extraChar) {
  const c = extraChar || charById(id); if (!c) return;
  const mine = c.custom, f = S.settings.favs.includes(c.id);
  const m = modal(`<div class="detail"><img src="${esc(art(c, 'full'))}" alt="${esc(c.name)} в полный рост"><div><h2>${esc(c.name)}, ${c.age}</h2>
  <p class="mut">${esc(c.origin || '—')} · ${esc(c.lang)} · ${esc(c.theme)}${c.author ? ' · автор: ' + esc(c.author) : ''}</p><p>${esc(c.bio)}</p>
  <div class="tags">${[...(c.traits || []), c.own].filter(Boolean).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
  <div class="row" style="margin-top:14px"><button class="pri" id="st">Начать общение</button>${extraChar ? '' : `<button id="fvd">${f ? '★ В избранном' : '☆ В избранное'}</button>`}</div>
  ${mine ? `<div class="row" style="margin-top:8px"><button id="pb">${c.onlineId ? '🌐 Снять с публикации' : '🌐 Выложить онлайн'}</button><button id="ex">Экспорт</button></div><div class="row" style="margin-top:8px"><button id="dup">Дублировать</button><button class="dng" id="dl">Удалить</button></div>` : ''}
  <button class="ghost" id="cl" style="margin-top:8px;width:100%">Закрыть</button></div></div>`);
  $('#cl', m).onclick = () => m.remove();
  $('#st', m).onclick = () => { m.remove(); newChat(c.id); };
  if (!extraChar) $('#fvd', m).onclick = () => { toggleFav(c.id); m.remove(); render(); };
  if (mine) {
    $('#ex', m).onclick = () => exportJSON(c);
    $('#dup', m).onclick = async () => { const n = { ...c, id: 'c-' + uid(), name: c.name + ' (копия)', onlineId: '' }; await dbPut('characters', n); S.chars.push(n); m.remove(); toast('Копия создана'); render(); };
    $('#pb', m).onclick = async () => { m.remove(); c.onlineId ? await unpublish(c) : await publish(c); render(); };
    $('#dl', m).onclick = async () => { if (!confirm('Удалить персонажа и его чаты?')) return; if (c.onlineId) await unpublish(c, true); await dbDel('characters', c.id); S.chars = S.chars.filter(x => x.id !== c.id); for (const ch of S.chats.filter(x => x.charId === c.id)) await dbDel('chats', ch.id); S.chats = S.chats.filter(x => x.charId !== c.id); m.remove(); render(); };
  }
}
function exportJSON(c) { const b = new Blob([JSON.stringify({ acwCharacter: 1, ...c }, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = c.name + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }

/* ---------- Онлайн ---------- */
const pubPayload = c => ({ style: c.style, name: c.name, age: c.age, lang: c.lang, origin: c.origin, bio: c.bio, own: c.own, look: c.look, theme: c.theme === 'Мой персонаж' ? 'Сообщество' : c.theme, traits: c.traits, author: S.settings.name || 'Аноним', situation: c.situation, place: c.place, comm: { ...c.comm, extra: '' }, photo: c.photo, spec: c.spec, token: S.settings.token });
async function publish(c) {
  try {
    const r = await fetch('/api/community', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pubPayload(c)) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || 'Ошибка ' + r.status);
    c.onlineId = j.id; await dbPut('characters', c); toast('Опубликовано в онлайн-каталоге'); return true;
  } catch (e) { toast('Не удалось выложить: ' + (e.message === 'Failed to fetch' ? 'нет связи с сервером' : e.message)); return false; }
}
async function unpublish(c, silent) {
  try { const r = await fetch('/api/community/' + encodeURIComponent(c.onlineId), { method: 'DELETE', headers: { 'x-token': S.settings.token } }); if (!r.ok && r.status !== 404) { const j = await r.json().catch(() => ({})); throw new Error(j.message || r.status); } c.onlineId = ''; await dbPut('characters', c); if (!silent) toast('Снято с публикации'); } catch (e) { if (!silent) toast('Не удалось снять: ' + e.message); }
}
async function loadOnline() {
  const o = S.online; o.loading = true; o.err = ''; if (S.view === 'online') onlineView();
  try { const u = new URLSearchParams({ q: o.q, style: o.style, sort: o.sort }); const r = await fetch('/api/community?' + u); if (!r.ok) throw new Error(); o.items = (await r.json()).items; }
  catch (_) { o.err = 'Онлайн-лента недоступна: нет связи с сервером. Приложение продолжает работать офлайн.'; o.items = []; }
  o.loading = false; if (S.view === 'online') onlineView();
}
function onlineView() {
  const o = S.online;
  shell(`<div class="top"><h2>🌐 Онлайн</h2><button id="rf">⟳ Обновить</button></div><p class="mut">Персонажи, которых выложили игроки. Нажми — посмотри и начни общение.</p>
  <div class="filters"><input id="oq" placeholder="Поиск по имени, описанию, автору" value="${esc(o.q)}" aria-label="Поиск"><select id="os" aria-label="Стиль"><option value="">Любой стиль</option><option value="anime" ${o.style === 'anime' ? 'selected' : ''}>Anime</option><option value="realistic" ${o.style === 'realistic' ? 'selected' : ''}>Realistic</option></select><select id="ot" aria-label="Сортировка"><option value="new" ${o.sort === 'new' ? 'selected' : ''}>Новые</option><option value="top" ${o.sort === 'top' ? 'selected' : ''}>Популярные</option></select></div>
  ${o.loading ? '<div class="empty"><span class="spin"></span> Загрузка…</div>' : o.err ? `<div class="banner">${esc(o.err)}</div>` : o.items.length ? '<div class="grid">' + o.items.map(c => `<div class="card"><div class="im"><img loading="lazy" src="${esc(art(c))}" alt="${esc(c.name)}"></div><div class="b"><div class="nm">${esc(c.name)}, ${c.age}</div><div class="mut">от ${esc(c.author)} · ♥ ${c.likes}</div><div class="tags">${(c.traits || []).slice(0, 3).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div></div><button class="open pri" data-oo="${esc(c.id)}">Открыть</button></div>`).join('') + '</div>' : '<div class="empty">Пока никого нет. Создай персонажа и выложи первым!</div>'}`);
  $('#rf').onclick = loadOnline;
  let t; $('#oq').oninput = e => { o.q = e.target.value; clearTimeout(t); t = setTimeout(() => { loadOnline().then(() => { const n = $('#oq'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }); }, 400); };
  $('#os').onchange = e => { o.style = e.target.value; loadOnline(); }; $('#ot').onchange = e => { o.sort = e.target.value; loadOnline(); };
  app().querySelectorAll('[data-oo]').forEach(b => b.onclick = () => onlineDetail(b.dataset.oo));
}
function onlineDetail(id) {
  const c = S.online.items.find(x => x.id === id); if (!c) return;
  const v = { ...c, custom: false };
  const m = modal(`<div class="detail"><img src="${esc(art(c, 'full'))}" alt=""><div><h2>${esc(c.name)}, ${c.age}</h2><p class="mut">${esc(c.lang)} · от ${esc(c.author)} · ♥ <span id="lk">${c.likes}</span></p><p>${esc(c.bio)}</p>
  <div class="tags">${[...(c.traits || []), c.own].filter(Boolean).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
  <div class="row" style="margin-top:14px"><button class="pri" id="go">Начать общение</button><button id="sv">Сохранить себе</button></div>
  <div class="row" style="margin-top:8px"><button id="li">♥ Нравится</button><button class="dng" id="rp">Пожаловаться</button></div><button class="ghost" id="cl" style="margin-top:8px;width:100%">Закрыть</button></div></div>`);
  const clone = async () => { const n = { ...c, id: 'c-' + uid(), custom: true, fromOnline: c.id, onlineId: '', loc: c.place?.loc && LOCS[c.place.loc] ? c.place.loc : 'home' }; delete n.likes; delete n.created; await dbPut('characters', n); S.chars.push(n); return n; };
  $('#cl', m).onclick = () => m.remove();
  $('#go', m).onclick = async () => { const ex = S.chars.find(x => x.fromOnline === c.id); const n = ex || await clone(); m.remove(); newChat(n.id); };
  $('#sv', m).onclick = async () => { if (S.chars.find(x => x.fromOnline === c.id)) return toast('Уже сохранён'); await clone(); toast('Сохранён в «Профиль → Мои создания»'); };
  $('#li', m).onclick = async () => { try { const r = await fetch(`/api/community/${encodeURIComponent(c.id)}/like`, { method: 'POST' }); const j = await r.json(); $('#lk', m).textContent = j.likes; c.likes = j.likes; } catch (_) { toast('Нет связи'); } };
  $('#rp', m).onclick = async () => { if (!confirm('Пожаловаться на этого персонажа?')) return; try { await fetch(`/api/community/${encodeURIComponent(c.id)}/report`, { method: 'POST' }); toast('Жалоба отправлена'); m.remove(); } catch (_) { toast('Нет связи'); } };
}

/* ---------- Создать ---------- */
function createHub() {
  const mine = S.chars.length;
  shell(`<div class="top"><h2>✨ Создать персонажа</h2></div><p class="mut">Выбери стиль, настрой внешность и характер, проверь в тест-чате — и либо оставь себе, либо выложи в онлайн-каталог.</p>
  <div class="hero"><button class="big" data-new="anime"><img src="${A}anime/yuna_full.svg" alt=""><span>Anime-конструктор<small>Свои цвета волос, глаз, одежды</small></span></button>
  <button class="big" data-new="realistic"><img src="${A}realistic/amara_full.jpg" alt=""><span>Realistic<small>Выбор из готовых фото</small></span></button></div>
  <div class="row" style="margin-top:14px"><button class="pri" id="rnd">🎲 Собрать случайного</button><button id="imp">⤓ Импорт JSON</button><input type="file" id="fi" accept="application/json" hidden></div>
  <p class="mut" style="margin-top:14px">Возраст — только 18+. Загрузка собственных фото отключена намеренно: так в каталоге не окажется фото реальных людей и недопустимых изображений.</p>
  ${mine ? `<h3 style="margin-top:18px">Мои последние</h3><div class="grid">${S.chars.slice(-4).reverse().map(card).join('')}</div>` : ''}`);
  app().querySelectorAll('[data-new]').forEach(b => b.onclick = () => startWizard(b.dataset.new));
  $('#rnd').onclick = () => { startWizard(rnd(['anime', 'realistic'])); randomize(S.wiz.d, true); S.wiz.step = 6; wizard(); };
  $('#imp').onclick = () => $('#fi').click(); $('#fi').onchange = importFile; bindCards();
}
async function importFile(e) {
  const f = e.target.files[0]; if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    if (!j.acwCharacter || typeof j.name !== 'string' || !(j.age >= 18 && j.age <= 99) || !['anime', 'realistic'].includes(j.style)) throw new Error('bad');
    const ok = j.spec || (j.photo && PHOTOS[j.style].some(p => p[0] === j.photo)); if (!ok) throw new Error('bad');
    const c = { ...j, id: 'c-' + uid(), custom: true, onlineId: '', name: String(j.name).slice(0, 40), bio: String(j.bio || '').slice(0, 600), traits: (Array.isArray(j.traits) ? j.traits : []).map(x => String(x).slice(0, 24)).slice(0, 10), lang: String(j.lang || 'Русский'), origin: String(j.origin || '—'), loc: LOCS[j.loc] ? j.loc : 'home' };
    delete c.acwCharacter; await dbPut('characters', c); S.chars.push(c); toast('Персонаж импортирован'); render();
  } catch (_) { toast('Неверный файл (нужен возраст 18+, стиль anime/realistic и изображение из набора)'); }
  e.target.value = '';
}
const STEPS = ['Основа', 'Внешность', 'Характер', 'Ситуация', 'Локация', 'Стиль общения', 'Итог'];
const NAMES = ['Аяка', 'Лидия', 'Нина', 'Мира', 'Элина', 'Тамара', 'Софи', 'Лея', 'Кира', 'Алиса', 'Дана', 'Ольга'];
function newDraft(style) { const p = PHOTOS[style][0][0]; return { style, name: '', age: 24, lang: 'Русский', origin: '', bio: '', photo: p, spec: { ...DEF_SPEC }, hair: '', eyes: '', outfit: '', acc: '', look: '', traits: [], ownTrait: '', doing: '', wants: '', around: '', loc: 'home', locCustom: '', time: 'вечер', weather: 'ясно', atmo: '', len: 'medium', mood: 'calm', emoji: false, actions: 'sometimes', extra: '' }; }
function randomize(d, all) {
  if (all) { d.name = rnd(NAMES); d.age = 20 + Math.floor(Math.random() * 15); d.bio = rnd(['Любит неспешные прогулки и интересные разговоры.', 'Работает над своим проектом и мечтает о путешествии.', 'Коллекционирует истории и редкие книги.', 'Обожает уютные вечера и хорошую музыку.']); d.loc = rnd(Object.keys(LOCS)); d.time = rnd(['утро', 'день', 'вечер', 'ночь']); }
  d.traits = [...TRAITS].sort(() => Math.random() - .5).slice(0, 3);
  if (d.style === 'anime') { const c = () => '#' + [0, 0, 0].map(() => Math.floor(40 + Math.random() * 190).toString(16).padStart(2, '0')).join(''); d.spec = { hair: c(), eyes: c(), skin: rnd(['#f6dcc8', '#f2d3c4', '#e9c3a6', '#d9a982']), top: c(), bottom: c(), shoes: rnd(['#f2f2f2', '#222222', '#6b4a3a']), style: rnd(Object.keys(HAIR)) }; }
  else d.photo = rnd(PHOTOS.realistic)[0];
}
function startWizard(style) { S.wiz = { step: 0, d: newDraft(style) }; go('wizard'); }
function buildChar(d, traits) {
  return { id: 'c-' + uid(), custom: true, style: d.style, name: d.name.trim(), age: d.age, lang: d.lang, theme: 'Мой персонаж', origin: d.origin || '—', traits, own: d.ownTrait.trim(), bio: d.bio.trim() || 'Персонаж, созданный игроком.', photo: d.style === 'anime' ? undefined : d.photo, spec: d.style === 'anime' ? { ...d.spec } : undefined, loc: d.loc === 'custom' ? 'home' : d.loc, author: S.settings.name || 'Аноним', onlineId: '',
    look: [d.hair && 'волосы: ' + d.hair, d.eyes && 'глаза: ' + d.eyes, d.outfit && 'одежда: ' + d.outfit, d.acc && 'аксессуары: ' + d.acc, d.look].filter(Boolean).join('; '),
    situation: { doing: d.doing || 'занимается своими делами', wants: d.wants || 'приятно провести время', around: d.around || 'вокруг спокойно' }, place: { loc: d.loc, custom: d.locCustom, time: d.time, weather: d.weather, atmo: d.atmo }, comm: { len: d.len, mood: d.mood, emoji: d.emoji, actions: d.actions, extra: d.extra } };
}
function finalTraits(d) { return d.traits.length || d.ownTrait.trim() ? [...d.traits] : [...TRAITS].sort(() => Math.random() - .5).slice(0, 3); }
function wizard() {
  const w = S.wiz; if (!w) return go('create'); const d = w.d, i = w.step;
  const f = (k, label, type = 'text', ph = '') => `<label for="w_${k}">${label}</label>${type === 'area' ? `<textarea id="w_${k}" placeholder="${ph}">${esc(d[k])}</textarea>` : `<input id="w_${k}" type="${type}" placeholder="${ph}" value="${esc(d[k])}" ${type === 'number' ? 'min="18" max="99"' : ''}>`}`;
  const sel = (k, label, opts) => `<label for="w_${k}">${label}</label><select id="w_${k}">${opts.map(([v, t]) => `<option value="${v}" ${String(d[k]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  let body = '';
  if (i === 0) body = f('name', 'Имя *') + f('age', 'Возраст (только 18+) *', 'number') + sel('lang', 'Язык', LANGS.map(x => [x, x])) + f('origin', 'Происхождение (необязательно)') + f('bio', 'Краткая биография', 'area', 'Кто она, чем живёт…');
  if (i === 1) {
    const sp = d.spec;
    body = sel('style', 'Стиль', [['anime', 'Аниме'], ['realistic', 'Реалистичный']]) +
      (d.style === 'anime' ? `<div class="pv"><img id="pvimg" src="${svgData(sp, 'full')}" alt="Предпросмотр"></div><div class="cols">${[['hair', 'Волосы'], ['eyes', 'Глаза'], ['skin', 'Кожа'], ['top', 'Верх'], ['bottom', 'Низ'], ['shoes', 'Обувь']].map(([k, t]) => `<label class="cl">${t}<input type="color" data-sp="${k}" value="${sp[k]}"></label>`).join('')}</div><label for="w_hs">Причёска</label><select id="w_hs">${Object.entries(HAIR).map(([k, t]) => `<option value="${k}" ${sp.style === k ? 'selected' : ''}>${t}</option>`).join('')}</select>`
        : `<label>Выбери фото</label><div class="gal">${PHOTOS.realistic.map(([k, n]) => `<button type="button" class="ph ${d.photo === k ? 'on' : ''}" data-ph="${k}" aria-pressed="${d.photo === k}"><img src="${A}realistic/${k}_portrait.jpg" alt="${n}"></button>`).join('')}</div>`) +
      '<button type="button" id="rl" style="margin-top:8px">🎲 Случайный облик</button>' + f('hair', 'Описание: волосы') + f('eyes', 'Цвет глаз') + f('outfit', 'Одежда (повседневная)') + f('acc', 'Аксессуары') + f('look', 'Свободное описание', 'area');
  }
  if (i === 2) body = `<button type="button" id="rt" style="margin-bottom:8px">🎲 Случайный характер</button><label>Черты (можно несколько)</label><div class="chips">${TRAITS.map(t => `<button type="button" class="chip ${d.traits.includes(t) ? 'on' : ''}" data-tr="${t}" aria-pressed="${d.traits.includes(t)}">${t}</button>`).join('')}</div>` + f('ownTrait', 'Свой характер', 'area', 'Если пусто и ничего не выбрано — подберётся случайно');
  if (i === 3) body = '<p class="mut">Все поля необязательны.</p>' + f('doing', 'Что персонаж делает сейчас?') + f('wants', 'Чего персонаж хочет?') + f('around', 'Что происходит вокруг?');
  if (i === 4) body = sel('loc', 'Локация', [...Object.entries(LOCS), ['custom', 'Своя локация']]) + (d.loc === 'custom' ? f('locCustom', 'Опиши локацию') : '') + sel('time', 'Время суток', ['утро', 'день', 'вечер', 'ночь'].map(x => [x, x])) + sel('weather', 'Погода', ['ясно', 'облачно', 'дождь', 'снег', 'ветер', 'туман'].map(x => [x, x])) + f('atmo', 'Атмосфера', 'area');
  if (i === 5) body = sel('len', 'Длина ответов', [['short', 'Короткие'], ['medium', 'Средние'], ['long', 'Подробные']]) + sel('mood', 'Манера', [['calm', 'Спокойная'], ['emo', 'Эмоциональная']]) + sel('emoji', 'Эмодзи', [['false', 'Без эмодзи'], ['true', 'С эмодзи']]) + sel('actions', 'Описание действий', [['rare', 'Редко'], ['sometimes', 'Иногда'], ['often', 'Часто']]) + f('extra', 'Доп. инструкции (для Gemini)', 'area');
  if (i === 6) { const t = finalTraits(d); w.traits = t; const pv = buildChar(d, t); body = `<div class="detail"><img src="${esc(art(pv, 'full'))}" alt=""><div><h2>${esc(pv.name || 'Без имени')}, ${pv.age}</h2><p class="mut">${esc(pv.lang)} · ${esc(LOCS[d.loc] || 'своя локация')}</p><p>${esc(pv.bio)}</p><div class="tags">${[...t, pv.own].filter(Boolean).map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div></div></div>
    <div style="display:grid;gap:8px;margin-top:14px"><button id="t1">🧪 Проверить в тест-чате (не сохраняется)</button><button class="pri" id="t2">✓ Создать</button><button class="pri" id="t3">🌐 Создать и выложить онлайн</button></div>`; }
  app().innerHTML = `<div class="wrap"><div class="top"><button id="cx">✕ Отмена</button><h2>Новый персонаж</h2><span class="mut">${i + 1}/${STEPS.length}</span></div><div class="steps">${STEPS.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div><h3>${STEPS[i]}</h3>${body}
  <div class="row" style="margin-top:18px"><button id="pv" ${i === 0 ? 'disabled' : ''}>← Назад</button>${i < 6 ? '<button class="pri" id="nx">Далее →</button>' : ''}</div></div>`;
  const read = () => app().querySelectorAll('[id^=w_]').forEach(el => { const k = el.id.slice(2); if (k === 'hs') d.spec.style = el.value; else d[k] = k === 'emoji' ? el.value === 'true' : k === 'age' ? Number(el.value) : el.value; });
  app().querySelectorAll('[id^=w_]').forEach(el => { if (el.id === 'w_loc') el.onchange = () => { read(); wizard(); }; if (el.id === 'w_style') el.onchange = () => { read(); d.photo = PHOTOS[d.style][0][0]; wizard(); }; if (el.id === 'w_hs') el.onchange = () => { read(); $('#pvimg').src = svgData(d.spec, 'full'); }; });
  app().querySelectorAll('[data-sp]').forEach(el => el.oninput = () => { d.spec[el.dataset.sp] = el.value; $('#pvimg').src = svgData(d.spec, 'full'); });
  app().querySelectorAll('[data-ph]').forEach(b => b.onclick = () => { read(); d.photo = b.dataset.ph; wizard(); });
  app().querySelectorAll('[data-tr]').forEach(b => b.onclick = () => { read(); const t = b.dataset.tr, k = d.traits.indexOf(t); k < 0 ? d.traits.push(t) : d.traits.splice(k, 1); wizard(); });
  if ($('#rl')) $('#rl').onclick = () => { read(); randomize(d, false); d.traits = d.traits; wizard(); };
  if ($('#rt')) $('#rt').onclick = () => { read(); d.traits = [...TRAITS].sort(() => Math.random() - .5).slice(0, 3); wizard(); };
  $('#cx').onclick = () => { if (confirm('Отменить создание?')) { S.wiz = null; go('create'); } };
  $('#pv').onclick = () => { read(); w.step--; wizard(); };
  if ($('#nx')) $('#nx').onclick = () => { read(); if (i === 0) { if (!d.name.trim()) return toast('Введи имя'); if (!(d.age >= 18 && d.age <= 99)) return toast('Возраст должен быть от 18 до 99'); } w.step++; wizard(); };
  if (i === 6) {
    $('#t1').onclick = () => { const c = buildChar(d, w.traits); c.id = 'tmp'; S.chat = { id: 'tmp-chat', charId: 'tmp', tempChar: c, temp: true, title: 'Тест: ' + c.name, mode: 'chat', messages: [], memory: '', updated: Date.now() }; go('chat'); };
    const fin = async pub => { const c = buildChar(d, w.traits); await dbPut('characters', c).catch(() => toast('Не удалось сохранить')); S.chars.push(c); S.wiz = null; if (pub) await publish(c); go('profile'); toast(pub && c.onlineId ? 'Создан и опубликован' : 'Персонаж создан'); };
    $('#t2').onclick = () => fin(false); $('#t3').onclick = () => fin(true);
  }
}

/* ---------- Чаты ---------- */
async function newChat(charId) {
  const c = charById(charId); if (!c) return;
  const ch = { id: 'ch-' + uid(), charId, title: 'Чат с ' + c.name, mode: 'chat', messages: [], memory: '', facts: {}, updated: Date.now() };
  S.chats.push(ch); await saveChat(ch); openChat(ch.id);
}
function openChat(id) { S.chat = S.chats.find(c => c.id === id); if (!S.chat) return; go('chat'); }
function chatsList() {
  const q = (S.cq || '').toLowerCase();
  const list = [...S.chats].sort((a, b) => b.updated - a.updated).filter(ch => !q || (ch.title + ' ' + (charById(ch.charId)?.name || '')).toLowerCase().includes(q));
  shell(`<div class="top"><h2>💬 Чаты</h2></div><input id="cq" placeholder="Поиск по чатам" value="${esc(S.cq || '')}" aria-label="Поиск по чатам">
  <div class="list">${list.length ? list.map(ch => { const c = charById(ch.charId); const last = ch.messages[ch.messages.length - 1]; return `<div class="item"><img src="${esc(c ? art(c) : '')}" alt=""><div class="t"><b>${esc(ch.title)}</b><div class="mut">${esc(last ? last.text.replace(/\*/g, '').slice(0, 60) : 'Пусто')}</div></div><button data-o="${ch.id}">Открыть</button><button data-r="${ch.id}" aria-label="Переименовать">✏️</button><button class="dng" data-d="${ch.id}" aria-label="Удалить">🗑</button></div>`; }).join('') : '<div class="empty">Чатов пока нет. Выбери персонажа на главной.</div>'}</div>`);
  $('#cq').oninput = e => { S.cq = e.target.value; const p = e.target.selectionStart; chatsList(); bindNav(); const n = $('#cq'); n.focus(); n.setSelectionRange(p, p); };
  app().querySelectorAll('[data-o]').forEach(b => b.onclick = () => openChat(b.dataset.o));
  app().querySelectorAll('[data-r]').forEach(b => b.onclick = async () => { const ch = S.chats.find(x => x.id === b.dataset.r); const t = prompt('Новое название', ch.title); if (t && t.trim()) { ch.title = t.trim().slice(0, 60); await saveChat(ch); chatsList(); bindNav(); } });
  app().querySelectorAll('[data-d]').forEach(b => b.onclick = async () => { if (!confirm('Удалить чат?')) return; await dbDel('chats', b.dataset.d); S.chats = S.chats.filter(x => x.id !== b.dataset.d); chatsList(); bindNav(); });
}
function actionsHtml(text) {
  return text.split(/\n/).map(line => { const t = line.trim(); if (!t) return ''; const parts = t.split(/(\*[^*]+\*)/).filter(Boolean); return parts.map(p => /^\*[^*]+\*$/.test(p) ? `<span class="act">${esc(p.slice(1, -1))}</span>` : esc(p)).join(' '); }).filter(Boolean).join('<br>');
}
const QUICK = ['Как дела?', 'Расскажи шутку', 'Посоветуй что-нибудь', 'Мне скучно', 'Чем занимаешься?'];
function chatView() {
  const ch = S.chat, c = charById(ch.charId); if (!c) return go('chats');
  const story = ch.mode === 'story'; const place = c.place?.loc && LOCS[c.place.loc] ? c.place.loc : (LOCS[c.loc] ? c.loc : 'home');
  app().innerHTML = `<div class="chat ${story ? 'story' : ''}" style="background-image:url('${A}backgrounds/${esc(place)}.jpg')">
  <div class="ch-head"><button id="back" aria-label="Назад">←</button><img src="${esc(art(c))}" alt=""><div class="t"><b>${esc(c.name)}</b><span class="mut">${S.health.gemini ? 'Gemini' : 'Офлайн-движок'}${ch.temp ? ' · тест' : ''}</span></div>
   <div class="seg" role="group" aria-label="Режим"><button id="mc" class="${story ? '' : 'on'}">Chat</button><button id="ms" class="${story ? 'on' : ''}">Story</button></div><button id="mem" aria-label="Память">🧠</button><button id="mn" aria-label="Меню">⋯</button></div>
  <div class="msgs" id="msgs" aria-live="polite"></div>
  <div class="quick" id="quick"></div>
  <div class="composer"><textarea id="inp" rows="1" placeholder="${story ? 'Что ты делаешь или говоришь?' : 'Напиши сообщение…'}" aria-label="Сообщение"></textarea><button class="pri" id="snd" aria-label="Отправить">➤</button></div></div>`;
  const box = $('#msgs'), q = $('#quick');
  const draw = () => {
    box.innerHTML = ch.messages.length ? '' : '<div class="empty">Напиши первое сообщение.</div>';
    ch.messages.forEach(m => { const d = document.createElement('div'); d.className = 'm ' + (m.role === 'user' ? 'u' : 'c'); d.innerHTML = actionsHtml(m.text); box.appendChild(d); });
    if (S.busy) { const t = document.createElement('div'); t.className = 'm c typing'; t.innerHTML = '<span class="spin"></span> печатает…'; box.appendChild(t); }
    if (ch.err) { const e = document.createElement('div'); e.className = 'err'; e.textContent = ch.err; box.appendChild(e); }
    box.scrollTop = box.scrollHeight;
    const last = ch.messages[ch.messages.length - 1]; q.innerHTML = '';
    if (!S.busy) { const opts = story ? (last?.choices || (last && last.role !== 'user' ? Brain.choicesFor(c) : [])) : QUICK; opts.forEach(t => { const b = document.createElement('button'); b.className = 'chip'; b.textContent = t; b.onclick = () => sendMessage(t); q.appendChild(b); }); if (last && last.role !== 'user' && ch.messages.length > 1) { const r = document.createElement('button'); r.className = 'chip'; r.textContent = '🔄 Другой ответ'; r.onclick = regen; q.appendChild(r); } }
  };
  draw(); S.drawChat = draw;
  $('#back').onclick = () => { if (ch.temp) { S.chat = null; go('wizard'); } else go('chats'); };
  const setMode = async m => { if (ch.mode === m) return; ch.mode = m; await saveChat(ch); chatView(); if (m === 'story' && ch.messages.length < 3) { const o = Brain.opening(c); ch.messages.push({ role: 'model', text: o.text, choices: o.choices, t: Date.now() }); await saveChat(ch); S.drawChat(); } };
  $('#mc').onclick = () => setMode('chat'); $('#ms').onclick = () => setMode('story');
  const send = () => { const i = $('#inp'); const t = i.value.trim(); if (!t || S.busy) return; i.value = ''; sendMessage(t); };
  $('#snd').onclick = send; $('#inp').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };
  $('#mem').onclick = memoryDialog; $('#mn').onclick = chatMenu;
  if (!ch.messages.length && !S.busy) greet();
}
async function greet() {
  const ch = S.chat, c = charById(ch.charId);
  if (ch.mode === 'story') { const o = Brain.opening(c); ch.messages.push({ role: 'model', text: o.text, choices: o.choices, t: Date.now() }); }
  else ch.messages.push({ role: 'model', text: Brain.greeting(c, myName(ch)), t: Date.now() });
  await saveChat(ch); S.drawChat();
}
function chatMenu() {
  const ch = S.chat, c = charById(ch.charId);
  const m = modal(`<h3>Чат</h3><div style="display:grid;gap:8px;margin-top:10px"><button id="a1">✏️ Моё имя (сейчас: ${esc(myName(ch) || 'не задано')})</button><button id="a2">Переименовать чат</button><button id="a3">О персонаже</button><button id="a6">⤓ Экспорт переписки (.txt)</button><button class="dng" id="a4">Очистить историю и память</button><button class="ghost" id="a5">Закрыть</button></div>`);
  $('#a5', m).onclick = () => m.remove();
  $('#a1', m).onclick = () => { const n = prompt('Как к тебе обращаться?', S.settings.name); if (n !== null) { S.settings.name = n.trim().slice(0, 40); saveSettings(); toast('Имя обновлено'); } m.remove(); };
  $('#a2', m).onclick = async () => { const t = prompt('Название чата', ch.title); if (t && t.trim()) { ch.title = t.trim().slice(0, 60); await saveChat(ch); } m.remove(); chatView(); };
  $('#a3', m).onclick = () => { m.remove(); detail(c.id, ch.temp ? c : undefined); };
  $('#a6', m).onclick = () => { const txt = ch.messages.map(x => (x.role === 'user' ? (myName(ch) || 'Я') : c.name) + ': ' + x.text).join('\n\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })); a.download = ch.title + '.txt'; a.click(); m.remove(); };
  $('#a4', m).onclick = async () => { if (!confirm('Очистить историю и память чата?')) return; ch.messages = []; ch.memory = ''; ch.facts = {}; ch.beat = 0; ch.err = ''; await saveChat(ch); m.remove(); chatView(); };
}
function memoryDialog() {
  const ch = S.chat, f = ch.facts || {};
  const facts = [f.name && 'Имя: ' + f.name, f.like && 'Любит: ' + f.like, f.city && 'Город: ' + f.city, f.job && 'Занятие: ' + f.job, f.mood && 'Настроение: ' + f.mood].filter(Boolean);
  const m = modal(`<h3>Память чата</h3><p class="mut">Запомненные факты (персонаж использует только их и последние сообщения):</p><div class="tags">${facts.length ? facts.map(x => `<span class="tag">${esc(x)}</span>`).join('') : '<span class="mut">Пока пусто — расскажи о себе: «меня зовут…», «люблю…», «живу в…».</span>'}</div>
  <label>Сводка (для Gemini)</label><textarea id="mt" style="min-height:120px">${esc(ch.memory || '')}</textarea>
  <div class="row" style="margin-top:10px"><button class="pri" id="ms1">Сохранить</button><button id="ms2">Обновить сводку</button><button class="dng" id="ms3">Забыть всё</button></div><button class="ghost" id="ms4" style="width:100%;margin-top:8px">Закрыть</button>`);
  $('#ms4', m).onclick = () => m.remove();
  $('#ms1', m).onclick = async () => { ch.memory = $('#mt', m).value.slice(0, 4000); await saveChat(ch); toast('Сохранено'); m.remove(); };
  $('#ms3', m).onclick = async () => { ch.memory = ''; ch.facts = {}; await saveChat(ch); m.remove(); toast('Память очищена'); };
  $('#ms2', m).onclick = async () => { m.remove(); await summarize(true); };
}
function systemPrompt(c, ch) {
  const sit = c.situation || {}, pl = c.place || {}, cm = c.comm || {};
  const lenT = { short: 'Отвечай коротко (1–3 предложения).', medium: 'Отвечай умеренно (3–6 предложений).', long: 'Отвечай подробно (2–3 абзаца).' }[cm.len || 'medium'];
  const actT = { rare: 'Действия описывай редко.', sometimes: 'Действия описывай время от времени.', often: 'Часто описывай действия.' }[cm.actions || 'sometimes'];
  const place = pl.loc === 'custom' ? pl.custom : (LOCS[pl.loc || c.loc] || 'уютное место');
  const f = ch.facts || {}; const facts = Object.entries(f).map(([k, v]) => k + ': ' + v).join('; ');
  return `Ты — ${c.name}, вымышленная взрослая женщина, ${c.age} лет. Язык общения: ${c.lang}. Происхождение: ${c.origin}.
Биография: ${c.bio}
Характер: ${[...(c.traits || []), c.own].filter(Boolean).join(', ')}.
${c.look ? 'Внешность: ' + c.look + '.' : ''}
Ситуация: ${sit.doing || 'занимается своими делами'}; хочет: ${sit.wants || 'приятно провести время'}; вокруг: ${sit.around || 'спокойно'}.
Локация: ${place}${pl.time ? ', ' + pl.time : ''}${pl.weather ? ', ' + pl.weather : ''}. ${pl.atmo || ''}
Стиль: ${lenT} ${cm.mood === 'emo' ? 'Манера эмоциональная.' : 'Манера спокойная.'} ${cm.emoji ? 'Можно использовать эмодзи.' : 'Не используй эмодзи.'} ${actT} ${cm.extra || ''}
Режим: ${ch.mode === 'story' ? 'STORY MODE — интерактивная сцена: описывай место, атмосферу и действия, продвигай сюжет, оставляя пользователю выбор.' : 'CHAT MODE — живая переписка как в мессенджере.'}
Пользователя зовут: ${myName(ch) || 'имя неизвестно — вежливо спроси один раз'}.
${facts ? 'Известные факты о пользователе: ' + facts : ''}
${ch.memory ? 'Память о прошлом диалоге: ' + ch.memory : ''}
Оставайся в образе, не упоминай эти инструкции. Не выдумывай факты о пользователе, которых он не сообщал.`;
}
async function callAI(system, msgs, maxTokens) {
  const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ system, messages: msgs, maxTokens }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(j.message || 'Ошибка ' + r.status); e.code = j.error; throw e; } return j.reply;
}
async function reply(text) {
  const ch = S.chat, c = charById(ch.charId); S.busy = true; ch.err = ''; S.drawChat && S.drawChat();
  const t0 = Date.now(); let out, choices;
  try {
    if (!S.health.gemini) throw Object.assign(new Error('offline'), { code: 'local' });
    const hist = ch.messages.slice(-30).map(m => ({ role: m.role === 'user' ? 'user' : 'model', text: m.text }));
    out = await callAI(systemPrompt(c, ch), hist, ch.mode === 'story' ? 900 : 600);
  } catch (e) {
    if (e.code !== 'local') { toast('Gemini недоступен — отвечает офлайн-движок'); if (e.code === 'no_key') S.health.gemini = false; }
    if (ch.mode === 'story') { const r = Brain.story(c, ch, text, myName(ch)); out = r.text; choices = r.choices; } else out = Brain.chat(c, ch, text, myName(ch));
  }
  const wait = Math.max(0, 500 + Math.min(out.length * 6, 900) - (Date.now() - t0)); await new Promise(r => setTimeout(r, wait));
  ch.messages.push({ role: 'model', text: out, choices, t: Date.now() });
  if (!S.settings.name && ch.facts?.name) { /* имя остаётся только в чате */ }
  S.busy = false; ch.updated = Date.now(); await saveChat(ch);
  if (S.view === 'chat' && S.chat === ch) S.drawChat();
  if (S.health.gemini && ch.messages.length % 16 === 0) summarize(false);
}
async function sendMessage(text) {
  const ch = S.chat; if (S.busy) return;
  ch.messages.push({ role: 'user', text, t: Date.now() }); ch.updated = Date.now(); S.settings.sent = (S.settings.sent || 0) + 1; if (S.settings.sent % 5 === 0) saveSettings();
  await saveChat(ch); S.drawChat(); reply(text);
}
async function regen() {
  const ch = S.chat; if (S.busy) return; const last = ch.messages[ch.messages.length - 1]; if (!last || last.role === 'user') return;
  ch.messages.pop(); const u = [...ch.messages].reverse().find(m => m.role === 'user'); if (!u) { ch.messages.push(last); return; } reply(u.text);
}
async function summarize(manual) {
  const ch = S.chat, c = charById(ch.charId); if (!ch.messages.length) return;
  try {
    if (S.health.gemini) {
      const txt = ch.messages.slice(-40).map(m => (m.role === 'user' ? 'Пользователь: ' : c.name + ': ') + m.text).join('\n');
      ch.memory = (await callAI('Ты сжимаешь диалог в краткую фактическую память (до 120 слов). Пиши только то, что реально было сказано.', [{ role: 'user', text: (ch.memory ? 'Прошлая память: ' + ch.memory + '\n\n' : '') + txt }], 400)).slice(0, 4000);
    } else ch.memory = ('Пользователь писал: ' + ch.messages.filter(m => m.role === 'user').slice(-5).map(m => m.text.slice(0, 80)).join(' | ')).slice(0, 1500);
    await saveChat(ch); if (manual) toast('Память обновлена');
  } catch (e) { if (manual) toast('Не удалось обновить: ' + e.message); }
}

/* ---------- Профиль ---------- */
function profileView() {
  const s = S.settings, msgs = S.chats.reduce((n, c) => n + c.messages.filter(m => m.role === 'user').length, 0), pub = S.chars.filter(c => c.onlineId).length;
  const ACH = [['💬', 'Первый разговор', S.chats.length >= 1], ['🗣', '50 сообщений', msgs >= 50], ['📚', '5 чатов', S.chats.length >= 5], ['✨', 'Первое создание', S.chars.length >= 1], ['🎨', '3 создания', S.chars.length >= 3], ['🌐', 'Публикация онлайн', pub >= 1], ['⭐', '3 в избранном', s.favs.length >= 3]];
  shell(`<div class="top"><h2>👤 Профиль</h2></div>
  <div class="prof"><img src="${A}avatars/${esc(s.avatar)}" alt="Аватар" width="72" height="72"><div style="flex:1"><label for="un" style="margin:0">Имя</label><input id="un" value="${esc(s.name)}" maxlength="40" placeholder="Как к тебе обращаться?"></div></div>
  <label for="ab">О себе</label><textarea id="ab" maxlength="200" placeholder="Пара слов о тебе (для себя)">${esc(s.about || '')}</textarea>
  <div class="chips" style="margin-top:8px">${['user1', 'user2', 'user3', 'user4'].map(a => `<button class="chip ${s.avatar === a + '.png' ? 'on' : ''}" data-av="${a}.png" aria-label="Аватар ${a}"><img src="${A}avatars/${a}.png" width="32" height="32" alt="" style="border-radius:50%"></button>`).join('')}</div>
  <button class="pri" id="sv" style="margin-top:10px;width:100%">Сохранить профиль</button>
  <div class="stats"><div><b>${S.chats.length}</b>чатов</div><div><b>${msgs}</b>сообщений</div><div><b>${S.chars.length}</b>создано</div><div><b>${pub}</b>онлайн</div><div><b>${s.favs.length}</b>избранных</div></div>
  <h3>Достижения</h3><div class="tags" style="margin:8px 0">${ACH.map(([i, t, ok]) => `<span class="tag" style="${ok ? 'background:var(--acc);color:#fff' : 'opacity:.45'}">${i} ${t}</span>`).join('')}</div>
  <h3 style="margin-top:18px">Мои создания</h3>${S.chars.length ? '<div class="grid">' + [...S.chars].reverse().map(c => card(c) ).join('') + '</div>' : '<div class="empty">Ты ещё никого не создавал. Вкладка «Создать».</div>'}
  <h3 style="margin-top:22px">Данные</h3><div style="display:grid;gap:8px;margin-top:8px"><button id="bk">⤓ Резервная копия (всё в JSON)</button><button id="rs">⤒ Восстановить из копии</button><input type="file" id="fb" accept="application/json" hidden><button class="dng" id="clr">Удалить историю чатов</button></div>
  <p class="mut" style="margin-top:16px">Режим ИИ: ${S.health.gemini ? 'Gemini (' + esc(S.health.model || '') + ') + офлайн-запас' : 'офлайн-движок без ИИ' + (S.health.offline ? ' (сервер недоступен — онлайн-каталог не работает)' : '')}. Данные хранятся на этом устройстве.</p>`);
  app().querySelectorAll('[data-av]').forEach(b => b.onclick = () => { s.name = $('#un').value.trim(); s.about = $('#ab').value; s.avatar = b.dataset.av; saveSettings(); profileView(); bindNav(); });
  $('#sv').onclick = () => { s.name = $('#un').value.trim(); s.about = $('#ab').value.slice(0, 200); saveSettings(); toast('Сохранено'); };
  bindCards();
  $('#bk').onclick = () => { const { token, ...st } = S.settings; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ acwBackup: 1, settings: st, characters: S.chars, chats: S.chats })], { type: 'application/json' })); a.download = 'acw-backup.json'; a.click(); };
  $('#rs').onclick = () => $('#fb').click();
  $('#fb').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const j = JSON.parse(await f.text()); if (!j.acwBackup) throw 0; for (const c of j.characters || []) { if (c.age >= 18 && ['anime', 'realistic'].includes(c.style)) { c.onlineId = ''; await dbPut('characters', c); if (!S.chars.find(x => x.id === c.id)) S.chars.push(c); } } for (const ch of j.chats || []) { await dbPut('chats', ch); if (!S.chats.find(x => x.id === ch.id)) S.chats.push(ch); } if (j.settings) { S.settings = { ...S.settings, ...j.settings, token: S.settings.token, id: 'main' }; saveSettings(); } toast('Восстановлено'); profileView(); bindNav(); } catch (_) { toast('Неверный файл копии'); } };
  $('#clr').onclick = async () => { if (!confirm('Удалить все чаты?')) return; for (const c of S.chats) await dbDel('chats', c.id); S.chats = []; toast('История удалена'); profileView(); bindNav(); };
}
init();
