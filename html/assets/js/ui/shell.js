// Behaviours of the shared xoilac shell (header, footer, bottom bar). Delegated on document so
// they survive re-renders of #shell.
let done = false;
export function initShell() {
  if (done) return; done = true;
  document.addEventListener('click', e => {
    const tog = e.target.closest('.navbar-toggler');
    if (tog) {
      const t = document.querySelector(tog.dataset.target); if (!t) return;
      const open = !t.classList.contains('show');
      t.classList.toggle('show', open); tog.setAttribute('aria-expanded', open); tog.classList.toggle('collapsed', !open);
      return;
    }
    const dd = e.target.closest('.x-dd-btn');
    if (dd) { const li = dd.parentElement, open = !li.classList.contains('is-open'); document.querySelectorAll('.x-dd.is-open').forEach(x => x.classList.remove('is-open')); li.classList.toggle('is-open', open); dd.setAttribute('aria-expanded', open); return; }
    if (!e.target.closest('.x-dd')) document.querySelectorAll('.x-dd.is-open').forEach(x => x.classList.remove('is-open'));
    const tab = e.target.closest('.sports-bars button.nav-link[data-slug]');
    if (tab && !document.getElementById('matches')) { location.assign(`/the-thao/${tab.dataset.slug}`); return; }
    if (!e.target.closest('.navbar-collapse')) document.querySelectorAll('.navbar-collapse.show').forEach(c => c.classList.remove('show'));
    if (e.target.closest('.scrollTo')) { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const toc = e.target.closest('.toc_toggle a');
    if (toc) {
      e.preventDefault(); const l = document.querySelector('.toc_list'), hide = l.style.display !== 'none';
      l.style.display = hide ? 'none' : ''; toc.textContent = hide ? 'show' : 'hide'; return;
    }
    if (e.target.closest('.cbb')) { document.querySelector('.banner_ads-bdn-cofr').style.display = 'block'; return; }
    if (e.target.closest('[data-ad-yes]')) { document.getElementById('wap_bottombanner_content')?.remove(); return; }
    if (e.target.closest('[data-ad-no]')) document.querySelector('.banner_ads-bdn-cofr').style.display = 'none';
  });
}
