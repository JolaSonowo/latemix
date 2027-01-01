/* Latemix: the set diary, alerts, group plans, Pro, post-event reports, QR codes and cookie choices. */
import { api, session } from './api.js';
import {
  $, $$, esc, icon, avatar, cover, fmtCount, timeAgo, cityName, genreName, whenLabel, emptyState, toast, openModal, closeModal, stars, requireAuth,
} from './ui.js';
import { remember } from './player.js';
import { dailyChart, bindCharts } from './charts.js';

const go = href => window.latemix.go(href);
const today = () => new Date().toLocaleDateString('en-CA');
const niceDate = d => new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: d.slice(0, 4) === today().slice(0, 4) ? undefined : 'numeric' });
const monthName = m => new Date(m + '-15T12:00:00').toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
const notFound = text => ({ title: 'Not found · Latemix', html: emptyState('Nothing here', esc(text), '<a class="btn primary" href="/">Go home</a>') });

/* ---------- cookie choices ----------
   One essential cookie keeps people signed in. The SoundCloud, YouTube and Mixcloud players can set their own cookies,
   so they only load after someone says yes, either for everything or one player at a time. */

const CONSENT_KEY = 'latemix:consent';
export const consent = () => { try { return localStorage.getItem(CONSENT_KEY); } catch { return null; } };
export function setConsent(v) {
  try { localStorage.setItem(CONSENT_KEY, v); } catch { /* private mode */ }
  $('#consent')?.remove();
  if (v === 'all') for (const el of $$('[data-embed-wait]')) loadEmbed(el);
}
export function initConsent() {
  if (consent() || location.pathname === '/cookies') return;
  const bar = document.createElement('div');
  bar.id = 'consent';
  bar.className = 'consent';
  bar.setAttribute('role', 'dialog');
  bar.setAttribute('aria-label', 'Cookie choices');
  bar.innerHTML = `<p><strong>Cookies on Latemix.</strong> We use one cookie to keep you signed in. Mixes from SoundCloud, YouTube and Mixcloud play in their own players, which can set their cookies too. <a class="link" href="/cookies">Cookie policy</a></p>
    <div class="cta-row"><button class="btn sm" data-consent="essential">Essential only</button><button class="btn primary sm" data-consent="all">Allow players</button></div>`;
  document.body.appendChild(bar);
}

export function embedHtml(m) {
  const e = m.embed;
  const tall = e.provider === 'youtube' ? 'video' : e.provider === 'mixcloud' ? 'mixcloud' : 'soundcloud';
  return `<div class="embed ${tall}" data-embed-wait data-src="${esc(e.src)}" data-title="${esc(m.title)} on ${esc(e.name)}" data-mix="${esc(m.id)}">
    <div class="embed-gate">${icon('play')}<p><strong>Plays in the ${esc(e.name)} player</strong><span class="dim small">${esc(e.name)} may set cookies when it loads.</span></p>
      <div class="cta-row"><button class="btn primary sm" data-embed-load>Load player</button><button class="btn ghost sm" data-consent="all">Always allow players</button></div>
      <a class="link small" href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">Open on ${esc(e.name)}</a></div></div>`;
}
function loadEmbed(el) {
  if (!el.isConnected || el.querySelector('iframe')) return;
  el.removeAttribute('data-embed-wait');
  el.innerHTML = `<iframe src="${esc(el.dataset.src)}" title="${esc(el.dataset.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" loading="lazy"></iframe>`;
  // A click inside the player moves focus into the frame. Count that as one play.
  const id = el.dataset.mix;
  let counted = false;
  const onBlur = () => setTimeout(() => {
    if (counted || document.activeElement !== el.querySelector('iframe')) return;
    counted = true;
    api(`/api/mixes/${id}/play`, { method: 'POST' }).catch(() => {});
  });
  window.addEventListener('blur', onBlur);
  const stop = new MutationObserver(() => { if (!el.isConnected) { window.removeEventListener('blur', onBlur); stop.disconnect(); } });
  stop.observe(document.body, { childList: true, subtree: true });
}
export function bindEmbeds(root) {
  for (const el of $$('[data-embed-wait]', root)) if (consent() === 'all') loadEmbed(el);
  root.addEventListener('click', e => { const b = e.target.closest('[data-embed-load]'); if (b) loadEmbed(b.closest('.embed')); });
}

/* ---------- QR codes ---------- */

export async function openQr(path, title) {
  const { qrSvg, qrCanvas } = await import('./qr.js');
  const url = new URL(path, location.origin);
  url.searchParams.set('src', 'qr');
  const link = url.toString();
  openModal(`<div class="modal-body center qr-modal">
    <h2>${esc(title)}</h2>
    <p class="dim">Print it on flyers, posters or the door. Scans are counted on your dashboard.</p>
    <div class="qr-box">${qrSvg(link)}</div>
    <p class="dim small qr-link">${esc(link)}</p>
    <div class="stack-btns"><button class="btn primary wide" id="qr-png">${icon('download')}Download PNG</button><button class="btn wide" id="qr-svg">${icon('download')}Download SVG (for print)</button></div>
  </div>`);
  const name = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'latemix';
  const save = (href, file) => { const a = Object.assign(document.createElement('a'), { href, download: file }); document.body.appendChild(a); a.click(); a.remove(); };
  $('#qr-png').addEventListener('click', () => save(qrCanvas(link, 1200).toDataURL('image/png'), `${name}-qr.png`));
  $('#qr-svg').addEventListener('click', () => { const u = URL.createObjectURL(new Blob([qrSvg(link)], { type: 'image/svg+xml' })); save(u, `${name}-qr.svg`); setTimeout(() => URL.revokeObjectURL(u), 4000); });
}

/* ---------- the set diary ---------- */

export function diaryItem(d, { own = false, showUser = false } = {}) {
  const what = d.mix ? `<a class="strong" href="/mix/${d.mix.id}">${esc(d.title)}</a>` : d.event ? `<a class="strong" href="/event/${d.event.id}">${esc(d.title)}</a>` : `<strong>${esc(d.title || d.djName)}</strong>`;
  const who = d.dj ? `<a class="link" href="/u/${esc(d.dj.handle)}">${esc(d.djName)}</a>` : esc(d.djName);
  const art = d.mix ? cover(d.mix, 'sm') : `<div class="diary-ic ${d.kind}">${icon(d.kind === 'live' ? 'pinCheck' : 'headphones')}</div>`;
  return `<article class="diary-item" data-diary="${d.id}">
    ${showUser && d.user ? `<a href="/u/${esc(d.user.handle)}">${avatar(d.user, 'md')}</a>` : art}
    <div class="diary-main">
      <div class="diary-top">${showUser && d.user ? `<a class="strong" href="/u/${esc(d.user.handle)}">${esc(d.user.name)}</a> <span class="dim">${d.kind === 'live' ? (d.checkin ? 'was there for' : 'saw live') : 'heard'}</span> ` : `<span class="kind-pill ${d.kind}">${d.kind === 'live' ? (d.checkin ? 'Was there' : 'Saw it live') : 'Heard it'}</span>`}${what}</div>
      ${d.title && d.djName && d.title !== d.djName ? `<div class="dim small">${who}${d.event ? ` · ${esc(d.event.venue)}, ${esc(cityName(d.event.city))}` : ''}</div>` : d.event ? `<div class="dim small">${esc(d.event.venue)}, ${esc(cityName(d.event.city))}</div>` : ''}
      <div class="diary-meta">${stars(d.rating)}<span class="dim small">${esc(niceDate(d.date))}</span></div>
      ${d.note ? `<p class="diary-note">${esc(d.note)}</p>` : ''}
    </div>
    ${own ? `<div class="diary-actions"><button class="icon-btn sm" data-diary-edit="${d.id}" aria-label="Edit">${icon('edit')}</button></div>` : ''}
  </article>`;
}

const starPicker = (value = 0) => `<div class="star-pick" role="radiogroup" aria-label="Rating">
  ${[1, 2, 3, 4, 5].map(i => `<button type="button" class="star ${value >= i ? 'on' : value >= i - 0.5 ? 'half' : ''}" data-star="${i}" aria-label="${i} star${i > 1 ? 's' : ''}">${icon('starFill')}</button>`).join('')}
  <input type="hidden" name="rating" value="${value}"><span class="dim small" data-star-label>${value ? `${value} / 5` : 'Tap to rate, tap twice for half'}</span></div>`;
function bindStars(form) {
  const input = form.rating, label = $('[data-star-label]', form);
  const paint = v => { for (const b of $$('[data-star]', form)) { const i = +b.dataset.star; b.classList.toggle('on', v >= i); b.classList.toggle('half', v < i && v >= i - 0.5); } label.textContent = v ? `${v} / 5` : 'No rating'; };
  form.addEventListener('click', e => {
    const b = e.target.closest('[data-star]');
    if (!b) return;
    const i = +b.dataset.star, cur = +input.value;
    input.value = cur === i ? i - 0.5 : cur === i - 0.5 ? 0 : i;
    paint(+input.value);
  });
}

/** The "Log a set" form. Pass a mix or event to log that, or an entry to edit it. */
export async function openLogSet({ mix = null, event = null, entry = null, onSaved } = {}) {
  if (!requireAuth('Keep a diary of the sets you hear')) return;
  const d = entry || { kind: event ? 'live' : 'heard', date: today(), rating: 0, note: '', title: mix?.title || event?.title || '', djName: mix?.dj?.name || '' };
  const fixed = entry ? !!(entry.mix || entry.event) : !!(mix || event);
  openModal(`<div class="modal-body log-modal">
    <h2>${entry ? 'Edit diary entry' : 'Log a set'}</h2>
    <form class="form" id="log-form">
      <div class="seg log-kind" role="radiogroup" aria-label="How">
        <label><input type="radio" name="kind" value="heard" ${d.kind !== 'live' ? 'checked' : ''}><span>${icon('headphones')}Heard it</span></label>
        <label><input type="radio" name="kind" value="live" ${d.kind === 'live' ? 'checked' : ''}><span>${icon('pinCheck')}Saw it live</span></label>
      </div>
      ${fixed ? `<div class="log-fixed"><strong>${esc(d.title || mix?.title || event?.title)}</strong><span class="dim small">${esc(d.djName || '')}</span></div>` : `
      <label class="field"><span>Who played?</span><input name="djName" maxlength="80" value="${esc(d.djName || '')}" placeholder="DJ name" autocomplete="off" list="log-djs"><datalist id="log-djs"></datalist></label>
      <label class="field"><span>The set <small class="dim">(optional)</small></span><input name="title" maxlength="120" value="${esc(d.title || '')}" placeholder="e.g. Closing set, Pier 9 or a radio show"></label>`}
      <label class="field"><span>When</span><input type="date" name="date" value="${esc(d.date)}" max="${today()}" required></label>
      <div class="field"><span>Rating</span>${starPicker(d.rating)}</div>
      <label class="field"><span>Note <small class="dim">(optional)</small></span><textarea name="note" rows="2" maxlength="500" placeholder="The track, the moment, who you went with">${esc(d.note || '')}</textarea></label>
      <p class="form-error" hidden></p>
      <div class="cta-row log-actions">${entry ? `<button type="button" class="btn danger ghost" id="log-delete">${icon('trash')}Delete</button>` : ''}<button class="btn primary" type="submit">${entry ? 'Save' : 'Add to diary'}</button></div>
    </form></div>`);
  const form = $('#log-form');
  bindStars(form);
  const djIds = new Map();
  if (form.djName) {
    let t;
    form.djName.addEventListener('input', () => {
      clearTimeout(t);
      const q = form.djName.value.trim();
      if (q.length < 2) return;
      t = setTimeout(async () => {
        const { djs } = await api(`/api/djs?q=${encodeURIComponent(q)}`).catch(() => ({ djs: [] }));
        for (const x of djs) djIds.set(x.name.toLowerCase(), x.id);
        $('#log-djs').innerHTML = djs.map(x => `<option value="${esc(x.name)}">`).join('');
      }, 200);
    });
  }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('.form-error', form);
    err.hidden = true;
    const body = { kind: form.kind.value, date: form.date.value, rating: +form.rating.value, note: form.note.value };
    if (form.djName) Object.assign(body, { djName: form.djName.value, title: form.title.value, djId: djIds.get(form.djName.value.trim().toLowerCase()) || null });
    if (!entry) { if (mix) body.mixId = mix.id; if (event) body.eventId = event.id; }
    try {
      const r = entry ? await api(`/api/diary/${entry.id}`, { method: 'PATCH', body }) : await api('/api/diary', { method: 'POST', body });
      closeModal();
      toast(entry ? 'Saved' : 'Added to your diary', entry ? undefined : { href: '/diary', label: 'See diary' });
      onSaved?.(r.entry);
    } catch (ex) { err.textContent = ex.message; err.hidden = false; }
  });
  $('#log-delete')?.addEventListener('click', async () => {
    if (!confirm('Delete this diary entry?')) return;
    try { await api(`/api/diary/${entry.id}`, { method: 'DELETE' }); closeModal(); toast('Deleted'); onSaved?.(null); } catch (ex) { toast(ex.message); }
  });
}

// One tap from a mix page: it's in the diary straight away, and the toast offers the rating.
export async function quickLogMix(m) {
  if (!requireAuth('Keep a diary of the sets you hear')) return;
  try {
    const { entry } = await api('/api/diary', { method: 'POST', body: { mixId: m.id, kind: 'heard' } });
    toast('Logged in your diary', { label: 'Rate it', onClick: () => openLogSet({ entry }) });
  } catch (err) { toast(err.message); }
}

export async function viewDiary({ query }) {
  const month = query.get('month') || '';
  const r = await api(`/api/diary${month ? `?month=${month}` : ''}`);
  const thisMonth = today().slice(0, 7);
  const groups = {};
  for (const d of r.entries) (groups[d.date.slice(0, 7)] ||= []).push(d);
  remember(r.entries.map(d => d.mix).filter(Boolean));
  return {
    title: 'Your set diary · Latemix',
    html: `<header class="page-head row"><div><div class="eyebrow">Diary</div><h1>Your set diary</h1><p class="dim">${r.total ? `${r.total} set${r.total === 1 ? '' : 's'} logged` : 'Every set you hear or see, on Latemix or anywhere else.'}</p></div>
        <div class="cta-row"><button class="btn" data-recap="${esc(month || thisMonth)}">${icon('camera')}Share ${month ? monthName(month).split(' ')[0] : 'this month'}</button><button class="btn primary" data-log-set>${icon('plus')}Log a set</button></div></header>
      ${r.months.length > 1 ? `<div class="chips small-chips">${['', ...r.months].map(m => `<a class="chip ${m === month ? 'on' : ''}" href="/diary${m ? `?month=${m}` : ''}">${m ? monthName(m) : 'All'}</a>`).join('')}</div>` : ''}
      ${r.entries.length ? Object.entries(groups).map(([m, list]) => `<section class="section"><div class="sec-row"><h2 class="sec-title">${monthName(m)} <span class="dim">${list.length}</span></h2><button class="see-all" data-recap="${m}">Recap card</button></div><div class="diary-list">${list.map(d => diaryItem(d, { own: true })).join('')}</div></section>`).join('')
        : emptyState('Nothing logged yet', 'Tap “Log it” on any mix, or “I was there” at a night. You can log sets that aren’t on Latemix too.', '<button class="btn primary" data-log-set>Log your first set</button>')}`,
    after(root) {
      const byId = new Map(r.entries.map(d => [d.id, d]));
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-diary-edit]');
        if (b) openLogSet({ entry: byId.get(b.dataset.diaryEdit), onSaved: () => go(location.pathname + location.search) });
      });
    },
  };
}

export async function openRecap(month) {
  const recap = await api(`/api/diary/recap?month=${encodeURIComponent(month)}`);
  if (!recap.total) return toast(`Nothing logged in ${monthName(month)} yet`);
  const { openRecapCard } = await import('./sharecard.js');
  openRecapCard(recap, monthName(month));
}

/* ---------- alerts ---------- */

export async function viewAlerts() {
  const r = await api('/api/alerts');
  remember(r.alerts.map(a => a.mix).filter(Boolean));
  if (r.unread) api('/api/alerts/read', { method: 'POST' }).then(() => { if (session.me) session.me.alerts = 0; window.latemix.renderChrome(); }).catch(() => {});
  return {
    title: 'Alerts · Latemix',
    html: `<header class="page-head row"><div><h1>Alerts</h1><p class="dim">New mixes and events from the DJs and promoters you follow.</p></div><a class="btn" href="/settings#alerts">${icon('settings')}Email settings</a></header>
      ${r.alerts.length ? `<div class="alert-list">${r.alerts.map(a => `<a class="alert-row ${a.read ? '' : 'unread'}" href="${esc(a.href)}">
          ${a.mix ? cover(a.mix, 'sm') : `<span class="alert-ic">${icon('calendar')}</span>`}
          <span class="alert-main"><span>${avatar(a.actor, 'xs')}<b>${esc(a.actor.name)}</b> ${a.kind === 'mix' ? 'posted a new mix' : 'announced an event'}</span>
            <strong class="ellipsis">${esc(a.mix?.title || a.event?.title || '')}</strong>
            <span class="dim small">${a.event ? `${esc(whenLabel(a.event))} · ${esc(a.event.venue)}, ${esc(cityName(a.event.city))}` : esc(genreName(a.mix?.genre))} · ${timeAgo(a.at)}</span></span>
          ${a.read ? '' : '<span class="unread-dot" aria-label="New"></span>'}</a>`).join('')}</div>`
        : emptyState('No alerts yet', 'Follow DJs and promoters, and their new mixes and events show up here.', '<a class="btn primary" href="/explore">Find DJs</a>')}`,
  };
}

/* ---------- group plans ---------- */

const GUEST_KEY = 'latemix:guest-key';
function guestKey() {
  try {
    let k = localStorage.getItem(GUEST_KEY);
    if (!k) { k = [...crypto.getRandomValues(new Uint8Array(18))].map(b => b.toString(36).padStart(2, '0')).join('').slice(0, 32); localStorage.setItem(GUEST_KEY, k); }
    return k;
  } catch { return null; }
}

export async function startGroupPlan(eventId) {
  if (!requireAuth('Make a group plan')) return;
  try {
    const { group } = await api(`/api/events/${encodeURIComponent(eventId)}/group`, { method: 'POST', body: {} });
    go(`/g/${group.id}?new=1`);
  } catch (err) { toast(err.message); }
}

export async function viewGroup({ id, query }) {
  const key = session.me ? null : guestKey();
  const r = await api(`/api/group/${encodeURIComponent(id)}${key ? `?key=${key}` : ''}`).catch(e => (e.status === 404 ? null : Promise.reject(e)));
  if (!r) return notFound('This plan doesn’t exist any more.');
  const g = r.group, e = g.event;
  if (!e) return notFound('The event in this plan was canceled.');
  const mine = g.members.find(m => m.you);
  const by = s => g.members.filter(m => m.status === s);
  const person = m => `<li>${m.user ? avatar(m.user, 'sm') : `<span class="avatar sm guest-av"><span>${esc(m.name.slice(0, 1).toUpperCase())}</span></span>`}<span>${esc(m.name)}${m.you ? ' <span class="dim">(you)</span>' : ''}</span></li>`;
  const col = (s, label) => `<div class="group-col"><h3>${label} <span class="dim">${by(s).length}</span></h3><ul>${by(s).map(person).join('') || '<li class="dim small">Nobody yet</li>'}</ul></div>`;
  return {
    title: `${e.title} · group plan · Latemix`,
    html: `<div class="group-page">
      ${query.get('new') && g.own ? `<section class="nudge">${icon('link')}<div><strong>Send this link to your friends</strong><p class="dim small">They can open it and answer without an account.</p></div><button class="btn primary sm" data-share="/g/${esc(g.id)}">${icon('share')}Share link</button></section>` : ''}
      <header class="group-head">
        <p class="eyebrow">${g.owner ? `${esc(g.owner.name)}’s group plan` : 'Group plan'}</p>
        <h1>${esc(e.title)}</h1>
        <p class="event-meta">${icon('calendar')}${esc(whenLabel(e))}<span class="sep">·</span>${icon('pin')}${esc(e.venue)}, ${esc(cityName(e.city))}</p>
        ${g.note ? `<p class="lead">${esc(g.note)}</p>` : ''}
        <div class="cta-row"><a class="btn" href="/event/${esc(e.id)}">Event details</a>${e.link ? `<a class="btn" href="/t/${esc(e.id)}" target="_blank" rel="noopener">${icon('ticket')}Tickets</a>` : ''}<button class="btn" data-share="/g/${esc(g.id)}">${icon('share')}Share</button></div>
      </header>
      <section class="side-card group-answer">
        <h2>${mine ? `You’re <span class="status-${mine.status}">${{ in: 'in', maybe: 'a maybe', out: 'out' }[mine.status]}</span>` : 'Are you in?'}</h2>
        <form id="group-form" class="form">
          ${session.me ? `<p class="dim small">Answering as ${esc(session.me.name)}.</p>` : `<label class="field"><span>Your name</span><input name="name" maxlength="40" required value="${esc(mine?.name || '')}" placeholder="So your friends know it’s you"></label>`}
          <div class="seg group-status">${[['in', 'I’m in'], ['maybe', 'Maybe'], ['out', 'Can’t make it']].map(([k, l]) => `<button type="submit" name="status" value="${k}" class="${mine?.status === k ? 'on' : ''}">${l}</button>`).join('')}</div>
          <p class="form-error" hidden></p>
        </form>
        ${session.me ? '' : `<p class="dim small">No account needed. <a class="link" href="/join">Join Latemix</a> to get reminders and see what your friends are playing.</p>`}
      </section>
      <section class="group-cols">${col('in', 'In')}${col('maybe', 'Maybe')}${col('out', 'Can’t make it')}</section>
      ${g.own ? `<p class="center"><button class="btn ghost sm danger" id="group-delete">${icon('trash')}Delete this plan</button></p>` : ''}
    </div>`,
    after(root) {
      const form = $('#group-form', root);
      form.addEventListener('submit', async ev => {
        ev.preventDefault();
        const status = ev.submitter?.value;
        const err = $('.form-error', form);
        err.hidden = true;
        try {
          await api(`/api/group/${encodeURIComponent(g.id)}/respond`, { method: 'POST', body: { status, name: form.name?.value, key } });
          toast(status === 'in' ? 'You’re in' : status === 'maybe' ? 'Marked as maybe' : 'Thanks for letting them know');
          go(`/g/${g.id}`);
        } catch (ex) { err.textContent = ex.message; err.hidden = false; }
      });
      $('#group-delete', root)?.addEventListener('click', async () => {
        if (!confirm('Delete this plan? The link will stop working.')) return;
        await api(`/api/group/${encodeURIComponent(g.id)}`, { method: 'DELETE' }).catch(ex => toast(ex.message));
        go(`/event/${e.id}`);
      });
    },
  };
}

/* ---------- Latemix Pro ---------- */

export async function viewPro({ query }) {
  if (!session.me) return { redirect: '/login' };
  const sessionId = query.get('session_id');
  if (sessionId) {
    try { await api('/api/billing/confirm', { method: 'POST', body: { sessionId } }); toast('Welcome to Pro'); } catch (err) { toast(err.message); }
    history.replaceState(null, '', '/pro');
  }
  const b = await api('/api/billing');
  const p = b.plan;
  const until = p?.periodEnd ? new Date(p.periodEnd).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const host = session.me.promoter || session.me.dj;
  const features = [
    ['chart', 'A report after every night', 'Going, check-ins, ticket taps, ratings and notes, the day after.'],
    ['link', 'A tracking link for each DJ', 'See which DJ brought the views, RSVPs and ticket taps.'],
    ['qr', 'QR codes for flyers and the door', 'Every scan counted.'],
    ['users', 'Group plans and alerts', 'Followers hear about each new night as soon as you post it.'],
  ];
  const status = !p ? '' : p.status === 'active' || p.status === 'trialing'
    ? (p.cancelAtPeriodEnd ? `<p class="notice warn-notice">${icon('calendar')}<span>Cancelled. Pro stays on until <b>${esc(until)}</b>, then stops. You won’t be charged again.</span></p>` : `<p class="notice">${icon('check')}<span>You’re on Pro. It renews on <b>${esc(until)}</b>.</span></p>`)
    : p.status === 'past_due' ? `<p class="notice warn-notice">${icon('card')}<span>Your last payment didn’t go through. Stripe will try again; check your card.</span></p>`
    : `<p class="notice">${icon('close')}<span>Your plan has ended.</span></p>`;
  return {
    title: 'Latemix Pro · Latemix',
    html: `<div class="pro-page">
      <header class="page-head"><div class="eyebrow">For promoters</div><h1>Latemix Pro</h1><p class="lead">Know what sold your night.</p></header>
      <div class="pro-grid">
        <section class="side-card pro-card">
          <div class="pro-price"><strong>$${b.price}</strong><span class="dim">/ month</span></div>
          <p class="dim small">Billed monthly by Stripe. Cancel any time in one click, and it runs to the end of the month you paid for.</p>
          ${status}
          ${b.demo ? `<p class="notice">${icon('spark')}<span>Demo accounts show every Pro feature. Create a real promoter account to try checkout.</span></p>`
            : !b.configured ? `<p class="notice">${icon('card')}<span>Payments aren’t switched on yet.${b.gate ? '' : ' Everything is free during the beta.'}</span></p>`
            : !host ? `<p class="dim">Pro is for promoters and DJs who post events.</p><button class="btn primary wide" data-become-promoter>Become a promoter</button>`
            : p && (p.status === 'active' || p.status === 'trialing' || p.status === 'past_due')
              ? (p.cancelAtPeriodEnd ? '<button class="btn primary wide" id="pro-resume">Keep Pro</button>' : '<button class="btn wide" id="pro-cancel">Cancel plan</button>')
              : `<button class="btn primary wide lg" id="pro-buy">${icon('card')}Start Pro, $${b.price} a month</button>`}
          ${!b.gate && b.configured ? '<p class="dim small center">During the beta every feature is free. Pro keeps them once the beta ends.</p>' : ''}
        </section>
        <ul class="pro-features">${features.map(([ic, t, d]) => `<li>${icon(ic)}<div><strong>${t}</strong><p class="dim small">${d}</p></div></li>`).join('')}</ul>
      </div></div>`,
    after(root) {
      const run = async (btn, path, done) => {
        btn.disabled = true;
        try { const r = await api(path, { method: 'POST' }); done(r); } catch (err) { toast(err.message); btn.disabled = false; }
      };
      $('#pro-buy', root)?.addEventListener('click', e => run(e.currentTarget, '/api/billing/checkout', r => { location.href = r.url; }));
      $('#pro-cancel', root)?.addEventListener('click', e => { if (confirm(`Cancel Pro? It stays on until ${until}, and you won’t be charged again.`)) run(e.currentTarget, '/api/billing/cancel', () => { toast('Cancelled'); go('/pro'); }); });
      $('#pro-resume', root)?.addEventListener('click', e => run(e.currentTarget, '/api/billing/resume', () => { toast('Pro will keep going'); go('/pro'); }));
    },
  };
}

/* ---------- post-event report ---------- */

export async function viewReport({ id }) {
  let r;
  try { r = await api(`/api/promoter/report/${encodeURIComponent(id)}`); } catch (err) {
    if (err.status === 402) return { title: 'Report · Latemix', html: `<div class="onboard">${emptyState('Reports come with Pro', 'Get a report after every night, with each DJ’s tracking link.', '<a class="btn primary" href="/pro">See Latemix Pro</a>')}</div>` };
    if (err.status === 404 || err.status === 403) return notFound('That report isn’t yours or doesn’t exist.');
    throw err;
  }
  const e = r.event, t = r.totals;
  remember(r.recordings);
  const tile = (label, value, sub = '') => `<div class="stat"><span class="stat-label">${label}</span><strong class="stat-value">${value}</strong>${sub ? `<span class="stat-sub dim">${sub}</span>` : ''}</div>`;
  const conv = t.views ? `${Math.round((t.taps / t.views) * 100)}% of page views` : '';
  return {
    title: `Report: ${e.title} · Latemix`,
    html: `<header class="page-head row"><div><div class="eyebrow"><a href="/promoter">Promoter dashboard</a></div><h1>${esc(e.title)}</h1>
        <p class="dim">${esc(niceDate(e.date))} · ${esc(e.venue)}, ${esc(cityName(e.city))}${e.past ? '' : ' · <b>Live numbers, the night hasn’t happened yet</b>'}</p></div>
        <div class="cta-row"><a class="btn" href="/event/${esc(e.id)}">Event page</a><button class="btn" onclick="print()">${icon('download')}Save as PDF</button></div></header>
      <div class="stats">
        ${tile('Going', fmtCount(t.going))}${tile('Checked in', fmtCount(t.checkins), t.going ? `${Math.round((t.checkins / t.going) * 100)}% of going` : '')}
        ${tile('Ticket taps', fmtCount(t.taps), conv)}${tile('Page views', fmtCount(t.views), t.qrViews ? `${fmtCount(t.qrViews)} from QR scans` : '')}
        ${tile('Saved', fmtCount(t.saved))}${tile('Rating', t.rating ? `${t.rating} / 5` : '–', t.ratings ? `from ${t.ratings} diary log${t.ratings === 1 ? '' : 's'}` : 'No ratings yet')}
      </div>
      <section class="section">${dailyChart(r.rsvpsByDay, { title: 'RSVPs in the three weeks before', unit: 'RSVPs' })}</section>
      <section class="section"><h2 class="sec-title">${icon('link')}Each DJ’s tracking link</h2><p class="dim sec-sub">Give each DJ their own link to post. Views, RSVPs and ticket taps that came through it are counted here.</p>
        <div class="table-wrap"><table class="admin-table"><thead><tr><th>DJ</th><th class="num">Views</th><th class="num">RSVPs</th><th class="num">Ticket taps</th><th>Link</th></tr></thead>
        <tbody>${r.perDj.map(x => `<tr><td><a class="admin-who" href="/u/${esc(x.dj.handle)}">${avatar(x.dj, 'xs')}<b>${esc(x.dj.name)}</b></a></td><td class="num">${fmtCount(x.views)}</td><td class="num">${fmtCount(x.rsvps)}</td><td class="num">${fmtCount(x.taps)}</td>
          <td><button class="btn xs" data-copy="${esc(x.link)}">${icon('link')}Copy link</button></td></tr>`).join('') || '<tr><td colspan="5" class="dim">No DJs on the lineup.</td></tr>'}</tbody></table></div></section>
      <div class="mix-cols">
        <section class="section"><h2 class="sec-title">What people said</h2>${r.notes.length ? `<div class="diary-list">${r.notes.map(n => `<article class="diary-item">${avatar(n.user, 'md')}<div class="diary-main"><div class="diary-top"><b>${esc(n.user.name)}</b></div><div class="diary-meta">${stars(n.rating)}</div><p class="diary-note">${esc(n.note)}</p></div></article>`).join('')}</div>` : '<p class="dim">Notes from people’s set diaries show up here after the night.</p>'}</section>
        <aside class="mix-side"><section class="side-card"><h3 class="side-title">Also</h3>
          <p class="small">${fmtCount(t.logged)} diary logs · ${fmtCount(t.groups)} group plan${t.groups === 1 ? '' : 's'} · ${fmtCount(t.recordings)} official recording${t.recordings === 1 ? '' : 's'}</p>
          ${r.recordings.length ? '' : e.past ? '<p class="dim small">DJs on the lineup can post the official recording from their Studio.</p>' : ''}
        </section></aside>
      </div>`,
    after: root => bindCharts(root),
  };
}

/* ---------- small shared actions ---------- */

export async function checkIn(eventId, btn) {
  if (!requireAuth('Check in at this night')) return;
  try {
    const r = await api(`/api/events/${encodeURIComponent(eventId)}/checkin`, { method: 'POST' });
    if (btn) { btn.classList.add('on'); btn.innerHTML = `${icon('check')}You were there`; btn.disabled = true; }
    for (const el of $$(`[data-checkins="${CSS.escape(eventId)}"]`)) el.textContent = `${fmtCount(r.checkins)} checked in`;
    toast('Checked in, and added to your diary', { label: 'Rate the night', onClick: () => openLogSet({ entry: r.entry }) });
  } catch (err) { toast(err.message); }
}

