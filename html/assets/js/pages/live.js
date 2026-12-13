// /truc-tiep/{id}: in-site YouTube player + scoreboard.
import { html, str, icon, dmyy } from '../html.js';
import { side, crest, scoreOf, contextLabel, miniCard } from '../ui/match.js';

export function ytId(u) {
  const m = /(?:[?&]v=|youtu\.be\/|\/live\/|\/embed\/)([\w-]{11})/.exec(u || '');
  return m ? m[1] : null;
}

// Watch links that cannot be embedded (Facebook posts…) open on their own site.
const linkHost = u => /facebook\.com|fb\.watch/.test(u) ? 'Facebook' : /tiktok\.com/.test(u) ? 'TikTok' : 'trang phát sóng';

export const notFound = (msg = 'Không tìm thấy trận đấu') => str(html`<div class="pt-wrap nf"><h1>${msg}</h1><p>Trận này không còn hoặc chỉ có trên thiết bị đã tạo nó.</p><a class="btn btn-gold" href="/">Về trang chủ</a></div>`);

export function view({ store, params }) {
  const m = store.match(params[1]);
  if (!m) return { body: notFound(), title: 'Không tìm thấy trận đấu', active: '/truc-tiep' };
  const h = side(m, 'home', store), a = side(m, 'away', store), sc = scoreOf(m, store);
  const id = ytId(m.youtubeUrl);
  const st = sc.state;
  const others = [...store.matches({ state: 'live' }), ...store.matches({ state: 'upcoming' })].filter(x => x.id !== m.id).slice(0, 6);
  const photo = m.photosUrl && st === 'finished';
  const title = `${h.name} vs ${a.name}`;
  const body = html`<div class="pt-wrap live-grid">
  <div class="live-main">
    <div class="player">${id
      ? html`<iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${st === 'finished' ? 'Xem lại' : 'Trực tiếp'}: ${title}" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`
      : m.youtubeUrl ? html`<div class="player-empty">${icon('play')}<p>${st === 'finished' ? 'Xem lại trận đấu' : 'Trận đấu phát trực tiếp'} trên ${linkHost(m.youtubeUrl)}</p><a class="btn btn-gold" href="${m.youtubeUrl}" target="_blank" rel="noopener">${st === 'finished' ? 'Xem lại' : 'Xem live'} trên ${linkHost(m.youtubeUrl)}</a></div>`
      : html`<div class="player-empty">${icon('play')}<p>Trận đấu chưa có link phát sóng</p></div>`}</div>
    <section class="board mc-${st}" aria-label="Tỉ số">
      <p class="board-ctx">${contextLabel(m, store)}${m.round && !m.friendly ? ` · ${m.round}` : ''}</p>
      <div class="board-row">
        <span class="board-team">${crest(h, 56)}<b>${h.name}</b></span>
        <span class="board-score">${st === 'live' ? html`<em>LIVE</em>` : st === 'finished' ? html`<em class="ft">Kết thúc</em>` : ''}<strong>${sc.text || 'VS'}</strong>${sc.detail ? html`<small>${sc.detail}</small>` : ''}${m.ht ? html`<small>Hiệp 1: ${m.ht[0]}-${m.ht[1]}</small>` : ''}</span>
        <span class="board-team">${crest(a, 56)}<b>${a.name}</b></span>
      </div>
      <p class="board-meta">${dmyy(m.matchDate)} · ${m.matchTime || ''}${m.pitch ? ' · ' + m.pitch : ''}</p>
      ${photo || m.tournamentId ? html`<p class="board-btns">${photo ? html`<a class="btn btn-gold" href="${m.photosUrl}" target="_blank" rel="noopener">${icon('photo')}Ảnh trận đấu</a>` : ''}${m.tournamentId ? html`<a class="btn" href="/giai-dau/${m.tournamentId}">Trang giải đấu</a>` : ''}</p>` : ''}
    </section>
  </div>
  <aside class="pt-col">${others.length ? html`<section class="panel"><header class="panel-head"><h2>Trận khác</h2><a href="/lich-thi-dau">Lịch</a></header><div class="side-cards">${others.map(o => miniCard(o, store))}</div></section>` : ''}</aside>
</div>`;
  return { body: str(body), title: `${st === 'finished' ? 'Xem lại' : 'Trực tiếp'} ${title}`, active: '/truc-tiep', sport: m.sport };
}
