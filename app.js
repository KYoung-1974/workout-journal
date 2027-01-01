'use strict';
// Workout Journal. Everything is saved on this device first, then copied to a private GitHub repo.

// ---------- storage ----------
const store = {
  get(k, fallback) { try { return JSON.parse(localStorage.getItem('wj.' + k)) ?? fallback; } catch { return fallback; } },
  set(k, v) {
    try { localStorage.setItem('wj.' + k, JSON.stringify(v)); return true; }
    catch { toast('This device’s storage is full or blocked, so that was not saved.'); return false; }
  },
};
let entries = store.get('entries', {}); // id -> { data, sha, dirty }
// Two people share the journal. p1 is the person who had it first, so workouts saved before there were two are theirs.
const PEOPLE = ['p1', 'p2'];
let person = PEOPLE.find((p) => p === store.get('person', null)) || null; // who this device is showing
let names = store.get('names', { list: {}, sha: null, dirty: false });    // list: p1/p2 -> { name, at }, shared through the private log
const mine = (key) => (person === 'p2' ? `${key}.p2` : key);              // each person has their own unfinished workout
let draft = store.get(mine('draft'), null);   // the workout being filled in
let settings = store.get('settings', { repo: 'KYoung-1974/workout-log', token: '' });
const saveEntries = () => store.set('entries', entries);
const saveDraft = () => store.set(mine('draft'), draft);

// ---------- small helpers ----------
const $ = (id) => document.getElementById(id);
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false));
  return el;
}
const pad = (n) => String(n).padStart(2, '0');
const localStamp = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const showDate = (s, opts = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) => new Date(s).toLocaleDateString('en-US', opts);
const showTime = (s) => new Date(s).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const toNum = (s) => { const n = parseFloat(s); return Number.isFinite(n) ? n : null; };
const cleanNum = (s) => s.replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1');
let toastTimer;
function toast(msg) {
  $('toast').textContent = msg; $('toast').className = 'on';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').className = ''; }, 4500);
}

// ---------- people ----------
const nameOf = (p) => names.list[p]?.name || '';
const plansFor = (p) => PLANS.filter((x) => x.who === p);
const plansText = (p) => `${plansFor(p).map((x) => x.name).join(' and ')} plan${plansFor(p).length > 1 ? 's' : ''}`;
const personOf = (d) => d.person || PLANS.find((p) => p.id === d.plan)?.who || 'p1';
const saveNames = () => store.set('names', names);
function setName(p, text) {
  const name = text.trim().slice(0, 30);
  if (!name || name === nameOf(p)) return;
  names.list[p] = { name, at: new Date().toISOString() }; names.dirty = true; saveNames();
}
function choosePerson(p) {
  person = p; store.set('person', p);
  draft = store.get(mine('draft'), null); opened = null; expanded = {};
  show('log');
}

// ---------- journal data ----------
const live = () => Object.values(entries).map((e) => e.data).filter((d) => !d.deleted && personOf(d) === (person || 'p1'))
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

// Last time this lift was logged before the workout on screen, and the last weight used then.
function lastFor(liftId) {
  for (const e of live()) {
    if (e.id === draft.entryId || e.date > draft.date) continue;
    const l = e.lifts.find((x) => x.id === liftId && x.sets.length);
    if (!l) continue;
    const weights = l.sets.map((s) => s.w).filter((w) => w != null);
    return { weight: weights.length ? weights[weights.length - 1] : null, date: e.date };
  }
  return null;
}

const newDraft = (plan, day, days = {}) => ({ entryId: null, date: localStamp(), dateEdited: false, plan, day, bodyWeight: '', notes: '', days });
const dayKey = () => `${draft.plan}/${draft.day}`;
const planOf = (id) => { const own = plansFor(person || 'p1'); return own.find((p) => p.id === id) || own[0]; };
const currentDay = () => { const p = planOf(draft.plan); return p.days.find((d) => d.id === draft.day) || p.days[0]; };
const dayData = () => (draft.days[dayKey()] ||= { checks: {}, lifts: {} });
const newSet = () => ({ w: '', r: '', done: false, edited: false });
function liftData(l) {
  const d = (dayData().lifts[l.id] ||= { note: '', sets: [] });
  while (d.sets.length < l.sets) d.sets.push(newSet());
  return d;
}
const counted = (s) => s.done || (s.edited && s.w !== '');
const dayHasData = (d) => Object.values(d.checks).some(Boolean) || Object.values(d.lifts).some((l) => l.note.trim() || l.sets.some(counted));
const draftHasData = () => !!(draft.bodyWeight || draft.notes.trim() || Object.values(draft.days).some(dayHasData));

function startDraft() {
  if (!draft) { const p = planOf(); draft = newDraft(p.id, p.days[0].id); }
  // An untouched page left open from earlier should show the time now.
  if (!draft.entryId && !draft.dateEdited && !draftHasData()) draft.date = localStamp();
}

const allChecks = (day) => [
  ...day.warmups.map((x) => ['warmup', x]), ...(day.finisher ? [['finisher', day.finisher]] : []), ...day.cooldown.map((x) => ['cooldown', x]),
];
const targetText = (l) => (l.target === 'AMRAP' ? 'as many as you can' : `${l.target}${l.per ? ' ' + l.per : ''}`);
const planText = (l) => `${l.setsText || l.sets} × ${targetText(l)}`;

function buildEntry() {
  const day = currentDay(), data = dayData(), old = draft.entryId && entries[draft.entryId]?.data;
  const names = (kind) => allChecks(day).filter(([k, x]) => k === kind && data.checks[`${k}:${x.name}`]).map(([, x]) => x.name);
  const now = new Date();
  return {
    id: draft.entryId || `${draft.date.replace(/[-:]/g, '').replace('T', '-')}-${Math.random().toString(36).slice(2, 7)}`,
    person: old ? personOf(old) : person, date: draft.date, plan: draft.plan, planName: planOf(draft.plan).name, day: day.id, dayName: day.name,
    bodyWeight: toNum(draft.bodyWeight), notes: draft.notes.trim(),
    warmups: names('warmup'), finisher: names('finisher'), cooldown: names('cooldown'),
    lifts: day.blocks.flatMap((b) => b.lifts).map((l) => {
      const d = liftData(l);
      return {
        id: l.id, name: l.name, target: planText(l), unit: l.unit,
        sets: d.sets.filter(counted).map((s) => ({ w: toNum(s.w), r: toNum(s.r) })), note: d.note.trim(),
      };
    }).filter((l) => l.sets.length || l.note)
      .concat(old ? old.lifts.filter((l) => !day.blocks.some((b) => b.lifts.some((x) => x.id === l.id))) : []), // keep lifts since dropped from the plan
    createdAt: old ? old.createdAt : now.toISOString(), updatedAt: now.toISOString(),
  };
}

function editEntry(e) {
  const days = { [`${e.plan}/${e.day}`]: {
    checks: Object.fromEntries(['warmup', 'finisher', 'cooldown'].flatMap((k) => (e[k === 'warmup' ? 'warmups' : k] || []).map((n) => [`${k}:${n}`, true]))),
    lifts: Object.fromEntries(e.lifts.map((l) => [l.id, {
      note: l.note, sets: l.sets.map((s) => ({ w: s.w == null ? '' : String(s.w), r: s.r == null ? '' : String(s.r), done: true, edited: true })),
    }])),
  } };
  if (!draft.entryId && draftHasData()) store.set(mine('parked'), draft); // keep today's unfinished workout
  draft = { ...newDraft(e.plan, e.day, days), entryId: e.id, date: e.date, dateEdited: true, bodyWeight: e.bodyWeight == null ? '' : String(e.bodyWeight), notes: e.notes };
  saveDraft(); show('log');
}
function endEdit() {
  draft = store.get(mine('parked'), null) || newDraft(draft.plan, draft.day);
  store.set(mine('parked'), null); saveDraft();
}

function finish() {
  const editing = !!draft.entryId;
  const others = Object.fromEntries(Object.entries(draft.days).filter(([k, d]) => k !== dayKey() && dayHasData(d)));
  if (!editing && !dayHasData(dayData()) && !draft.bodyWeight && !draft.notes.trim()) return toast('Nothing logged yet.');
  const data = buildEntry();
  const before = entries[data.id];
  entries[data.id] = { data, sha: before?.sha || null, dirty: true };
  if (!saveEntries()) { if (before) entries[data.id] = before; else delete entries[data.id]; return; }
  if (editing) endEdit();
  else { draft = newDraft(draft.plan, draft.day, others); saveDraft(); }
  opened = data.id;
  show('history');
  toast(settings.token ? 'Workout saved.' : 'Workout saved on this device.');
  sync();
}

// ---------- GitHub sync: one small file per workout, so two devices never overwrite each other ----------
let syncState = { kind: settings.token ? '' : 'warn', text: '' };
let syncing = null, syncAgain = false;
class SyncError extends Error { constructor(msg, status) { super(msg); this.status = status; } }

async function gh(path, { method = 'GET', body, raw } = {}) {
  let r;
  try {
    r = await fetch(`https://api.github.com/repos/${settings.repo}${path}`, {
      method, cache: 'no-store', body: body && JSON.stringify(body), signal: AbortSignal.timeout(20000),
      headers: { Authorization: `Bearer ${settings.token}`, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
    });
  } catch { throw new SyncError('No connection. Will sync later.', 0); }
  if (r.ok) return raw ? r.text() : r.json();
  const why = {
    401: 'GitHub did not accept the token. It may have expired. Make a new one in Settings.',
    403: 'GitHub refused. The token needs “Contents: Read and write” on the log repo.',
    404: 'The log repo was not found. Check its name, and that the token includes it.',
  }[r.status] || `GitHub had a problem (${r.status}). Will try again later.`;
  throw new SyncError(why, r.status);
}
const toB64 = (s) => { let b = ''; for (const c of new TextEncoder().encode(s)) b += String.fromCharCode(c); return btoa(b); };
const validEntry = (d, id) => d && d.id === id && typeof d.date === 'string' && !Number.isNaN(new Date(d.date).getTime()) && typeof d.updatedAt === 'string'
  && Array.isArray(d.lifts) && d.lifts.every((l) => Array.isArray(l.sets));

async function pull() {
  let tree;
  try { tree = (await gh('/git/trees/HEAD?recursive=1')).tree; }
  catch (e) { if (e.status === 409) tree = []; else throw e; } // 409: repo has no files yet
  await pullNames(tree.find((f) => f.type === 'blob' && f.path === 'people.json')?.sha || null);
  const wanted = tree.flatMap((f) => {
    const m = f.type === 'blob' && /^workouts\/([\w-]+)\.json$/.exec(f.path);
    return m && entries[m[1]]?.sha !== f.sha ? [{ id: m[1], sha: f.sha }] : [];
  });
  const next = async () => {
    for (let f; (f = wanted.pop());) {
      const text = await gh(`/git/blobs/${f.sha}`, { raw: true });
      let data; try { data = JSON.parse(text); } catch { continue; }
      if (!validEntry(data, f.id)) continue;
      const mine = entries[f.id];
      if (mine?.dirty && mine.data.updatedAt > data.updatedAt) mine.sha = f.sha; // mine is newer: push it over this version
      else entries[f.id] = { data, sha: f.sha, dirty: false };
    }
  };
  await Promise.all([next(), next(), next(), next()]);
  saveEntries();
}
// people.json holds the two names. The newest one typed for each person wins.
async function pullNames(sha) {
  if (!sha) { names.sha = null; names.dirty = Object.keys(names.list).length > 0; return saveNames(); }
  if (sha === names.sha) return;
  let theirs = {}; try { theirs = JSON.parse(await gh(`/git/blobs/${sha}`, { raw: true })) || {}; } catch (e) { if (e instanceof SyncError) throw e; }
  names.dirty = false;
  for (const p of PEOPLE) {
    const a = names.list[p], b = theirs[p];
    const ok = b && typeof b.name === 'string' && typeof b.at === 'string';
    if (ok && (!a || b.at >= a.at)) names.list[p] = { name: b.name.slice(0, 30), at: b.at };
    else if (a) names.dirty = true;
  }
  names.sha = sha; saveNames();
}
async function pushNames() {
  if (!names.dirty) return;
  const sent = JSON.stringify(names.list);
  const r = await gh('/contents/people.json', { method: 'PUT', body: { message: 'Update names', content: toB64(sent + '\n'), ...(names.sha ? { sha: names.sha } : {}) } });
  names.sha = r.content.sha;
  if (JSON.stringify(names.list) === sent) names.dirty = false;
  saveNames();
}
async function push() {
  await pushNames();
  for (const id of Object.keys(entries)) {
    const e = entries[id];
    if (!e.dirty) continue;
    const sent = e.data;
    const r = await gh(`/contents/workouts/${id}.json`, { method: 'PUT', body: {
      message: `${sent.deleted ? 'Delete' : 'Log'} ${sent.date.slice(0, 10)} ${sent.dayName}`,
      content: toB64(JSON.stringify(sent, null, 1) + '\n'), ...(e.sha ? { sha: e.sha } : {}),
    } });
    entries[id].sha = r.content.sha;
    if (entries[id].data === sent) entries[id].dirty = false; // unless it was edited while sending
    saveEntries();
  }
}
function sync() {
  if (!settings.token) { paintSync(); return Promise.resolve(); }
  if (syncing) { syncAgain = true; return syncing; }
  syncState = { kind: '', text: 'Syncing…' }; paintSync();
  syncing = (async () => {
    try {
      do {
        syncAgain = false;
        await pull();
        try { await push(); }
        catch (e) { if (e.status !== 409 && e.status !== 422) throw e; await pull(); await push(); } // other device wrote first
      } while (syncAgain);
      syncState = { kind: '', text: `Synced ${showTime(new Date())}` };
    } catch (e) {
      syncState = { kind: e.status === 0 ? 'warn' : 'bad', text: e instanceof SyncError ? e.message : 'Sync failed. Will try again later.' };
    }
    syncing = null; paintSync();
    if (view === 'history') render();
    else if (view === 'log') refreshLast.forEach((f) => f());
    else if (view === 'who' && ![...document.querySelectorAll('#main input')].some((x) => x.value || x === document.activeElement)) render();
  })();
  return syncing;
}
function paintSync() {
  const waiting = Object.values(entries).filter((e) => e.dirty).length;
  let { kind, text } = syncState;
  if (!settings.token) { kind = 'warn'; text = 'Saved on this device only. Tap to connect GitHub.'; }
  else if (waiting && !syncing) text = `${waiting} workout${waiting > 1 ? 's' : ''} waiting to sync. ${text}`;
  $('sync').className = `sync ${kind}`; $('sync').textContent = text;
  $('who').textContent = !person || view === 'who' ? '' : nameOf(person) ? `${nameOf(person)} ⇄` : 'Switch person';
  $('who').setAttribute('aria-label', 'Switch person');
}

// ---------- screens ----------
let view = person ? 'log' : 'who', opened = null, expanded = {}, refreshLast = [];
function show(v) { view = !person && v !== 'settings' ? 'who' : v; render(); scrollTo(0, 0); }
function render() {
  document.querySelectorAll('nav button').forEach((b) => (b.dataset.view === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  refreshLast = [];
  $('main').replaceChildren(...{ log: logView, history: historyView, settings: settingsView, who: whoView }[view]());
  paintSync();
}

function whoView() {
  return [h('h1', {}, 'Who’s working out?'),
    h('p', { class: 'muted' }, 'This device remembers your choice. You each see only your own plans, weights and history.'),
    ...PEOPLE.map((p) => {
      const name = nameOf(p);
      const input = name ? null : h('input', { maxlength: 30, autocomplete: 'off', 'aria-label': `Name for ${plansText(p)}` });
      return h('section', { class: 'card person' }, h('b', {}, name || plansText(p)), name ? h('div', { class: 'muted' }, plansText(p)) : null,
        input && h('label', { class: 'f' }, 'Your name', input),
        h('button', { type: 'button', class: 'btn main', onclick() { if (input) setName(p, input.value); choosePerson(p); sync(); } }, name ? `I’m ${name}` : 'This is me'));
    }),
    PEOPLE.every(nameOf) ? null : h('p', { class: 'muted' }, 'Names are kept on your devices and in your private log, not on this public page. Already typed it on another device? Leave it blank and it will appear after this device connects.'),
  ].filter(Boolean);
}

function checkRow(kind, x) {
  const key = `${kind}:${x.name}`, checks = dayData().checks;
  return h('button', { type: 'button', class: 'check', role: 'checkbox', 'aria-checked': String(!!checks[key]), onclick(ev) {
    checks[key] = !checks[key]; ev.currentTarget.setAttribute('aria-checked', String(checks[key]));
    saveDraft(); if (kind === 'warmup') warmupTitle();
  } },
  x.pics.length ? h('span', { class: 'thumbs' }, x.pics.map((src, i) => h('img', { src, alt: x.pics.length > 1 ? ['Start', 'End'][i] : '' }))) : null,
  h('span', { class: 'txt' }, h('span', { class: 'name' }, x.name), h('span', { class: 'muted' }, x.detail)),
  h('span', { class: 'box', 'aria-hidden': 'true' }, '✓'));
}
function warmupTitle() {
  const day = currentDay(), need = day.warmups.filter((x) => !x.optional), checks = dayData().checks;
  $('warmups').textContent = `Warmups · ${need.filter((x) => checks[`warmup:${x.name}`]).length} of ${need.length} done · ${day.warmupTime}`;
}

function liftCard(l, label, block) {
  const d = liftData(l), last = lastFor(l.id);
  const key = `${dayKey()}/${block}`;
  const lastText = () => {
    const p = lastFor(l.id);
    return !p ? 'Last: none yet' : p.weight == null ? 'Last: no weight' : `Last: ${p.weight} lb`;
  };
  const sub = h('span', { class: 'muted' }), count = h('span', { class: 'count' });
  const rows = h('div');
  let autoWeight = last?.weight == null ? '' : String(last.weight);
  // An unlogged set shows the weight from the set above it, or the last weight used for this lift.
  const weightAt = (i) => { for (; i >= 0; i--) if (d.sets[i].edited || d.sets[i].done) return d.sets[i].w; return autoWeight; };
  const updates = [];
  const refresh = () => {
    sub.textContent = `Plan: ${planText(l)} · ${lastText()}`;
    const n = d.sets.filter(counted).length;
    count.textContent = n ? `${n}/${Math.max(l.sets, n)} ✓` : '';
    updates.forEach((f) => f());
  };
  const addRow = (s, i) => {
    const weight = h('input', { inputmode: 'decimal', autocomplete: 'off', placeholder: 'lb', 'aria-label': `${l.name}, set ${i + 1} weight`, oninput() {
      weight.value = cleanNum(weight.value); s.w = weight.value; s.edited = true; saveDraft(); refresh();
    }, onfocus() { weight.select(); } });
    const reps = h('input', { inputmode: 'numeric', autocomplete: 'off', placeholder: l.target === 'AMRAP' ? 'max' : l.target, 'aria-label': `${l.name}, set ${i + 1} ${l.unit.toLowerCase()}`, oninput() {
      reps.value = cleanNum(reps.value); s.r = reps.value; mark(s.r !== '');
    }, onfocus() { reps.select(); } });
    const mark = (on) => {
      if (on && !s.done) s.w = weightAt(i);
      s.done = on; saveDraft(); refresh();
    };
    const tick = h('button', { type: 'button', 'aria-label': `Set ${i + 1} done`, onclick() {
      if (s.done) { s.r = ''; s.edited = false; s.w = ''; return mark(false); }
      if (/^\d+$/.test(l.target)) { s.r ||= l.target; mark(true); } else reps.focus(); // a range needs the real number
    } }, '✓');
    updates.push(() => {
      const own = s.edited || s.done;
      const w = weightAt(i);
      if (weight.value !== w) weight.value = w;
      weight.classList.toggle('auto', !own);
      if (reps.value !== s.r) reps.value = s.r;
      tick.setAttribute('aria-pressed', String(s.done));
    });
    rows.append(h('div', { class: 'set' }, h('span', {}, String(i + 1)), weight, reps, tick));
  };
  d.sets.forEach(addRow);
  refreshLast.push(() => { const p = lastFor(l.id); autoWeight = p?.weight == null ? '' : String(p.weight); refresh(); });
  refresh();

  const body = h('div', { class: 'body' },
    h('div', { class: 'poses' }, l.pics.map((src, i) => h('figure', {}, h('img', { src, alt: '' }), l.pics.length > 1 ? h('figcaption', {}, ['Start', 'End'][i]) : null))),
    h('p', { class: 'muted' }, l.tip),
    h('div', { class: 'set labels', 'aria-hidden': 'true' }, h('span', {}, 'Set'), h('span', {}, 'Weight (lb)'), h('span', {}, l.unit), h('span')),
    rows,
    h('button', { type: 'button', class: 'btn small', onclick() { d.sets.push(newSet()); addRow(d.sets.at(-1), d.sets.length - 1); saveDraft(); refresh(); } }, '+ Add a set'),
    h('textarea', { rows: 1, placeholder: 'Lift notes', 'aria-label': `${l.name} notes`, value: d.note, oninput(ev) { d.note = ev.target.value; saveDraft(); } }));
  const open = expanded[key] ?? block === 0;
  body.hidden = !open;
  const title = h('button', { type: 'button', class: 'title', 'aria-expanded': String(open), onclick() {
    // The two lifts of a superset open and close together.
    const to = body.hidden; expanded[key] = to;
    title.closest('.group').querySelectorAll('.lift').forEach((x) => { x.querySelector('.body').hidden = !to; x.querySelector('.title').setAttribute('aria-expanded', String(to)); });
  } }, h('span', { class: 'txt' }, h('b', {}, `${label}. ${l.name}`), sub), count, h('span', { class: 'arrow', 'aria-hidden': 'true' }, '▸'));
  return h('div', { class: 'lift' }, title, body);
}

function logView() {
  startDraft();
  const plan = planOf(draft.plan), day = currentDay(), editing = !!draft.entryId;
  draft.plan = plan.id; draft.day = day.id;
  const lastBw = live().find((e) => e.bodyWeight != null && e.id !== draft.entryId && e.date <= draft.date);
  const setDate = (d, t) => { if (d && t) { draft.date = `${d}T${t}`; draft.dateEdited = true; saveDraft(); refreshLast.forEach((f) => f()); } };
  const dateIn = h('input', { type: 'date', value: draft.date.slice(0, 10), onchange: () => setDate(dateIn.value, timeIn.value) });
  const timeIn = h('input', { type: 'time', value: draft.date.slice(11), onchange: () => setDate(dateIn.value, timeIn.value) });
  const out = [
    editing ? h('h1', {}, 'Editing a saved workout') : null,
    h('div', { class: 'row' },
      h('label', { class: 'f' }, 'Date', dateIn), h('label', { class: 'f' }, 'Time', timeIn),
      h('label', { class: 'f' }, 'Body weight (lb)', h('input', { inputmode: 'decimal', autocomplete: 'off', placeholder: lastBw ? `Last: ${lastBw.bodyWeight}` : '', value: draft.bodyWeight,
        oninput(ev) { ev.target.value = draft.bodyWeight = cleanNum(ev.target.value); saveDraft(); } }))),
    editing ? h('p', { class: 'muted' }, `${plan.name} · ${day.name}`) : plansFor(plan.who).length < 2 ? h('h2', {}, `${plan.name} plan`) : h('div', { class: 'seg', role: 'group', 'aria-label': 'Plan' }, plansFor(plan.who).map((p) =>
      h('button', { type: 'button', 'aria-pressed': String(p.id === plan.id), onclick() { draft.plan = p.id; if (!p.days.some((d) => d.id === draft.day)) draft.day = p.days[0].id; saveDraft(); render(); } }, `${p.name} plan`))),
    editing ? null : h('select', { 'aria-label': 'Workout', onchange(ev) { draft.day = ev.target.value; saveDraft(); render(); } },
      day && plan.days.map((d) => h('option', { value: d.id, selected: d.id === day.id }, d.name))),
    plan.progress ? h('details', { class: 'card prog' }, h('summary', {}, 'How it builds week by week'), h('div', {}, plan.progress.map(([t, x]) => [h('b', {}, t), h('div', { class: 'muted' }, x)]).flat())) : null,
    h('h2', { id: 'warmups' }), h('div', { class: 'card' }, day.warmups.map((x) => checkRow('warmup', x))),
    h('h2', {}, 'Lifts'),
    ...day.blocks.map((b, i) => h('section', { class: `card group${b.title ? ' pair' : ''}` },
      h('div', { class: 'head' }, b.title || '', h('span', {}, `Rest ${b.rest}`)),
      h('div', { class: 'lifts' }, b.lifts.map((l, j) => liftCard(l, b.title ? `${i + 1}${'AB'[j]}` : String(i + 1), i))))),
    ...(day.finisher ? [h('h2', {}, 'Finisher'), h('div', { class: 'card' }, checkRow('finisher', day.finisher))] : []),
    h('h2', {}, `Cool-down · ${day.cooldownTime}`), h('div', { class: 'card' }, day.cooldown.map((x) => checkRow('cooldown', x))),
    h('h2', {}, 'Workout notes'),
    h('textarea', { rows: 3, 'aria-label': 'Workout notes', placeholder: 'How it went', value: draft.notes, oninput(ev) { draft.notes = ev.target.value; saveDraft(); } }),
    h('button', { type: 'button', class: 'btn main', onclick: finish }, editing ? 'Save changes' : 'Finish & Save'),
    editing ? h('button', { type: 'button', class: 'btn', onclick() { endEdit(); show('history'); } }, 'Cancel') : null,
  ].filter(Boolean);
  queueMicrotask(warmupTitle);
  return out;
}

function historyView() {
  const list = live();
  if (!list.length) return [h('h1', {}, 'History'), h('p', { class: 'muted' }, 'No workouts saved yet.')];
  const setText = (s, unit) => `${s.w == null ? '' : `${s.w} lb × `}${s.r == null ? '?' : s.r}${unit === 'Meters' ? ' m' : unit === 'Seconds' ? ' sec' : s.w == null ? ' reps' : ''}`;
  return [h('h1', {}, 'History'), ...list.map((e) => {
    let armed = false;
    return h('details', { class: 'card', open: e.id === opened },
      h('summary', {}, e.dayName, h('span', { class: 'muted' }, `${showDate(e.date)}, ${showTime(e.date)} · ${e.planName} plan`)),
      h('div', { class: 'hist' },
        e.bodyWeight != null ? h('p', {}, `Body weight: ${e.bodyWeight} lb`) : null,
        h('p', { class: 'muted' }, `Warmups: ${e.warmups?.length ? e.warmups.join(', ') : 'none checked'}`),
        e.lifts.map((l) => [h('b', {}, l.name), l.sets.length ? h('div', {}, l.sets.map((s) => setText(s, l.unit)).join(', ')) : null, l.note ? h('div', { class: 'note' }, l.note) : null]).flat(),
        h('p', { class: 'muted' }, `${personOf(e) === 'p2' ? '' : `Finisher: ${e.finisher?.length ? 'done' : 'not checked'} · `}Cool-down: ${e.cooldown?.length ? e.cooldown.join(', ') : 'none checked'}`),
        e.notes ? [h('b', {}, 'Notes'), h('div', { class: 'note' }, e.notes)] : null,
        h('button', { type: 'button', class: 'btn', onclick: () => editEntry(e) }, 'Edit'),
        h('button', { type: 'button', class: 'btn danger', onclick(ev) {
          if (!armed) { armed = true; ev.currentTarget.textContent = 'Tap again to delete'; return; }
          const now = new Date().toISOString();
          // A small marker replaces the workout, so the other device removes it too.
          entries[e.id] = { ...entries[e.id], dirty: true, data: { id: e.id, date: e.date, dayName: e.dayName, lifts: [], deleted: true, updatedAt: now } };
          if (draft.entryId === e.id) endEdit();
          saveEntries(); render(); sync();
        } }, 'Delete')));
  })];
}

function settingsView() {
  const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
  const repo = h('input', { value: settings.repo, autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
  const token = h('input', { type: 'password', autocomplete: 'off', placeholder: settings.token ? 'Saved. Paste a new one to replace it.' : 'github_pat_…' });
  const msg = h('p', { role: 'status' });
  const nameFields = PEOPLE.map((p) => h('label', { class: 'f' }, plansText(p), h('input', { maxlength: 30, autocomplete: 'off', value: nameOf(p) })));
  const connect = h('button', { type: 'button', class: 'btn main', async onclick() {
    const before = { ...settings };
    const next = { repo: repo.value.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/*$/, ''), token: token.value.trim() || settings.token };
    if (!/^[\w.-]+\/[\w.-]+$/.test(next.repo)) { msg.textContent = 'The repo should look like name/workout-log.'; return; }
    if (!next.token) { msg.textContent = 'Paste the token first.'; return; }
    if (syncing) await syncing;
    connect.disabled = true; msg.textContent = 'Checking…'; settings = next;
    try {
      const r = await gh('');
      if (!r.private) throw new SyncError('That repo is public, so anyone could read your log. Use a private one.', 1);
      await gh('/git/blobs', { method: 'POST', body: { content: 'ok', encoding: 'utf-8' } }) // proves the token can write
        .catch((e) => { if (e.status !== 409) throw e; }); // 409: brand-new empty repo, which is fine
      store.set('settings', settings); token.value = ''; await sync(); render(); toast('Connected.');
    } catch (e) { settings = before; msg.textContent = e.message; }
    connect.disabled = false;
  } }, 'Connect');
  return [h('h1', {}, 'Settings'),
    h('p', {}, settings.token ? 'This device is connected to your private log on GitHub.' : 'Connect this device to your private log on GitHub, so your devices share it. Do this once on each device.'),
    h('ol', { class: 'steps' },
      h('li', {}, 'Open ', link('https://github.com/settings/personal-access-tokens/new', 'GitHub’s new token page'), '. Name it “Workout phone” or “Workout tablet” and pick how long it lasts.'),
      h('li', {}, 'Under Repository access, choose “Only select repositories” and pick workout-log.'),
      h('li', {}, 'Under Permissions, add “Contents” and set it to “Read and write”.'),
      h('li', {}, 'Generate the token, copy it, and paste it here.')),
    h('label', { class: 'f' }, 'Token', token),
    h('p', { class: 'muted' }, 'The token stays on this device. Don’t share it.'),
    h('label', { class: 'f' }, 'Private log repo', repo), msg, connect,
    settings.token ? h('button', { type: 'button', class: 'btn', onclick: () => sync() }, 'Sync now') : null,
    h('h2', {}, 'Names'), ...nameFields,
    h('button', { type: 'button', class: 'btn', onclick() { PEOPLE.forEach((p, i) => setName(p, nameFields[i].querySelector('input').value)); paintSync(); toast('Names saved.'); sync(); } }, 'Save names'),
    settings.token ? h('button', { type: 'button', class: 'btn danger', onclick() { settings.token = ''; store.set('settings', settings); render(); } }, 'Disconnect this device') : null,
  ].filter(Boolean);
}

// ---------- start ----------
document.querySelector('nav').addEventListener('click', (e) => { const v = e.target.dataset.view; if (v) show(v); });
$('who').addEventListener('click', () => show('who'));
$('sync').addEventListener('click', () => (settings.token ? sync() : show('settings')));
addEventListener('online', () => sync());
addEventListener('storage', (e) => { if (e.key === 'wj.entries') { entries = store.get('entries', {}); paintSync(); } }); // open in two windows
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (view === 'log' && !draft.entryId && !draftHasData()) render();
  sync();
});
render(); sync();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
