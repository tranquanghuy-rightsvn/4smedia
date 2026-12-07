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

const cardIcons = c => html`<span class="mc-cards" aria-label="Thẻ phạt">${c.y ? html`<span class="ycard" title="Thẻ vàng">${c.y}</span>` : ''}${c.r ? html`<span class="rcard" title="Thẻ đỏ">${c.r}</span>` : ''}</span>`;

export function matchCard(m, store, { ctx = true } = {}) {
  const h = side(m, 'home', store), a = side(m, 'away', store);
  const sc = scoreOf(m, store);
  const btns = buttons(m, store);
  const hasCards = m.cards && (m.cards.home?.y || m.cards.home?.r || m.cards.away?.y || m.cards.away?.r);
  const foot = [
    m.ht ? html`<span>HT ${m.ht[0]}-${m.ht[1]}</span>` : '',
    sc.detail ? html`<span class="mc-sets">${sc.detail}</span>` : '',
    hasCards ? html`<span class="mc-cardline">${cardIcons(m.cards.home || {})}<small>Thẻ</small>${cardIcons(m.cards.away || {})}</span>` : '',
  ].filter(Boolean);
  return str(html`<article class="mc mc-${sc.state}" data-mid="${m.id}" data-state="${sc.state}" data-sport="${m.sport}" data-date="${m.matchDate || ''}"${m.friendly ? html` data-friendly` : ''}>
  <header class="mc-top">${ctx ? html`<span class="mc-ctx">${contextLabel(m, store)}</span>` : ''}<span class="mc-when">${dmy(m.matchDate)} · ${m.matchTime || ''}${m.pitch ? ' · ' + m.pitch : ''}</span></header>
  <div class="mc-body">
    <span class="mc-team mc-home"><b>${h.name}</b>${crest(h)}</span>
    <span class="mc-score">${sc.state === 'live' ? html`<em>LIVE</em>` : ''}<strong>${sc.text || 'VS'}</strong>${m.round && !m.friendly ? html`<small>${m.round}</small>` : ''}</span>
    <span class="mc-team mc-away">${crest(a)}<b>${a.name}</b></span>
  </div>
  ${foot.length || btns.length ? html`<footer class="mc-foot"><span class="mc-meta">${foot}</span><span class="mc-btns">${btns}</span></footer>` : ''}
</article>`);
}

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
