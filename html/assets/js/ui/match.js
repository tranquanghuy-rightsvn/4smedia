// Match card + slider (all sports). Pure string rendering.
import { html, str, icon, dmy } from '../html.js';
import { badgeTone } from '../render.js';

const setsWon = sets => sets.reduce(([h, a], [x, y]) => (x > y ? [h + 1, a] : [h, a + 1]), [0, 0]);

export function side(m, which, store) {
  const team = store.teamOf(m, which);
  const name = team?.name || m[which + 'Label'] || 'Chưa xác định';
  const t = store.tournament(m.tournamentId);
  const logo = team?.logoKey ? t?.img?.[`/api/team-logo/${team.id}`] : null;
  return { name, logo, color: team?.color || '#4f6a5b', short: team?.shortName || name };
}

export function crest(s, size = 32) {
  if (s.logo) return html`<img class="crest" src="${s.logo}" alt="" width="${size}" height="${size}" loading="lazy">`;
  const tone = badgeTone(s.color);
  const letters = s.name.replace(/^(FC|CLB|AE)\s+/i, '').trim().slice(0, 2).toUpperCase();
  return html`<i class="crest crest-txt" style="background:${tone.background};color:${tone.color};width:${size}px;height:${size}px" aria-hidden="true">${letters}</i>`;
}

export function scoreOf(m, store) {
  const state = store.matchState(m);
  if (Array.isArray(m.sets) && m.sets.length) {
    const [h, a] = setsWon(m.sets);
    return { state, text: `${h} - ${a}`, detail: m.sets.map(([x, y]) => `${x}-${y}`).join(' ') };
  }
  if (m.homeScore != null && m.awayScore != null) {
    const pen = m.homePenalty != null ? ` (pen ${m.homePenalty}-${m.awayPenalty})` : '';
    return { state, text: `${m.homeScore} - ${m.awayScore}`, detail: pen.trim() };
  }
  return { state, text: null, detail: '' };
}

export function contextLabel(m, store) {
  if (m.friendly) return 'Giao hữu';
  const t = store.tournament(m.tournamentId);
  return t?.short || t?.name || '';
}

export function buttons(m, store, cls = 'btn btn-sm') {
  const state = store.matchState(m);
  const out = [];
  if (m.youtubeUrl && (state === 'live' || state === 'upcoming')) out.push(html`<a class="${cls} ${state === 'live' ? 'btn-live' : ''}" href="/truc-tiep/${m.id}">${icon('play')}Xem live</a>`);
  if (m.youtubeUrl && state === 'finished') out.push(html`<a class="${cls}" href="/truc-tiep/${m.id}">${icon('replay')}Xem lại</a>`);
  if (m.photosUrl && state === 'finished') out.push(html`<a class="${cls}" href="${m.photosUrl}" target="_blank" rel="noopener">${icon('photo')}Ảnh trận</a>`);
  return out;
}

import { matchCard as xCard } from '../tpl.js';

export const SP_KEY = { 'bong-da': 'football', tennis: 'tennis', 'bong-chuyen': 'volleyball', pickleball: 'pickleball' };
const DEF_LEAGUE = '/assets/img/ts/football/competition/default-league.png';

// Team logo or a generated initials badge (data-URI SVG) so the xoilac <img> slot always has art.
export function teamLogo(s) {
  if (s.logo) return s.logo;
  const tone = badgeTone(s.color);
  const letters = s.name.replace(/^(FC|CLB|AE)\s+/i, '').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="31" fill="${tone.background}"/><text x="32" y="41" font-family="Arial,sans-serif" font-weight="700" font-size="24" fill="${tone.color}" text-anchor="middle">${letters}</text></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

// Store match -> xoilac card model (tpl.js matchCard).
export function toX(m, store) {
  const h = side(m, 'home', store), a = side(m, 'away', store);
  const t = m.friendly ? null : store.tournament(m.tournamentId);
  const state = store.matchState(m);
  const sets = Array.isArray(m.sets) && m.sets.length ? m.sets : null;
  const won = sets ? setsWon(sets) : null;
  const sc = sets ? won.map(String) : m.homeScore != null && m.awayScore != null ? [String(m.homeScore), String(m.awayScore)] : null;
  const pad = r => [...r, '-', '-', '-', '-', '-'].slice(0, 5);
  const c = m.cards && (m.cards.home || m.cards.away);
  const acts = buttons(m, store).length ? actLinks(m, store) : [];
  return {
    id: m.id, x: 1, sp: SP_KEY[m.sport] || 'football', st: state, on: state === 'live' ? 1 : 0, done: state === 'finished',
    el: sets ? `Set ${sets.length}` : 'Đang đá', tm: m.matchTime || '',
    dt: `${m.matchTime || ''} - ${dmy(m.matchDate)}`,
    lg: m.friendly ? 'Giao hữu' : t?.name || '', ls: m.friendly ? 'Giao hữu' : t?.short || '', ll: t?.logo || DEF_LEAGUE,
    hid: m.homeTeamId ?? '', aid: m.awayTeamId ?? '', href: `/truc-tiep/${m.id}`,
    h: [h.name, teamLogo(h)], a: [a.name, teamLogo(a)], bg: m.sport === 'tennis' ? 1 : 0,
    sc, ht: m.ht ? `${m.ht[0]} - ${m.ht[1]}` : '',
    cards: c ? [`${m.cards.home?.y || 0} - ${m.cards.away?.y || 0}`, `${m.cards.home?.r || 0} - ${m.cards.away?.r || 0}`] : null,
    sets: sets ? [pad(sets.map(s => s[0])), pad(sets.map(s => s[1]))] : null, pt: ['', ''], acts,
  };
}

// [href, label, kind, external] for the card's action strip.
export function actLinks(m, store) {
  const state = store.matchState(m), out = [];
  if (m.youtubeUrl && (state === 'live' || state === 'upcoming')) out.push([`/truc-tiep/${m.id}`, 'Xem live', state === 'live' ? 'live' : 'watch']);
  if (m.youtubeUrl && state === 'finished') out.push([`/truc-tiep/${m.id}`, 'Xem lại', 'replay']);
  if (m.photosUrl && state === 'finished') out.push([m.photosUrl, 'Ảnh trận', 'photo', 1]);
  return out;
}

export const matchCard = (m, store) => xCard(toX(m, store));
export const matchGrid = (list, store) => `<div class="grid-matches_wrapper"><div class="grid-matches">${list.map(m => matchCard(m, store)).join('')}</div></div>`;

export function miniCard(m, store) {
  const h = side(m, 'home', store), a = side(m, 'away', store), sc = scoreOf(m, store);
  const [hs, as] = sc.state !== 'upcoming' && sc.text ? sc.text.split(' - ') : ['', ''];
  const inner = html`<span class="sl-top">${sc.state === 'live' ? html`<em>LIVE</em>` : html`<span>${dmy(m.matchDate)} · ${m.matchTime || ''}</span>`}<small>${contextLabel(m, store)}</small></span>
      <span class="sl-row">${crest(h, 22)}<b>${h.short}</b><strong>${hs}</strong></span>
      <span class="sl-row">${crest(a, 22)}<b>${a.short}</b><strong>${as}</strong></span>`;
  return m.youtubeUrl ? html`<a class="sl-card${sc.state === 'live' ? ' is-live' : ''}" href="/truc-tiep/${m.id}">${inner}</a>` : html`<div class="sl-card">${inner}</div>`;
}

export function matchSlider(list, store) {
  if (!list.length) return '';
  return str(html`<section class="slider" aria-label="Trận sắp và đang diễn ra"><div class="slider-track" tabindex="0">${list.map(m => miniCard(m, store))}</div></section>`);
}
